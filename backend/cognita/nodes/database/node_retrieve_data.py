"""
Node Retrieve Data - Recupera registros de la base de datos
"""

import logging
from typing import Dict, Any, List
from cognita.states.state_data import DBState

logger = logging.getLogger(__name__)


class NodeRetrieveData:
    """Nodo que recupera datos de la base de datos"""

    def __init__(self, db_connection=None):
        self.name = "retrieve_data"
        self.description = "Recupera registros de la base de datos"
        self.db_connection = db_connection  # Conexión a PostgreSQL (se inyecta)

    def __call__(self, state: DBState) -> Dict[str, Any]:
        """
        Recupera datos de la base de datos

        Args:
            state: Estado de base de datos

        Returns:
            Actualización del estado con resultados
        """
        try:
            logger.info(f"[{self.name}] Recuperando datos...")

            # Verificar si hay error previo de validación
            if state.get("error"):
                logger.warning(f"[{self.name}] Operación cancelada por error previo")
                return {}

            user_id = state.get("user_id")
            category = state.get("category")
            params = state.get("params", {})
            filters = params.get("filters", {})

            # Si hay conexión DB real, ejecutar SELECT
            if self.db_connection:
                try:
                    # Construir query con filtros
                    query = "SELECT * FROM user_data WHERE user_id = %s"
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

                    # Ordenar por fecha
                    query += " ORDER BY created_at DESC"

                    # Limitar resultados si se especifica
                    limit = filters.get("limit", 100)
                    query += f" LIMIT {limit}"

                    logger.info(f"[{self.name}] Ejecutando query: {query}")

                    cursor = self.db_connection.cursor()
                    cursor.execute(query, tuple(query_params))
                    rows = cursor.fetchall()
                    cursor.close()

                    # Convertir resultados a diccionarios
                    results = []
                    for row in rows:
                        results.append({
                            "id": row[0],
                            "user_id": row[1],
                            "category": row[2],
                            "data": row[3],
                            "created_at": row[4].isoformat() if row[4] else None
                        })

                    logger.info(f"[{self.name}] [OK] {len(results)} registros recuperados")

                    return {
                        "results": results,
                        "last_result": results[0] if results else None,
                        "affected_rows": len(results),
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

                # Simular datos recuperados
                simulated_results = [
                    {
                        "id": f"sim_001",
                        "user_id": user_id,
                        "category": category or "general",
                        "data": {"ejemplo": "dato1", "valor": 100},
                        "created_at": "2025-01-01T10:00:00"
                    },
                    {
                        "id": f"sim_002",
                        "user_id": user_id,
                        "category": category or "general",
                        "data": {"ejemplo": "dato2", "valor": 200},
                        "created_at": "2025-01-02T11:00:00"
                    }
                ]

                # Filtrar por categoría si se especifica
                if category:
                    simulated_results = [r for r in simulated_results if r["category"] == category]

                logger.info(f"[{self.name}] [OK] {len(simulated_results)} registros simulados")

                return {
                    "results": simulated_results,
                    "last_result": simulated_results[0] if simulated_results else None,
                    "affected_rows": len(simulated_results),
                    "error": None,
                    "query": f"SELECT * FROM user_data WHERE user_id='{user_id}'"
                }

        except Exception as e:
            error_msg = f"Error recuperando datos: {str(e)}"
            logger.error(f"[{self.name}] {error_msg}")
            return {
                "error": error_msg,
                "affected_rows": 0
            }