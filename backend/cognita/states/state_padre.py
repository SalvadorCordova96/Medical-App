"""
State Padre - Estructura de Estado del Sistema
Optimizado con reducers de LangGraph para actualización automática
"""

from typing import TypedDict, List, Dict, Any, Optional, Annotated
from enum import Enum
import operator


class NodeType(Enum):
    """Tipos de nodos disponibles"""
    EMOTION_DETECTOR = "emotion_detector"
    CONVERSATIONAL = "conversational"
    OPEN_SEARCH = "open_search"
    QUERY_ANALYZER = "query_analyzer"  # Nuevo tipo
    DATABASE = "database"  # Nuevo tipo
    # WHATSAPP = "whatsapp"  # Eliminado - no se usará en el plan actual


class CognitaState(TypedDict):
    """
    Estructura de estado del sistema - Con reducers de LangGraph
    Los reducers permiten actualización automática de campos complejos
    """
    query: str
    context: Optional[Dict[str, Any]]
    agent_results: Annotated[Dict[str, Any], operator.or_]
    nodes_executed: Annotated[List[str], operator.add]
    final_synthesis: Optional[Dict[str, Any]]
    query_type: Optional[str]
    user_emotion: Optional[str]
    conversation_history: Annotated[List[Dict[str, Any]], operator.add]

    # Nuevos campos para gestión de DB
    db_operation: Optional[str]  # 'save', 'retrieve', 'update', 'delete'
    db_results: Optional[Dict[str, Any]]  # Resultados de operaciones DB

    # Nuevo campo para Query Analysis
    search_metadata: Optional[Dict[str, Any]]  # Metadata del análisis de consulta

    # Campos WhatsApp eliminados - no se usarán en el plan actual
    # whatsapp_messages: Annotated[List[Dict[str, Any]], operator.add]  # Eliminado
    # whatsapp_processed_messages: Annotated[List[Dict[str, Any]], operator.add]  # Eliminado
    # whatsapp_user_commands: Annotated[List[Dict[str, Any]], operator.add]  # Eliminado
    # whatsapp_processed_commands: Annotated[List[Dict[str, Any]], operator.add]  # Eliminado
    # whatsapp_active_chat: Optional[str]  # Eliminado
    # whatsapp_auto_response_enabled: bool  # Eliminado
    # whatsapp_pending_responses: Annotated[List[Dict[str, Any]], operator.add]  # Eliminado

    # Campos de Audio eliminados - no se usarán en el plan actual
    # audio_input: Optional[bytes]  # Eliminado
    # audio_output: Optional[bytes]  # Eliminado
    # is_speaking: bool  # Eliminado
    # should_interrupt: bool  # Eliminado
    # audio_stream_id: Optional[str]  # Eliminado
    # transcription: Optional[str]  # Eliminado


class StateManager:
    """
    Gestor de estado - Optimizado para LangGraph
    Los campos con reducers (agent_results, nodes_executed, conversation_history)
    se actualizan automáticamente. Los nodos retornan diccionarios con actualizaciones.
    """

    # ==============================================================================
    # MÉTODO: initialize_state
    # ==============================================================================
    @staticmethod
    def initialize_state(
        query: str,
        context: Optional[Dict[str, Any]] = None
    ) -> CognitaState:
        """
        Inicializa un estado nuevo

        Args:
            query: Consulta del usuario
            context: Contexto adicional

        Returns:
            Estado inicializado
        """
        return CognitaState(
            query=query,
            context=context or {},
            agent_results={},
            nodes_executed=[],
            final_synthesis={},
            query_type=None,
            user_emotion=None,
            conversation_history=[],
            db_operation=None,
            db_results=None,
            search_metadata=None,
            whatsapp_messages=[],
            whatsapp_processed_messages=[],
            whatsapp_user_commands=[],
            whatsapp_processed_commands=[],
            whatsapp_active_chat=None,
            whatsapp_auto_response_enabled=True,
            whatsapp_pending_responses=[],
            # Audio fields
            audio_input=None,
            audio_output=None,
            is_speaking=False,
            should_interrupt=False,
            audio_stream_id=None,
            transcription=None
        )

    # ==============================================================================
    # MÉTODO: get_state_summary
    # ==============================================================================
    @staticmethod
    def get_state_summary(state: CognitaState) -> Dict[str, Any]:
        """
        Obtiene un resumen del estado actual

        Args:
            state: Estado actual

        Returns:
            Resumen del estado
        """
        return {
            "query": state.get("query", ""),
            "query_type": state.get("query_type", "unknown"),
            "nodes_executed": state.get("nodes_executed", []),
            "user_emotion": state.get("user_emotion", "neutral"),
            "conversation_length": len(state.get("conversation_history", [])),
            "has_results": bool(state.get("agent_results", {})),
            "has_synthesis": bool(state.get("final_synthesis", {})),
            "db_operation": state.get("db_operation"),
            "has_db_results": bool(state.get("db_results")),
            "has_search_metadata": bool(state.get("search_metadata")),
            "whatsapp_messages_count": len(state.get("whatsapp_messages", [])),
            "whatsapp_processed_count": len(state.get("whatsapp_processed_messages", [])),
            "whatsapp_commands_count": len(state.get("whatsapp_user_commands", [])),
            "whatsapp_auto_response": state.get("whatsapp_auto_response_enabled", True),
            "whatsapp_active_chat": state.get("whatsapp_active_chat")
        }


# Exportaciones principales
__all__ = [
    "NodeType",
    "CognitaState",
    "StateManager",
]