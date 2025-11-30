"""
Database Subgraph - Subgrafo de operaciones de base de datos
Maneja operaciones CRUD usando UserDataManager
"""
from langgraph.graph import StateGraph, START, END
from typing import Dict, Any, TypedDict, Optional, List
from cognita.states.state_data import DBState
from cognita.nodes.database.node_validate_query import NodeValidateQuery
from cognita.nodes.database.node_save_data import NodeSaveData
from cognita.nodes.database.node_retrieve_data import NodeRetrieveData
from cognita.nodes.database.node_update_data import NodeUpdateData
from cognita.nodes.database.node_delete_data import NodeDeleteData
from cognita.nodes.database.node_format_results import NodeFormatResults

# ==================== FUNCIONES DE TRANSFORMACIÓN ====================

def transform_input(state: Dict[str, Any]) -> DBState:
    """Transforma estado global a estado DB"""
    db_op = state.get("db_operation", {})
    return {
        "operation_type": db_op.get("type", "unknown"),
        "user_id": state.get("user_id"),
        "params": db_op.get("params", {}),
        "category": db_op.get("category", "general"),
        "query": state.get("query"),
        "results": [],
        "last_result": {},
        "affected_rows": 0,
        "error": None
    }

def transform_output(db_state: DBState) -> Dict[str, Any]:
    """Transforma estado DB a estado global"""
    return {
        "db_results": {
            "results": db_state.get("results"),
            "affected_rows": db_state.get("affected_rows"),
            "error": db_state.get("error"),
            "formatted_response": db_state.get("formatted_response")
        }
    }

# ==================== ROUTING ====================

def route_operation(state: DBState) -> str:
    """Enruta según el tipo de operación"""
    op_type = state.get("operation_type")

    if state.get("error"):
        return "format_results"

    if op_type == "save":
        return "save_data"
    elif op_type == "retrieve":
        return "retrieve_data"
    elif op_type == "update":
        return "update_data"
    elif op_type == "delete":
        return "delete_data"

    return "format_results"

# ==================== BUILDER ====================

def build_database_subgraph(db_manager=None):
    """
    Construye el subgrafo de base de datos
    
    Args:
        db_manager: Instancia de UserDataManager (opcional)
    """
    workflow = StateGraph(DBState)
    
    # Agregar nodos
    workflow.add_node("validate_query", NodeValidateQuery())
    workflow.add_node("save_data", NodeSaveData(db_manager))
    workflow.add_node("retrieve_data", NodeRetrieveData(db_manager))
    workflow.add_node("update_data", NodeUpdateData(db_manager))
    workflow.add_node("delete_data", NodeDeleteData(db_manager))
    workflow.add_node("format_results", NodeFormatResults())
    
    # Configurar flujo
    workflow.set_entry_point("validate_query")
    
    # Routing dinámico después de validación
    workflow.add_conditional_edges(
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
    
    # Todos los nodos CRUD van a format_results
    workflow.add_edge("save_data", "format_results")
    workflow.add_edge("retrieve_data", "format_results")
    workflow.add_edge("update_data", "format_results")
    workflow.add_edge("delete_data", "format_results")
    
    # Finalizar
    workflow.add_edge("format_results", END)
    
    return workflow.compile()
