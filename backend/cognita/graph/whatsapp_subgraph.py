"""
WhatsApp Subgraph - Grafo específico para gestión de WhatsApp
Nodos dedicados para mensajes entrantes, comandos y respuestas automáticas
"""

from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver
from cognita.states.state_padre import CognitaState
from cognita.nodes.whatsapp_agent import WhatsAppAgent
from cognita.utils.whatsapp_bridge import WhatsAppBridge, WhatsAppEventHandler
from cognita.config.whatsapp_config import whatsapp_config
import logging

logger = logging.getLogger(__name__)


def should_process_whatsapp(state: CognitaState) -> str:
    """
    Decides if WhatsApp processing is needed
    Returns: "whatsapp" if there are messages/commands, END otherwise
    """
    has_messages = bool(state.get("whatsapp_messages"))
    has_commands = bool(state.get("whatsapp_user_commands"))

    if has_messages or has_commands:
        logger.info(f"ROUTING WHATSAPP: {len(state.get('whatsapp_messages', []))} mensajes, "
                   f"{len(state.get('whatsapp_user_commands', []))} comandos")
        return "whatsapp"

    logger.info("ROUTING WHATSAPP: No hay actividad, terminando")
    return END


def build_whatsapp_subgraph():
    """
    Construye un subgrafo específico para WhatsApp

    Returns:
        StateGraph compilado con checkpointer
    """
    logger.info("=" * 60)
    logger.info("CONSTRUYENDO SUBGRAFO DE WHATSAPP")
    logger.info("=" * 60)

    # Crear checkpointer
    checkpointer = MemorySaver()

    # Crear grafo
    workflow = StateGraph(CognitaState)

    # Inicializar nodos
    whatsapp_agent = WhatsAppAgent()

    logger.info("[OK] WhatsApp Agent inicializado")

    # Agregar nodos
    workflow.add_node("whatsapp", whatsapp_agent)

    # Configurar entry point
    workflow.set_entry_point("whatsapp")

    # Configurar flujo: whatsapp -> END
    workflow.add_edge("whatsapp", END)

    # Compilar
    app = workflow.compile(checkpointer=checkpointer)

    logger.info("=" * 60)
    logger.info("[OK] SUBGRAFO WHATSAPP COMPILADO")
    logger.info("  Flujo: whatsapp -> END")
    logger.info("=" * 60)

    return app


def build_main_graph_with_whatsapp():
    """
    Construye el grafo principal incluyendo el nodo de WhatsApp

    Returns:
        Tupla: (app, whatsapp_agent, bridge)
    """
    logger.info("=" * 60)
    logger.info("CONSTRUYENDO GRAFO PRINCIPAL CON WHATSAPP")
    logger.info("=" * 60)

    # Crear componentes
    checkpointer = MemorySaver()
    workflow = StateGraph(CognitaState)

    # Inicializar nodos principales
    from cognita.nodes.node_conversacional import node_conversacional
    from cognita.nodes.query_analyzer_agent import QueryAnalyzerAgent
    from cognita.nodes.open_search_agent import OpenSearchAgent

    # conversational_node es ahora una función, no se instancia
    query_analyzer_node = QueryAnalyzerAgent()
    search_node = OpenSearchAgent()
    whatsapp_agent = WhatsAppAgent()
    whatsapp_bridge = WhatsAppBridge()

    logger.info("[OK] Nodos inicializados:")
    logger.info("  - Conversational")
    logger.info("  - Query Analyzer")
    logger.info("  - Open Search")
    logger.info("  - WhatsApp Agent (NUEVO)")

    # Agregar nodos
    workflow.add_node("conversational", conversational_node)
    workflow.add_node("query_analyzer", query_analyzer_node)
    workflow.add_node("open_search", search_node)
    workflow.add_node("whatsapp", whatsapp_agent)

    # Configurar entry point
    workflow.set_entry_point("conversational")

    # Importar funciones de routing del grafo principal
    from cognita.graph.graph_builder import (
        route_after_conversational,
        route_after_query_analyzer
    )

    # Routing desde conversational
    workflow.add_conditional_edges(
        "conversational",
        route_after_conversational,
        {
            "query_analyzer": "query_analyzer",
            "whatsapp": "whatsapp",  # ← Nuevo ruta
            END: END
        }
    )

    # Routing desde query_analyzer
    workflow.add_conditional_edges(
        "query_analyzer",
        route_after_query_analyzer,
        {
            "open_search": "open_search",
            END: END
        }
    )

    # Routing desde whatsapp (nuevo)
    workflow.add_conditional_edges(
        "whatsapp",
        should_process_whatsapp,
        {
            "whatsapp": "whatsapp",  # Para procesar múltiples mensajes
            END: END
        }
    )

    # Edges
    workflow.add_edge("open_search", END)

    # Compilar
    app = workflow.compile(checkpointer=checkpointer)

    logger.info("=" * 60)
    logger.info("[OK] GRAFO PRINCIPAL CON WHATSAPP COMPILADO")
    logger.info("  Flujo principal:")
    logger.info("    conversational -> [query_analyzer -> search | whatsapp | end]")
    logger.info("  WhatsApp:")
    logger.info("    whatsapp -> [whatsapp (múltiples) | end]")
    logger.info("=" * 60)

    return app, whatsapp_agent, whatsapp_bridge


# ==================== GRAFOS COMPILADOS INDIVIDUALES ====================

# Cache global
_whatsapp_cache = {}


def _cached_whatsapp_graph(key, builder_func):
    """Helper para cache de grafos de WhatsApp"""
    if key not in _whatsapp_cache:
        logger.info(f"Compilando grafo WhatsApp: {key}")
        _whatsapp_cache[key] = builder_func()
        logger.info(f"[OK] {key} compilado y cacheado")
    return _whatsapp_cache[key]


def cognita_whatsapp():
    """Grafo WhatsApp - Compilado lazy con cache"""
    return _cached_whatsapp_graph(
        "whatsapp",
        lambda: build_whatsapp_subgraph()
    )


def cognita_whatsapp_integrated():
    """Grafo principal con WhatsApp - Compilado lazy con cache"""
    return _cached_whatsapp_graph(
        "whatsapp_integrated",
        lambda: build_main_graph_with_whatsapp()
    )


# Exportar funciones
__all__ = [
    "build_whatsapp_subgraph",
    "build_main_graph_with_whatsapp",
    "cognita_whatsapp",
    "cognita_whatsapp_integrated",
    "should_process_whatsapp"
]
