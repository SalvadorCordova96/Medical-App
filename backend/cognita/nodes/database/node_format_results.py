"""
Node Format Results - Formatea resultados de operaciones DB para el estado padre
"""

import logging
from typing import Dict, Any
from cognita.states.state_data import DBState

logger = logging.getLogger(__name__)


class NodeFormatResults:
    """Nodo que formatea resultados de operaciones DB"""

    def __init__(self):
        self.name = "format_results"
        self.description = "Formatea resultados de operaciones DB para el estado padre"

    def __call__(self, state: DBState) -> Dict[str, Any]:
        """
        Formatea los resultados de la operación DB

        Args:
            state: Estado de base de datos

        Returns:
            Estado formateado (sin cambios, solo logging)
        """
        try:
            logger.info(f"[{self.name}] Formateando resultados...")

            operation_type = state.get("operation_type")
            affected_rows = state.get("affected_rows", 0)
            error = state.get("error")
            results = state.get("results", [])
            category = state.get("category", "general")

            # Log del resumen de la operación
            logger.info("=" * 60)
            logger.info("RESUMEN DE OPERACIÓN DB")
            logger.info(f"  Operación:      {operation_type}")
            logger.info(f"  Categoría:      {category}")
            logger.info(f"  Registros:      {affected_rows}")
            logger.info(f"  Estado:         {'ERROR' if error else 'EXITOSO'}")
            
            if error:
                logger.error(f"  Error:          {error}")
            else:
                logger.info(f"  Resultados:     {len(results)} registros")
                
                # Mostrar preview de resultados
                if results:
                    if operation_type == "insert":
                        logger.info(f"  [OK] Datos guardados exitosamente")
                    elif operation_type == "select":
                        logger.info(f"  [OK] Datos recuperados exitosamente")
                    elif operation_type == "update":
                        logger.info(f"  [OK] Datos actualizados exitosamente")
                    elif operation_type == "delete":
                        logger.info(f"  [OK] Datos eliminados exitosamente")

            logger.info("=" * 60)

            # Generar mensaje amigable para el usuario
            user_message = self._generate_user_message(
                operation_type, 
                affected_rows, 
                error, 
                category
            )

            # No modificamos el estado, solo agregamos mensaje formateado
            return {
                "last_result": {
                    **state.get("last_result", {}),
                    "user_message": user_message
                } if state.get("last_result") else {"user_message": user_message}
            }

        except Exception as e:
            error_msg = f"Error formateando resultados: {str(e)}"
            logger.error(f"[{self.name}] {error_msg}")
            return {
                "error": error_msg
            }

    def _generate_user_message(
        self, 
        operation: str, 
        affected_rows: int, 
        error: str, 
        category: str
    ) -> str:
        """
        Genera mensaje amigable para el usuario

        Args:
            operation: Tipo de operación
            affected_rows: Número de registros afectados
            error: Mensaje de error (si existe)
            category: Categoría de datos

        Returns:
            Mensaje formateado para el usuario
        """
        if error:
            return f"❌ No se pudo completar la operación: {error}"

        # Mensajes por tipo de operación
        messages = {
            "insert": {
                0: f"⚠️ No se guardaron datos en '{category}'",
                1: f"✅ Datos guardados exitosamente en '{category}'",
                "many": f"✅ {affected_rows} registros guardados en '{category}'"
            },
            "select": {
                0: f"📭 No se encontraron datos en '{category}'",
                1: f"📄 Se encontró 1 registro en '{category}'",
                "many": f"📚 Se encontraron {affected_rows} registros en '{category}'"
            },
            "update": {
                0: f"⚠️ No se actualizaron registros en '{category}'",
                1: f"✅ 1 registro actualizado en '{category}'",
                "many": f"✅ {affected_rows} registros actualizados en '{category}'"
            },
            "delete": {
                0: f"⚠️ No se eliminaron registros en '{category}'",
                1: f"🗑️ 1 registro eliminado de '{category}'",
                "many": f"🗑️ {affected_rows} registros eliminados de '{category}'"
            }
        }

        # Obtener mensaje apropiado
        operation_messages = messages.get(operation, {})
        
        if affected_rows == 0:
            return operation_messages.get(0, f"Operación completada: 0 registros afectados")
        elif affected_rows == 1:
            return operation_messages.get(1, f"Operación completada: 1 registro afectado")
        else:
            return operation_messages.get("many", f"Operación completada: {affected_rows} registros afectados")