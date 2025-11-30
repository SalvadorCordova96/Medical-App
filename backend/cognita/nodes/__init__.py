"""Módulo de nodos especializados (LangGraph Pattern)"""

from cognita.nodes.base_agent import BaseAgent
from cognita.nodes.emotion_detector_agent import EmotionDetectorAgent
from cognita.nodes.node_conversacional import node_conversacional
from cognita.nodes.whatsapp_agent import WhatsAppAgent

# Nodos flexibles (menos restrictivos, enfoque abierto)
from cognita.nodes.open_search_agent import OpenSearchAgent
from cognita.nodes.query_analyzer_agent import QueryAnalyzerAgent

__all__ = [
    "BaseAgent",
    "EmotionDetectorAgent",
    "NodeConversacional",
    "WhatsAppAgent",  # Nodo para gestión de WhatsApp
    # Nodos flexibles
    "OpenSearchAgent",
    "QueryAnalyzerAgent",  # Análisis de consultas
]
