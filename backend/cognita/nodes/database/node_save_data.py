"""
Node Save Data - Inserta nuevos registros en la base de datos
Integrado con UserDataManager (SQLite)
"""

import logging
import asyncio
from typing import Dict, Any
from datetime import datetime
from cognita.states.state_data import DBState
from cognita.memory.user_data_manager import UserDataManager

logger = logging.getLogger(__name__)


class NodeSaveData:
    """Nodo que guarda datos en la base de datos usando UserDataManager"""

    def __init__(self, db_manager: UserDataManager = None):
        self.name = "save_data"
        self.description = "Inserta nuevos registros en la base de datos"
        # Usar manager inyectado o crear uno nuevo
        self.db_manager = db_manager or UserDataManager()
        self._initialized = False

    def _ensure_initialized(self):
        """Asegura que el manager esté inicializado (sync wrapper)"""
        if not self._initialized:
            try:
                asyncio.run(self.db_manager.initialize())
            except RuntimeError:
                # Si ya hay un event loop corriendo (en async context)
                import nest_asyncio
                nest_asyncio.apply()
                loop = asyncio.get_event_loop()
                loop.run_until_complete(self.db_manager.initialize())
            self._initialized = True

    def __call__(self, state: DBState) -> Dict[str, Any]:
        """
        Guarda datos en la base de datos

        Args:
            state: Estado de base de datos

        Returns:
            Actualización del estado con resultados
        """
        try:
            logger.info(f"[{self.name}] Guardando datos...")

            # Verificar si hay error previo de validación
            if state.get("error"):
                logger.warning(f"[{self.name}] Operación cancelada por error previo")
                return {}

            user_id = state.get("user_id")
            category = state.get("category", "general")
            params = state.get("params", {})
            data = params.get("data", {})

            if not data:
                return {
                    "error": "No hay datos para guardar",
                    "affected_rows": 0
                }

            if not user_id:
                return {
                    "error": "user_id es requerido",
                    "affected_rows": 0
                }

            # Asegurar inicialización
            self._ensure_initialized()

            # Ejecutar guardado con UserDataManager
            result = asyncio.run(
                self.db_manager.save_data(
                    user_id=user_id,
                    data=data,
                    category=category,
                    metadata=params.get("metadata")
                )
            )

            # Verificar si hubo error
            if not result.get("success"):
                error_msg = result.get("error", "Error desconocido")
                logger.error(f"[{self.name}] {error_msg}")
                return {
                    "error": error_msg,
                    "affected_rows": 0
                }

            # Preparar respuesta exitosa
            affected_rows = result.get("affected_rows", 0)
            ids = result.get("ids", [])

            logger.info(f"[{self.name}] [OK] {affected_rows} campos guardados para user={user_id}")

            # Construir registro de respuesta
            saved_record = {
                "ids": ids,
                "user_id": user_id,
                "category": category,
                "data": data,
                "affected_rows": affected_rows,
                "created_at": datetime.now().isoformat()
            }

            return {
                "last_result": saved_record,
                "results": [saved_record],
                "affected_rows": affected_rows,
                "error": None,
                "query": f"INSERT/REPLACE {affected_rows} campos en category='{category}'"
            }

        except Exception as e:
            error_msg = f"Error guardando datos: {str(e)}"
            logger.error(f"[{self.name}] {error_msg}")
            return {
                "error": error_msg,
                "affected_rows": 0
            }