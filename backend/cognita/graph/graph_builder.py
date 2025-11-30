"""
Graph Builder - Construye el grafo de LangGraph con checkpointer y subgrafo DB
Integrado con UserDataManager (SQLite)
"""
from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver
from cognita.states.state_padre import CognitaState
from cognita.nodes.node_conversacional import node_conversacional
from cognita.nodes.open_search_agent import OpenSearchAgent
from cognita.nodes.query_analyzer_agent import QueryAnalyzerAgent
from cognita.nodes.emotion_detector_agent import EmotionDetectorAgent
from cognita.graph.database_subgraph import (
    build_database_subgraph,
    transform_input as db_transform_input,
    transform_output as db_transform_output
)
from cognita.graph.medical_subgraph import (
    build_medical_subgraph,
    transform_input as medical_transform_input,
    transform_output as medical_transform_output
)
from cognita.memory.user_data_manager import UserDataManager
from cognita.nodes.database.node_validate_query import NodeValidateQuery
from cognita.nodes.database.node_save_data import NodeSaveData
from cognita.nodes.database.node_retrieve_data import NodeRetrieveData
from cognita.nodes.database.node_update_data import NodeUpdateData
from cognita.nodes.database.node_delete_data import NodeDeleteData
from cognita.nodes.medical_intelligence_node import MedicalIntelligenceNode
from cognita.nodes.medical_knowledge_node import MedicalKnowledgeNode
from cognita.nodes.dashboard_intelligence_node import DashboardIntelligenceNode

from cognita.utils.pattern_manager import get_pattern_manager
import logging
import asyncio
import re

logger = logging.getLogger(__name__)


# ==================== FUNCIONES DE ROUTING REFACTORIZADAS ====================

def should_search(state: CognitaState) -> str:
    """
    Decide si necesita búsqueda web (usa PatternManager centralizado)
    
    MEJORA: Ahora usa patrones compilados una sola vez, sin duplicación
    """
    from cognita.utils.routing_patterns import should_search as pattern_search
    
    query = state.get("query", "").lower()

    if pattern_search(query):
        logger.info(f"🔀 ROUTING: Búsqueda detectada → query_analyzer")
        return "query_analyzer"
    
    logger.info(f"🔀 ROUTING: Sin búsqueda → END")
    return END


def needs_database(state: CognitaState) -> str:
    """
    Decide si necesita operación de base de datos (usa PatternManager)
    
    MEJORA: Centralizado, sin duplicación con node_conversacional
    """
    from cognita.utils.routing_patterns import needs_database as pattern_db
    
    query = state.get("query", "").lower()
    
    # Verificar si ya hay operación pendiente
    if state.get("db_operation"):
        logger.info(f"🔀 ROUTING: Operación DB pendiente → database")
        return "database"
    
    # Detectar keywords con PatternManager
    if pattern_db(query):
        logger.info(f"🔀 ROUTING: Keyword DB detectada → database")
        return "database"
    
    return "conversational"


def needs_medical_search(state: CognitaState) -> str:
    """
    Decide si es consulta médica (usa PatternManager)
    
    MEJORA: Patrón centralizado, reutilizable
    """
    from cognita.utils.routing_patterns import needs_medical_search as pattern_medical
    
    query = state.get("query", "").lower()
    
    if pattern_medical(query):
        logger.info(f"🔀 ROUTING: Consulta médica detectada → medical_query")
        return "medical_query"
        
    return "conversational"


def needs_medical_intelligence(state: CognitaState) -> str:
    """
    Decide si es consulta médica simple para inteligencia médica directa
    
    Detecta consultas específicas como:
    - Notificaciones de hoy
    - Pacientes programados
    - Resúmenes médicos
    - Estadísticas rápidas
    """
    query = state.get("query", "").lower()
    
    # Patrones para medical intelligence (más específicos y directos)
    intelligence_patterns = [
        "notificaciones", "notificaciones de hoy", "qué tengo hoy",
        "agenda de hoy", "citas de hoy", "pacientes de hoy",
        "para hoy", "hoy tengo", "programado para hoy",
        "pacientes programados", "citas programadas",
        "semana", "semanal", "esta semana",
        "profesionales", "doctores", "estadísticas",
        "seguimiento", "seguimientos", "pendientes",
        "riesgo", "críticos", "importante"
    ]
    
    for pattern in intelligence_patterns:
        if pattern in query:
            logger.info(f"🔀 ROUTING: Consulta médica inteligente detectada → medical_intelligence")
            return "medical_intelligence"
    
    return "conversational"


def needs_dashboard_intelligence(state: CognitaState) -> str:
    """
    Decide si es consulta de dashboard para inteligencia visual del sistema
    
    Detecta consultas específicas como:
    - Dashboard, métricas, visualización
    - Estado del sistema, salud operacional
    - Análisis orgánico, sistema cardiovascular
    - Predicciones, tendencias, insights
    - Vista general, resumen ejecutivo
    """
    query = state.get("query", "").lower()
    
    # Patrones para dashboard intelligence
    dashboard_patterns = [
        "dashboard", "panel de control", "métricas", "visualización",
        "estado del sistema", "salud del sistema", "rendimiento",
        "análisis orgánico", "sistema cardiovascular", "respiración",
        "predicciones", "tendencias", "insights", "diagnóstico",
        "vista general", "resumen ejecutivo", "overview",
        "corazón", "cerebro", "pulmones", "sistema nervioso",
        "órganos", "nodos", "conexiones", "red",
        "inteligencia artificial", "ia", "algoritmo", "analítica",
        "saturación", "capacidad", "eficiencia", "optimización"
    ]
    
    for pattern in dashboard_patterns:
        if pattern in query:
            logger.info(f"🔀 ROUTING: Consulta de dashboard detectada → dashboard_intelligence")
            return "dashboard_intelligence"
    
    return "conversational"


def needs_medical_knowledge(state: CognitaState) -> str:
    """
    Decide si es consulta de conocimiento médico (RAG)
    
    Detecta:
    - Protocolos, guías, papers
    - Preguntas clínicas complejas ("tratamiento para X", "dosis de Y")
    - Búsqueda de información médica general
    """
    query = state.get("query", "").lower()
    
    rag_patterns = [
        "protocolo", "guía", "guia", "tratamiento para", "dosis",
        "efectos secundarios", "contraindicaciones", "interacciones",
        "síntomas de", "sintomas de", "diagnóstico de", "criterios",
        "paper", "estudio", "evidencia", "clínica", "manejo de"
    ]
    
    for pattern in rag_patterns:
        if pattern in query:
            logger.info(f"🔀 ROUTING: Consulta de conocimiento médico detectada → medical_knowledge")
            return "medical_knowledge"
            
    return "conversational"



def route_after_conversational(state: CognitaState) -> str:
    """
    Routing principal después del nodo conversacional
    Prioridad: dashboard_intelligence > medical_intelligence > medical_search > database > search > end
    """
    # Evitar re-routing si ya se ejecutó DB (previene doble ejecución)
    if state.get("db_results") or state.get("agent_results", {}).get("medical_search"):
        logger.info("ROUTING: Operación ya ejecutada, terminando flujo")
        return END

    # 1. Verificar Dashboard Intelligence (NUEVO - Prioridad más alta para visualización)
    if needs_dashboard_intelligence(state) == "dashboard_intelligence":
        return "dashboard_intelligence"

    # 2. Verificar Medical Intelligence (consultas médicas simples)
    if needs_medical_intelligence(state) == "medical_intelligence":
        return "medical_intelligence"

    # 3. Verificar Medical Knowledge (RAG)
    if needs_medical_knowledge(state) == "medical_knowledge":
        return "medical_knowledge"


    # 3. Verificar Medical Search (análisis complejo de datos médicos)
    if needs_medical_search(state) == "medical_query":
        return "medical_query"

    # 4. Verificar si necesita DB General
    if needs_database(state) == "database":
        return "database"

    # 5. Verificar si necesita búsqueda web
    if should_search(state) == "query_analyzer":
        return "query_analyzer"

    # 6. No necesita nada más, terminar
    logger.info("🔀 ROUTING: No hay operaciones pendientes → END")
    return END

    # 4. Verificar si necesita búsqueda (vía Query Analyzer primero)
    if should_search(state) == "open_search":
        logger.info("ROUTING: Búsqueda detectada, enrutando vía query_analyzer")
        return "query_analyzer"

    # 5. Terminar
    return END


def route_after_query_analyzer(state: CognitaState) -> str:
    """
    Routing después del Query Analyzer
    Si hay metadata de análisis, proceder a búsqueda
    """
    if state.get("search_metadata"):
        logger.info("ROUTING: Análisis completado, ejecutando búsqueda")
        return "open_search"

    logger.warning("ROUTING: No hay metadata de análisis, terminando")
    return END


def build_graph(db_manager: UserDataManager = None):
    """
    Construye el grafo con checkpointer para memoria persistente
    
    Args:
        db_manager: UserDataManager compartido (opcional, se crea uno si no se proporciona)
        
    Returns:
        Tupla (app, conversational_node, search_node, emotion_node, medical_node, db_manager)
    """
    logger.info("=" * 60)
    logger.info("CONSTRUYENDO GRAFO PRINCIPAL")
    logger.info("=" * 60)

    # ==================== INICIALIZAR DB MANAGER ====================
    
    if not db_manager:
        logger.info("Creando UserDataManager...")
        db_manager = UserDataManager()
        
        # Inicializar de forma síncrona (manejo correcto de event loop)
        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                # Si ya hay un event loop corriendo, usar nest_asyncio
                import nest_asyncio
                nest_asyncio.apply()
            loop.run_until_complete(db_manager.initialize())
            logger.info("[OK] UserDataManager inicializado")
        except RuntimeError:
            # Si no hay event loop, crear uno nuevo
            asyncio.run(db_manager.initialize())
            logger.info("[OK] UserDataManager inicializado (nuevo event loop)")
    else:
        logger.info("[OK] Usando UserDataManager existente")

    # ==================== CREAR CHECKPOINTER ====================
    
    checkpointer = MemorySaver()
    logger.info("[OK] Checkpointer inicializado")

    # ==================== CREAR GRAFO ====================
    
    workflow = StateGraph(CognitaState)

    # ==================== INICIALIZAR NODOS ====================

    # Nota: node_conversacional es ahora una función pura, no se instancia
    query_analyzer_node = QueryAnalyzerAgent()
    search_node = OpenSearchAgent()
    emotion_node = EmotionDetectorAgent()
    
    logger.info("[OK] Nodos principales inicializados")
    logger.info("  - Conversacional (Functional)")
    logger.info("  - Query Analyzer")
    logger.info("  - Open Search")
    logger.info("  - Emotion Detector")

    # ==================== DATABASE WRAPPER ====================
    
    def database_wrapper(state: CognitaState) -> dict:
        """
        Wrapper que transforma estado padre -> DB -> estado padre
        Usa el db_manager compartido del closure
        
        Args:
            state: Estado del grafo principal
            
        Returns:
            Actualización del estado padre con resultados DB
        """
        try:
            logger.info("=" * 60)
            logger.info("EJECUTANDO SUBGRAFO DE BASE DE DATOS")
            
            # 1. Transformar estado padre a estado DB
            db_state = db_transform_input(state)
            logger.info(f"  Input: operation={db_state.get('operation_type')}, user={db_state.get('user_id')}")
            
            # 2. Construir y ejecutar subgrafo con manager compartido
            db_subgraph = build_database_subgraph(db_manager)  # ← Pasar manager
            result_db_state = db_subgraph.invoke(db_state)
            
            # 3. Transformar resultado de vuelta al estado padre
            parent_update = db_transform_output(result_db_state)
            
            logger.info(f"  Output: affected_rows={parent_update['db_results'].get('affected_rows')}")
            logger.info(f"  Error: {parent_update['db_results'].get('error') or 'None'}")
            logger.info("=" * 60)
            
            return parent_update
            
        except Exception as e:
            logger.error(f"ERROR en subgrafo DB: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            return {
                "db_results": {
                    "error": str(e),
                    "affected_rows": 0
                },
                "nodes_executed": ["database_subgraph_error"]
            }

    # ==================== MEDICAL ANALYTICS WRAPPER ====================
    
    def medical_analytics_wrapper(state: CognitaState) -> dict:
        """
        Wrapper que transforma estado padre -> Medical -> estado padre
        Ejecuta el subgrafo de analítica médica multi-paso
        
        Args:
            state: Estado del grafo principal
            
        Returns:
            Actualización del estado padre con resultados médicos
        """
        try:
            logger.info("=" * 60)
            logger.info("EJECUTANDO SUBGRAFO DE ANALÍTICA MÉDICA")
            
            # 1. Transformar estado padre a estado médico
            medical_state = medical_transform_input(state)
            logger.info(f"  Input: query='{medical_state.get('query')[:50]}...'")
            
            # 2. Construir y ejecutar subgrafo médico
            medical_subgraph = build_medical_subgraph()
            result_medical_state = medical_subgraph.invoke(medical_state)
            
            # 3. Transformar resultado de vuelta al estado padre
            parent_update = medical_transform_output(result_medical_state)
            
            logger.info(f"  Output: results={len(parent_update['agent_results']['medical_analytics']['data'])}")
            logger.info(f"  Response: {parent_update['agent_results']['medical_analytics']['response'][:100]}...")
            logger.info("=" * 60)
            
            return parent_update
            
        except Exception as e:
            logger.error(f"ERROR en subgrafo médico: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            return {
                "agent_results": {
                    "medical_analytics": {
                        "error": str(e),
                        "response": f"Error al procesar consulta médica: {str(e)}"
                    }
                },
                "nodes_executed": ["medical_subgraph_error"]
            }

    # ==================== AGREGAR NODOS AL GRAFO CON RETRY POLICIES ====================
    from langgraph.types import RetryPolicy

    # Nodos críticos con retry (errores transitorios: timeouts, rate limits, network)
    conversational_retry = RetryPolicy(
        max_attempts=3,                    # 3 intentos total (2 reintentos)
        initial_interval=1.0,              # 1 segundo inicial
        backoff_factor=2.0,                # 2x (1s → 2s → 4s)
        max_interval=10.0                  # Max 10 segundos
    )

    db_retry = RetryPolicy(
        max_attempts=4,                    # DB más crítica, más reintentos
        initial_interval=0.5,              # Empieza más rápido
        backoff_factor=2.0,
        max_interval=30.0                  # Max 30 segundos para DB
    )

    search_retry = RetryPolicy(
        max_attempts=3,
        initial_interval=2.0,              # Búsqueda externa, espera inicial más larga
        backoff_factor=1.5,                # Backoff más suave
        max_interval=15.0
    )

    # Agregar nodos CON retry policies
    workflow.add_node(
        "conversational",
        node_conversacional,
        retry_policy=conversational_retry
    )

    workflow.add_node(
        "query_analyzer",
        query_analyzer_node,
        retry_policy=RetryPolicy(max_attempts=2, initial_interval=1.0)
    )

    workflow.add_node(
        "open_search",
        search_node,
        retry_policy=search_retry
    )

    workflow.add_node(
        "emotion_detector",
        emotion_node,
        retry_policy=RetryPolicy(max_attempts=2, initial_interval=1.0)
    )

    workflow.add_node(
        "medical_query",
        medical_analytics_wrapper,
        retry_policy=RetryPolicy(max_attempts=3, initial_interval=1.0)
    )

    workflow.add_node(
        "database",
        database_wrapper,
        retry_policy=db_retry
    )

    workflow.add_node(
        "medical_intelligence",
        MedicalIntelligenceNode(),
        retry_policy=db_retry  # Reusa retry de DB (operación crítica)
    )

    workflow.add_node(
        "dashboard_intelligence",
        DashboardIntelligenceNode(),
        retry_policy=RetryPolicy(max_attempts=3, initial_interval=1.5)  # Dashboard puede ser más lento
    )

    workflow.add_node(
        "medical_knowledge",
        MedicalKnowledgeNode(),
        retry_policy=RetryPolicy(max_attempts=2, initial_interval=1.0)
    )


    logger.info("[OK] Nodos integrados CON retry policies")
    logger.info("  - Conversational: 3 intentos, 1-10s backoff")
    logger.info("  - Query Analyzer: 2 intentos, 1s backoff")
    logger.info("  - Open Search: 3 intentos, 2-15s backoff")
    logger.info("  - Emotion Detector: 2 intentos, 1s backoff")
    logger.info("  - Dashboard Intelligence: 3 intentos, 1.5s backoff (NUEVO)")
    logger.info("  - Medical Intelligence: 3 intentos, 1s backoff")
    logger.info("  - Medical Query: 3 intentos, 1s backoff")
    logger.info("  - Database: 4 intentos, 0.5-30s backoff")
    logger.info("  - Database: 4 intentos, 0.5-30s backoff")

    # ==================== CONFIGURAR FLUJO ====================
    
    # Entry point
    workflow.set_entry_point("conversational")
    logger.info("[OK] Entry point: conversational")

    # Routing condicional desde conversational
    workflow.add_conditional_edges(
        "conversational",
        route_after_conversational,
        {
            "dashboard_intelligence": "dashboard_intelligence",  # 🖥️ Nueva ruta para dashboard
            "medical_knowledge": "medical_knowledge",  # 🧠 Nueva ruta para RAG
            "medical_query": "medical_query",  # 🏥 Nueva ruta
            "medical_intelligence": "medical_intelligence",  # 🏥 Nueva ruta para inteligencia médica

            "database": "database",
            "query_analyzer": "query_analyzer",
            END: END
        }
    )
    logger.info("[OK] Routing configurado: conversational -> [medical_intelligence|medical|database|search|end]")

    # Routing condicional desde query_analyzer
    workflow.add_conditional_edges(
        "query_analyzer",
        route_after_query_analyzer,
        {
            "open_search": "open_search",
            END: END
        }
    )
    
    # Después de DB, volver a conversational
    workflow.add_edge("database", "conversational")
    
    # Después de Dashboard Intelligence, volver a conversational (para mantener conversación)
    workflow.add_edge("dashboard_intelligence", "conversational")
    
    # Después de Medical Intelligence, TERMINAR (evita loop infinito en caso de errores)
    # IMPORTANTE: No volver a conversational porque puede causar re-routing infinito
    workflow.add_edge("medical_intelligence", END)

    # Después de Medical Knowledge, volver a conversational (para mantener conversación)
    workflow.add_edge("medical_knowledge", "conversational")

    
    # Después de Medical Query, terminar (o volver a conversational si se desea loop)
    # Por ahora terminamos para entregar la respuesta directa
    workflow.add_edge("medical_query", END)
    
    # Después de búsqueda, terminar
    workflow.add_edge("open_search", END)

    # ==================== CONFIGURAR HUMAN-IN-THE-LOOP (INTERRUPTS) ====================
    
    # HITL para operaciones críticas: database y medical_query
    # Estas operaciones pausarán el grafo y esperarán aprobación del usuario
    
    # ==================== COMPILAR GRAFO CON HITL ====================
    
    app = workflow.compile(
        checkpointer=checkpointer,
        interrupt_before=["database", "medical_query", "dashboard_intelligence"]  # Pausar ANTES de estos nodos
    )

    logger.info("[OK] HITL (Human-in-the-Loop) configurado")
    logger.info("  🔒 database: Requiere aprobación antes de ejecutar")
    logger.info("  🏥 medical_query: Requiere aprobación antes de ejecutar")
    logger.info("  🖥️ dashboard_intelligence: Requiere aprobación antes de ejecutar")
    logger.info("  ✓ open_search: Auto-ejecuta")
    logger.info("  ✓ conversational: Auto-ejecuta")
    logger.info("  ✓ medical_intelligence: Auto-ejecuta")
    logger.info("  ✓ medical_knowledge: Auto-ejecuta")


    logger.info("=" * 60)
    logger.info("[OK] GRAFO COMPILADO EXITOSAMENTE")
    logger.info("  Flujo principal:")
    logger.info("    conversational -> [dashboard_intelligence|medical_intelligence|medical|database|search|end]")
    logger.info("  Dashboard Intelligence (NUEVO):")
    logger.info("    conversational -> dashboard_intelligence -> conversational")
    logger.info("  Medical Intelligence:")
    logger.info("    conversational -> medical_intelligence -> conversational")
    logger.info("  Query Analysis:")
    logger.info("    query_analyzer -> [analyze query -> open_search]")
    logger.info("  Subgrafo DB:")
    logger.info("    validate -> [save|retrieve|update|delete] -> format")
    logger.info("  Base de datos:")
    logger.info(f"    PostgreSQL: configurado para medical data")
    logger.info("=" * 60)

    return app, node_conversacional, search_node, emotion_node, db_manager


# ==================== GRAFOS COMPIlADOS INDIVIDUALES PARA LANGGRAPH STUDIO ====================
# Funciones que retornan grafos compilados - NO se compilan al nivel del módulo
# Evita problemas de event loop durante la importación

# Cache global para evitar recompilar grafos múltiples veces
_graph_cache = {}
_db_manager_cache = None

def _get_db_manager():
    """Obtiene una instancia compartida de UserDataManager con inicialización lazy"""
    global _db_manager_cache
    if _db_manager_cache is None:
        _db_manager_cache = UserDataManager()
        try:
            asyncio.run(_db_manager_cache.initialize())
        except RuntimeError as e:
            if "asyncio.run() cannot be called from a running event loop" in str(e):
                # Si ya hay un loop corriendo, usar nest_asyncio
                import nest_asyncio
                nest_asyncio.apply()
                # Usar el loop existente
                loop = asyncio.get_event_loop()
                loop.run_until_complete(_db_manager_cache.initialize())
            else:
                raise
    return _db_manager_cache

def _cached_graph(key, builder_func):
    """Helper para cache de grafos compilados"""
    if key not in _graph_cache:
        logger.info(f"Compilando grafo: {key}")
        _graph_cache[key] = builder_func()
        logger.info(f"[OK] {key} compilado y cacheado")
    return _graph_cache[key]

# Grafo Conversacional
def cognita_conversational():
    """Grafo conversacional - Compilado lazy con cache"""
    return _cached_graph("conversational", lambda: StateGraph(CognitaState)
        .add_node("conversational", node_conversacional)
        .set_entry_point("conversational")
        .add_edge("conversational", END)
        .compile(checkpointer=MemorySaver()))

# Grafo Query Analyzer
def cognita_query_analyzer():
    """Grafo Query Analyzer - Compilado lazy con cache"""
    return _cached_graph("query_analyzer", lambda: StateGraph(CognitaState)
        .add_node("query_analyzer", QueryAnalyzerAgent())
        .set_entry_point("query_analyzer")
        .add_edge("query_analyzer", END)
        .compile(checkpointer=MemorySaver()))

# Grafo Open Search
def cognita_open_search():
    """Grafo Open Search - Compilado lazy con cache"""
    return _cached_graph("open_search", lambda: StateGraph(CognitaState)
        .add_node("open_search", OpenSearchAgent())
        .set_entry_point("open_search")
        .add_edge("open_search", END)
        .compile(checkpointer=MemorySaver()))

# Grafo Emotion Detector
def cognita_emotion_detector():
    """Grafo Emotion Detector - Compilado lazy con cache"""
    return _cached_graph("emotion_detector", lambda: StateGraph(CognitaState)
        .add_node("emotion_detector", EmotionDetectorAgent())
        .set_entry_point("emotion_detector")
        .add_edge("emotion_detector", END)
        .compile(checkpointer=MemorySaver()))

# Grafo Database (subgrafo completo)
def cognita_database():
    """Grafo Database - Compilado lazy con cache"""
    return _cached_graph("database", lambda: build_database_subgraph(_get_db_manager()))

# Grafo Validate Query
def cognita_validate_query():
    """Grafo Validate Query - Compilado lazy con cache"""
    return _cached_graph("validate_query", lambda: StateGraph(CognitaState)
        .add_node("validate_query", NodeValidateQuery())
        .set_entry_point("validate_query")
        .add_edge("validate_query", END)
        .compile(checkpointer=MemorySaver()))

# Grafo Save Data
def cognita_save_data():
    """Grafo Save Data - Compilado lazy con cache"""
    return _cached_graph("save_data", lambda: StateGraph(CognitaState)
        .add_node("save_data", NodeSaveData(_get_db_manager()))
        .set_entry_point("save_data")
        .add_edge("save_data", END)
        .compile(checkpointer=MemorySaver()))

# Grafo Retrieve Data
def cognita_retrieve_data():
    """Grafo Retrieve Data - Compilado lazy con cache"""
    return _cached_graph("retrieve_data", lambda: StateGraph(CognitaState)
        .add_node("retrieve_data", NodeRetrieveData(_get_db_manager()))
        .set_entry_point("retrieve_data")
        .add_edge("retrieve_data", END)
        .compile(checkpointer=MemorySaver()))

# Grafo Update Data
def cognita_update_data():
    """Grafo Update Data - Compilado lazy con cache"""
    return _cached_graph("update_data", lambda: StateGraph(CognitaState)
        .add_node("update_data", NodeUpdateData(_get_db_manager()))
        .set_entry_point("update_data")
        .add_edge("update_data", END)
        .compile(checkpointer=MemorySaver()))

# Grafo Delete Data
def cognita_delete_data():
    """Grafo Delete Data - Compilado lazy con cache"""
    return _cached_graph("delete_data", lambda: StateGraph(CognitaState)
        .add_node("delete_data", NodeDeleteData(_get_db_manager()))
        .set_entry_point("delete_data")
        .add_edge("delete_data", END)
        .compile(checkpointer=MemorySaver()))

# Grafo Format Results
def cognita_format_results():
    """Grafo Format Results - Compilado lazy con cache"""
    return _cached_graph("format_results", lambda: StateGraph(CognitaState)
        .add_node("format_results", NodeFormatResults())
        .set_entry_point("format_results")
        .add_edge("format_results", END)
        .compile(checkpointer=MemorySaver()))

# Grafo Completo
def get_cognita_graph():
    """Grafo Completo - Compilado lazy con cache"""
    return _cached_graph("complete", lambda: build_graph()[0])

# Exportar funciones
__all__ = [
    "build_graph",
    "get_cognita_graph",
    "cognita_conversational",
    "cognita_query_analyzer",
    "cognita_open_search",
    "cognita_emotion_detector",
    "cognita_database",
    "cognita_validate_query",
    "cognita_save_data",
    "cognita_retrieve_data",
    "cognita_update_data",
    "cognita_delete_data",
    "cognita_format_results"
]