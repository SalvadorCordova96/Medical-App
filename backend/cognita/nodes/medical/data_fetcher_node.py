"""
Data Fetcher Node - Ejecuta consultas en PostgreSQL
Maneja búsquedas nuevas y refinamiento de resultados existentes
"""

from typing import Dict, Any, List
import psycopg2
from psycopg2.extras import RealDictCursor
from pgvector.psycopg2 import register_vector
from cognita.states.medical_analytics_state import MedicalAnalyticsState, add_search_step
from cognita.config.settings import get_settings


class DataFetcherNode:
    """
    Nodo Buscador de Datos
    
    Analogía: Como un bibliotecario que busca libros según tus criterios.
    Puede buscar en toda la biblioteca (nueva búsqueda) o solo en los
    libros que ya te trajo antes (refinamiento).
    
    Responsabilidades:
    1. Ejecutar queries SQL + Vector en PostgreSQL
    2. Aplicar filtros sobre resultados existentes
    3. Actualizar current_results en el estado
    """
    
    def __init__(self):
        self.settings = get_settings()
    
    def __call__(self, state: MedicalAnalyticsState) -> Dict[str, Any]:
        """
        Ejecuta búsqueda o refinamiento de datos
        
        Args:
            state: Estado actual del subgrafo médico
            
        Returns:
            Actualización del estado con current_results
        """
        next_action = state.get("next_action", "search")
        
        if next_action == "search":
            # Nueva búsqueda en toda la base de datos
            return self._execute_search(state)
        elif next_action == "filter":
            # Refinar resultados existentes
            return self._refine_results(state)
        else:
            # No hacer nada, pasar al siguiente nodo
            return {}
    
    def _execute_search(self, state: MedicalAnalyticsState) -> Dict[str, Any]:
        """
        Ejecuta una nueva búsqueda en PostgreSQL
        
        Args:
            state: Estado actual
            
        Returns:
            Actualización con current_results
        """
        filters = state.get("accumulated_filters", {})
        
        print(f"🔍 DataFetcher: Ejecutando búsqueda con filtros: {filters}")
        
        try:
            conn = psycopg2.connect(
                host=self.settings.POSTGRES_HOST,
                port=self.settings.POSTGRES_PORT,
                user=self.settings.POSTGRES_USER,
                password=self.settings.POSTGRES_PASSWORD,
                dbname=self.settings.POSTGRES_DB
            )
            register_vector(conn)
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            # Construir query SQL
            where_clauses = []
            params = []
            
            if "fecha_inicio" in filters and filters["fecha_inicio"]:
                where_clauses.append("fecha >= %s")
                params.append(filters["fecha_inicio"])
            
            if "fecha_fin" in filters and filters["fecha_fin"]:
                where_clauses.append("fecha <= %s")
                params.append(filters["fecha_fin"])
            
            if "monto_min" in filters and filters["monto_min"] is not None:
                where_clauses.append("monto >= %s")
                params.append(filters["monto_min"])
            
            if "monto_max" in filters and filters["monto_max"] is not None:
                where_clauses.append("monto <= %s")
                params.append(filters["monto_max"])
            
            if "profesional" in filters and filters["profesional"]:
                where_clauses.append("profesional ILIKE %s")
                params.append(f"%{filters['profesional']}%")
            
            if "estado" in filters and filters["estado"]:
                where_clauses.append("estado ILIKE %s")
                params.append(filters["estado"])
            
            # Construir SQL
            sql = "SELECT id, fecha, hora, paciente, profesional, motivo, monto, estado, notas FROM appointments"
            
            if where_clauses:
                sql += " WHERE " + " AND ".join(where_clauses)
            
            sql += " ORDER BY fecha DESC LIMIT 100"
            
            print(f"   SQL: {sql}")
            cursor.execute(sql, params)
            results = cursor.fetchall()
            
            # Convertir a dict serializable
            clean_results = []
            for row in results:
                clean_row = dict(row)
                for k, v in clean_row.items():
                    if hasattr(v, 'isoformat'):
                        clean_row[k] = v.isoformat()
                    elif hasattr(v, 'to_eng_string'):
                        clean_row[k] = float(v)
                clean_results.append(clean_row)
            
            conn.close()
            
            print(f"   ✅ Encontrados: {len(clean_results)} registros")
            
            # Actualizar estado
            updated_state = add_search_step(
                state,
                action="search",
                description=f"Búsqueda con filtros: {filters}",
                results_count=len(clean_results)
            )
            
            return {
                "current_results": clean_results,
                "search_history": updated_state["search_history"]
            }
            
        except Exception as e:
            print(f"❌ Error en búsqueda: {e}")
            return {
                "current_results": [],
                "error": str(e)
            }
    
    def _refine_results(self, state: MedicalAnalyticsState) -> Dict[str, Any]:
        """
        Refina resultados existentes aplicando nuevos filtros
        
        Args:
            state: Estado actual
            
        Returns:
            Actualización con current_results filtrados
        """
        current_results = state.get("current_results", [])
        filters = state.get("accumulated_filters", {})
        
        print(f"🔍 DataFetcher: Refinando {len(current_results)} resultados")
        
        if not current_results:
            return {
                "error": "No hay resultados previos para refinar"
            }
        
        # Aplicar filtros en memoria
        filtered = current_results.copy()
        
        if "monto_min" in filters and filters["monto_min"] is not None:
            filtered = [r for r in filtered if float(r.get("monto", 0)) >= filters["monto_min"]]
        
        if "monto_max" in filters and filters["monto_max"] is not None:
            filtered = [r for r in filtered if float(r.get("monto", 0)) <= filters["monto_max"]]
        
        if "profesional" in filters and filters["profesional"]:
            prof_filter = filters["profesional"].lower()
            filtered = [r for r in filtered if prof_filter in r.get("profesional", "").lower()]
        
        if "estado" in filters and filters["estado"]:
            estado_filter = filters["estado"].lower()
            filtered = [r for r in filtered if estado_filter in r.get("estado", "").lower()]
        
        print(f"   ✅ Después de filtrar: {len(filtered)} registros")
        
        # Actualizar estado
        updated_state = add_search_step(
            state,
            action="filter",
            description=f"Filtrado con: {filters}",
            results_count=len(filtered)
        )
        
        return {
            "current_results": filtered,
            "search_history": updated_state["search_history"]
        }
