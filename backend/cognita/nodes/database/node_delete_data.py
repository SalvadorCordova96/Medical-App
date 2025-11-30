"""
Node Delete Data - Elimina registros de la base de datos
"""

import logging
from typing import Dict, Any
from cognita.states.state_data import DBState

logger = logging.getLogger(__name__)


class NodeDeleteData:
    """Nodo que elimina datos de la base de datos"""

    def __init__(self, db_connection=None):
        self.name = "delete_data"
        self.description = "Elimina registros de la base de datos"
        self.db_connection = db_connection  # Conexión a PostgreSQL (se inyecta)

    def __call__(self, state: DBState) -> Dict[str, Any]:
        """
        Elimina datos de la base de datos

        Args:
            state: Estado de base de datos

        Returns:
            Actualización del estado con resultados
        """
        try:
            logger.info(f"[{self.name}] Eliminando datos...")

            # Verificar si hay error previo de validación
            if state.get("error"):
                logger.warning(f"[{self.name}] Operación cancelada por error previo")
                return {}

            user_id = state.get("user_id")
            category = state.get("category")
            params = state.get("params", {})
            filters = params.get("filters", {})

            # Validación de seguridad: DELETE requiere filtros explícitos
            if not filters and not category:
                error_msg = "DELETE requiere filtros o categoría (seguridad: no se permite eliminar todo)"
                logger.error(f"[{self.name}] {error_msg}")
                return {
                    "error": error_msg,
                    "affected_rows": 0
                }

            # Si hay conexión DB real, ejecutar DELETE
            if self.db_connection:
                try:
                    # Construir query DELETE con RETURNING para obtener registros eliminados
                    query = "DELETE FROM user_data WHERE user_id = %s"
                    query_params = [user_id]

                    # Agregar filtro de categoría si existe
                    if category:
                        query += " AND category = %s"
                        query_params.append(category)

                    # Agregar filtros adicionales
                    for key, value in filters.items():
                        if key not in ['user_id', 'category']:
                            query += f" AND data->>'{key}' = %s"
                            query_params.append(str(value))

                    # RETURNING para obtener registros eliminados
                    query += " RETURNING id, user_id, category, data, created_at"

                    logger.info(f"[{self.name}] Ejecutando query: {query}")
                    logger.warning(f"[{self.name}] ⚠️  ELIMINANDO registros con filtros: {filters}")

                    cursor = self.db_connection.cursor()
                    cursor.execute(query, tuple(query_params))
                    deleted_rows = cursor.fetchall()
                    self.db_connection.commit()
                    cursor.close()

                    # Convertir resultados
                    results = []
                    for row in deleted_rows:
                        results.append({
                            "id": row[0],
                            "user_id": row[1],
                            "category": row[2],
                            "data": row[3],
                            "created_at": row[4].isoformat() if row[4] else None,
                            "deleted": True
                        })

                    affected_count = len(results)
                    
                    if affected_count > 0:
                        logger.info(f"[{self.name}] [OK] {affected_count} registros eliminados")
                    else:
                        logger.warning(f"[{self.name}] No se encontraron registros para eliminar")

                    return {
                        "results": results,
                        "last_result": results[0] if results else None,
                        "affected_rows": affected_count,
                        "error": None,
                        "query": query
                    }

                except Exception as db_error:
                    error_msg = f"Error en base de datos: {str(db_error)}"
                    logger.error(f"[{self.name}] {error_msg}")
                    return {
                        "error": error_msg,
                        "affected_rows": 0
                    }

            else:
                # Modo simulación (sin DB real)
                logger.warning(f"[{self.name}] Modo simulación - DB no conectada")

                # Simular eliminación
                simulated_deleted = {
                    "id": f"sim_{hash(str(filters))}",
                    "user_id": user_id,
                    "category": category or "general",
                    "data": {"deleted": True},
                    "created_at": "2025-01-01T10:00:00",
                    "deleted": True
                }

                logger.info(f"[{self.name}] [OK] 1 registro simulado eliminado")

                return {
                    "results": [simulated_deleted],
                    "last_result": simulated_deleted,
                    "affected_rows": 1,
                    "error": None,
                    "query": f"DELETE FROM user_data WHERE user_id='{user_id}' AND filters={filters}"
                }

        except Exception as e:
            error_msg = f"Error eliminando datos: {str(e)}"
            logger.error(f"[{self.name}] {error_msg}")
            return {
                "error": error_msg,
                "affected_rows": 0
            }