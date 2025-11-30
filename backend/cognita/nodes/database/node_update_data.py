"""
Node Update Data - Actualiza registros existentes en la base de datos
"""

import logging
from typing import Dict, Any
from datetime import datetime
from cognita.states.state_data import DBState

logger = logging.getLogger(__name__)


class NodeUpdateData:
    """Nodo que actualiza datos en la base de datos"""

    def __init__(self, db_connection=None):
        self.name = "update_data"
        self.description = "Actualiza registros existentes en la base de datos"
        self.db_connection = db_connection  # Conexión a PostgreSQL (se inyecta)

    def __call__(self, state: DBState) -> Dict[str, Any]:
        """
        Actualiza datos en la base de datos

        Args:
            state: Estado de base de datos

        Returns:
            Actualización del estado con resultados
        """
        try:
            logger.info(f"[{self.name}] Actualizando datos...")

            # Verificar si hay error previo de validación
            if state.get("error"):
                logger.warning(f"[{self.name}] Operación cancelada por error previo")
                return {}

            user_id = state.get("user_id")
            category = state.get("category")
            params = state.get("params", {})
            data = params.get("data", {})
            filters = params.get("filters", {})

            if not data:
                return {
                    "error": "No hay datos para actualizar",
                    "affected_rows": 0
                }

            if not filters:
                return {
                    "error": "Se requieren filtros para UPDATE (seguridad)",
                    "affected_rows": 0
                }

            # Timestamp de actualización
            timestamp = datetime.now().isoformat()

            # Si hay conexión DB real, ejecutar UPDATE
            if self.db_connection:
                try:
                    # Construir query UPDATE
                    query = "UPDATE user_data SET data = %s, updated_at = %s WHERE user_id = %s"
                    query_params = [data, timestamp, user_id]

                    # Agregar filtro de categoría si existe
                    if category:
                        query += " AND category = %s"
                        query_params.append(category)

                    # Agregar filtros adicionales
                    for key, value in filters.items():
                        if key not in ['user_id', 'category']:
                            query += f" AND data->>'{key}' = %s"
                            query_params.append(str(value))

                    # Agregar RETURNING para obtener registros actualizados
                    query += " RETURNING id, user_id, category, data, updated_at"

                    logger.info(f"[{self.name}] Ejecutando query: {query}")

                    cursor = self.db_connection.cursor()
                    cursor.execute(query, tuple(query_params))
                    updated_rows = cursor.fetchall()
                    self.db_connection.commit()
                    cursor.close()

                    # Convertir resultados
                    results = []
                    for row in updated_rows:
                        results.append({
                            "id": row[0],
                            "user_id": row[1],
                            "category": row[2],
                            "data": row[3],
                            "updated_at": row[4].isoformat() if row[4] else timestamp
                        })

                    affected_count = len(results)
                    logger.info(f"[{self.name}] [OK] {affected_count} registros actualizados")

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

                # Simular actualización
                simulated_updated = {
                    "id": f"sim_{hash(str(filters))}",
                    "user_id": user_id,
                    "category": category or "general",
                    "data": data,
                    "updated_at": timestamp
                }

                logger.info(f"[{self.name}] [OK] 1 registro simulado actualizado")

                return {
                    "results": [simulated_updated],
                    "last_result": simulated_updated,
                    "affected_rows": 1,
                    "error": None,
                    "query": f"UPDATE user_data SET data=... WHERE user_id='{user_id}' AND filters={filters}"
                }

        except Exception as e:
            error_msg = f"Error actualizando datos: {str(e)}"
            logger.error(f"[{self.name}] {error_msg}")
            return {
                "error": error_msg,
                "affected_rows": 0
            }