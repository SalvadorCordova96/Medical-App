"""
Database Subgraph - Subgrafo para gestión de base de datos
Orquesta los nodos de operaciones CRUD
"""

import logging
from langgraph.graph import StateGraph, END
from cognita.states.state_data import DBState
from cognita.states.state_padre import CognitaState

# Importar nodos de base de datos
from cognita.nodes.database.node_validate_query import NodeValidateQuery
from cognita.nodes.database.node_save_data import NodeSaveData
from cognita.nodes.database.node_retrieve_data import NodeRetrieveData
from cognita.nodes.database.node_update_data import NodeUpdateData
from cognita.nodes.database.node_delete_data import NodeDeleteData
from cognita.nodes.database.node_format_results import NodeFormatResults

logger = logging.getLogger(__name__)


def route_operation(state: DBState) -> str:
    """Enruta a la operación correcta según operation_type"""
    if state.get("error"):
        logger.warning("Validación fallida, saltando a format_results")
        return "format_results"
    
    operation = state.get("operation_type")
    
    route_map = {
        "insert": "save_data",
        "select": "retrieve_data",
        "update": "update_data",
        "delete": "delete_data"
    }
    
    next_node = route_map.get(operation, "format_results")
    logger.info(f"Routing operación '{operation}' -> {next_node}")
    
    return next_node


def transform_input(parent_state: CognitaState) -> DBState:
    """Transforma el estado padre al estado de DB"""
    logger.info("Transformando estado padre -> estado DB")
    
    context = parent_state.get("context", {})
    db_operation = parent_state.get("db_operation")
    
    operation_map = {
        "save": "insert",
        "retrieve": "select",
        "update": "update",
        "delete": "delete"
    }
    
    operation_type = operation_map.get(db_operation, "select")
    
    db_state = DBState(
        query=None,
        params={
            "data": context.get("data"),
            "filters": context.get("filters")
        },
        results=[],
        last_result=None,
        operation_type=operation_type,
        affected_rows=0,
        error=None,
        user_id=context.get("user_id"),
        category=context.get("category")
    )
    
    logger.info(f"Estado DB inicializado: operation={operation_type}, user={db_state['user_id']}")
    
    return db_state


def transform_output(db_state: DBState) -> dict:
    """Transforma el estado de DB de vuelta al estado padre"""
    logger.info("Transformando estado DB -> estado padre")
    
    return {
        "db_results": {
            "operation": db_state.get("operation_type"),
            "results": db_state.get("results", []),
            "last_result": db_state.get("last_result"),
            "affected_rows": db_state.get("affected_rows", 0),
            "error": db_state.get("error"),
            "category": db_state.get("category")
        },
        "nodes_executed": ["database_subgraph"]
    }


def build_database_subgraph(db_manager):
    """
    Construye el subgrafo de base de datos
    
    Args:
        db_manager: UserDataManager compartido (REQUERIDO)
    
    Returns:
        Subgrafo compilado
    """
    logger.info("Construyendo subgrafo de base de datos...")
    
    # Crear subgrafo con estado privado
    subgraph = StateGraph(DBState)
    
    # Inicializar nodos con manager compartido
    validate_node = NodeValidateQuery()
    save_node = NodeSaveData(db_manager)
    retrieve_node = NodeRetrieveData(db_manager)
    update_node = NodeUpdateData(db_manager)
    delete_node = NodeDeleteData(db_manager)
    format_node = NodeFormatResults()
    
    # Agregar nodos
    subgraph.add_node("validate_query", validate_node)
    subgraph.add_node("save_data", save_node)
    subgraph.add_node("retrieve_data", retrieve_node)
    subgraph.add_node("update_data", update_node)
    subgraph.add_node("delete_data", delete_node)
    subgraph.add_node("format_results", format_node)
    
    # Definir flujo
    subgraph.set_entry_point("validate_query")
    
    # Routing condicional
    subgraph.add_conditional_edges(
        "validate_query",
        route_operation,
        {
            "save_data": "save_data",
            "retrieve_data": "retrieve_data",
            "update_data": "update_data",
            "delete_data": "delete_data",
            "format_results": "format_results"
        }
    )
    
    # Todas las operaciones van a format_results
    subgraph.add_edge("save_data", "format_results")
    subgraph.add_edge("retrieve_data", "format_results")
    subgraph.add_edge("update_data", "format_results")
    subgraph.add_edge("delete_data", "format_results")
    subgraph.add_edge("format_results", END)
    
    compiled_subgraph = subgraph.compile()
    
    logger.info("✓ Subgrafo compilado con manager compartido")
    
    return compiled_subgraph


# Exportar función principal
__all__ = ["build_database_subgraph", "transform_input", "transform_output"]