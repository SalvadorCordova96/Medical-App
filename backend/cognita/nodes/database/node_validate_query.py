"""
Node Validate Query - Valida operaciones de base de datos antes de ejecutar
"""

import logging
from typing import Dict, Any
from cognita.states.state_data import DBState

logger = logging.getLogger(__name__)


class NodeValidateQuery:
    """Nodo que valida operaciones de base de datos"""

    def __init__(self):
        self.name = "validate_query"
        self.description = "Valida operaciones de base de datos antes de ejecutar"

    def __call__(self, state: DBState) -> Dict[str, Any]:
        """
        Valida la operación de base de datos solicitada

        Args:
            state: Estado de base de datos

        Returns:
            Actualización del estado con validación
        """
        try:
            logger.info(f"[{self.name}] Validando operación DB...")

            operation_type = state.get("operation_type")
            user_id = state.get("user_id")
            category = state.get("category")

            # Validaciones básicas
            errors = []

            # 1. Validar que existe operation_type
            if not operation_type:
                errors.append("operation_type es requerido")

            # 2. Validar que operation_type es válido
            valid_operations = ["insert", "select", "update", "delete"]
            if operation_type and operation_type not in valid_operations:
                errors.append(f"operation_type debe ser uno de: {valid_operations}")

            # 3. Validar user_id
            if not user_id:
                errors.append("user_id es requerido")

            # 4. Validaciones específicas por operación
            if operation_type == "insert":
                # Para insert, necesitamos datos
                if not state.get("params") or not state.get("params", {}).get("data"):
                    errors.append("INSERT requiere 'data' en params")

            elif operation_type == "update":
                # Para update, necesitamos datos y filtros
                if not state.get("params") or not state.get("params", {}).get("data"):
                    errors.append("UPDATE requiere 'data' en params")
                if not state.get("params") or not state.get("params", {}).get("filters"):
                    errors.append("UPDATE requiere 'filters' en params")

            elif operation_type == "delete":
                # Para delete, necesitamos filtros
                if not state.get("params") or not state.get("params", {}).get("filters"):
                    errors.append("DELETE requiere 'filters' en params")

            # 5. Validar categoría (opcional pero recomendado)
            if not category:
                logger.warning(f"[{self.name}] No se especificó categoría, usando 'general'")

            # Resultado de validación
            if errors:
                error_msg = "; ".join(errors)
                logger.error(f"[{self.name}] Validación fallida: {error_msg}")
                return {
                    "error": error_msg,
                    "affected_rows": 0
                }

            logger.info(f"[{self.name}] [OK] Validación exitosa para {operation_type}")
            
            return {
                "error": None,
                "category": category or "general"  # Asignar categoría por defecto
            }

        except Exception as e:
            error_msg = f"Error en validación: {str(e)}"
            logger.error(f"[{self.name}] {error_msg}")
            return {
                "error": error_msg,
                "affected_rows": 0
            }