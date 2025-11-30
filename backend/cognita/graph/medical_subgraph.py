"""
Medical Analytics Subgraph - Subgrafo para consultas médicas multi-paso
Orquesta los nodos de análisis, búsqueda, y cálculos
"""

import logging
from langgraph.graph import StateGraph, END
from cognita.states.medical_analytics_state import MedicalAnalyticsState, create_initial_medical_state
from cognita.states.state_padre import CognitaState

# Importar nodos médicos
from cognita.nodes.medical.query_analyzer_node import QueryAnalyzerNode
from cognita.nodes.medical.data_fetcher_node import DataFetcherNode
from cognita.nodes.medical.analytics_node import AnalyticsNode
from cognita.nodes.medical.response_synthesizer_node import ResponseSynthesizerNode

logger = logging.getLogger(__name__)


def route_next_action(state: MedicalAnalyticsState) -> str:
    """
    Enruta al siguiente nodo según next_action
    
    Analogía: Como un semáforo que decide a dónde va el tráfico
    
    Args:
        state: Estado actual del subgrafo
        
    Returns:
        Nombre del siguiente nodo
    """
    if state.get("error"):
        logger.warning("Error detectado, saltando a synthesizer")
        return "synthesize"
    
    next_action = state.get("next_action", "end")
    
    route_map = {
        "search": "fetch_data",      # Nueva búsqueda
        "filter": "fetch_data",      # Refinar resultados
        "calculate": "analytics",    # Hacer cálculos
        "synthesize": "synthesize",  # Generar respuesta
        "end": "synthesize"          # Terminar
    }
    
    next_node = route_map.get(next_action, "synthesize")
    logger.info(f"Routing acción '{next_action}' → {next_node}")
    
    return next_node


def route_after_fetch(state: MedicalAnalyticsState) -> str:
    """
    Decide qué hacer después de buscar datos
    
    Args:
        state: Estado actual
        
    Returns:
        Siguiente nodo
    """
    needs_calc = state.get("needs_calculation", False)
    
    if needs_calc:
        logger.info("Necesita cálculos → analytics")
        return "analytics"
    else:
        logger.info("No necesita cálculos → synthesize")
        return "synthesize"


def transform_input(parent_state: CognitaState) -> MedicalAnalyticsState:
    """
    Transforma el estado padre al estado médico
    
    Analogía: Como traducir un documento del español al inglés
    
    Args:
        parent_state: Estado del grafo principal
        
    Returns:
        Estado médico inicializado
    """
    logger.info("Transformando estado padre → estado médico")
    
    query = parent_state.get("query", "")
    conversation_history = parent_state.get("conversation_history", [])
    context = parent_state.get("context", {})
    
    medical_state = create_initial_medical_state(
        query=query,
        user_id=context.get("user_id", "default"),
        conversation_history=conversation_history
    )
    
    logger.info(f"Estado médico inicializado para query: '{query}'")
    
    return medical_state


def transform_output(medical_state: MedicalAnalyticsState) -> dict:
    """
    Transforma el estado médico de vuelta al estado padre
    
    Analogía: Como empacar un regalo para entregarlo
    
    Args:
        medical_state: Estado del subgrafo médico
        
    Returns:
        Actualización para el estado padre
    """
    logger.info("Transformando estado médico → estado padre")
    
    from langchain_core.messages import AIMessage
    
    response_text = medical_state.get("final_response", "")
    
    return {
        "messages": [AIMessage(content=response_text)],
        "agent_results": {
            "medical_analytics": {
                "response": response_text,
                "data": medical_state.get("current_results", []),
                "calculations": medical_state.get("calculations", {}),
                "metadata": medical_state.get("metadata", {}),
                "search_history": medical_state.get("search_history", [])
            }
        },
        "nodes_executed": ["medical_analytics_subgraph"]
    }


def build_medical_subgraph():
    """
    Construye el subgrafo de analítica médica
    
    Returns:
        Subgrafo compilado
    """
    logger.info("Construyendo subgrafo de analítica médica...")
    
    # Crear subgrafo con estado privado
    subgraph = StateGraph(MedicalAnalyticsState)
    
    # Inicializar nodos
    analyzer_node = QueryAnalyzerNode()
    fetcher_node = DataFetcherNode()
    analytics_node = AnalyticsNode()
    synthesizer_node = ResponseSynthesizerNode()
    
    # Agregar nodos
    subgraph.add_node("analyze_query", analyzer_node)
    subgraph.add_node("fetch_data", fetcher_node)
    subgraph.add_node("analytics", analytics_node)
    subgraph.add_node("synthesize", synthesizer_node)
    
    # Definir flujo
    subgraph.set_entry_point("analyze_query")
    
    # Routing condicional después de analizar
    subgraph.add_conditional_edges(
        "analyze_query",
        route_next_action,
        {
            "fetch_data": "fetch_data",
            "analytics": "analytics",
            "synthesize": "synthesize"
        }
    )
    
    # Routing después de buscar datos
    subgraph.add_conditional_edges(
        "fetch_data",
        route_after_fetch,
        {
            "analytics": "analytics",
            "synthesize": "synthesize"
        }
    )
    
    # Analytics siempre va a synthesize
    subgraph.add_edge("analytics", "synthesize")
    
    # Synthesize termina el subgrafo
    subgraph.add_edge("synthesize", END)
    
    compiled_subgraph = subgraph.compile()
    
    logger.info("✓ Subgrafo médico compilado")
    
    return compiled_subgraph


# Exportar funciones principales
__all__ = ["build_medical_subgraph", "transform_input", "transform_output"]
