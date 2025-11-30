"""
API Routes - Endpoints de Cognita AI
Separación de responsabilidades: routing vs servidor
Patrón LangGraph: nodos reciben 'state' y retornan actualizaciones
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime
import re
import logging

from cognita.states.state_padre import StateManager
from cognita.nodes.node_conversacional import node_conversacional
from cognita.nodes.open_search_agent import OpenSearchAgent
from cognita.nodes.emotion_detector_agent import EmotionDetectorAgent
from cognita.memory import HybridMemory

logger = logging.getLogger(__name__)

# Crear router
router = APIRouter(prefix="/api/v1")

# Instancias globales (se inicializarán desde main.py)
app_graph = None
conversational_node = None  # Ya no es una clase, es una función
search_node: Optional[OpenSearchAgent] = None
emotion_node: Optional[EmotionDetectorAgent] = None
memory: Optional[HybridMemory] = None


# ============= MODELOS PYDANTIC =============

class UserRegisterRequest(BaseModel):
    """Solicitud de registro de usuario"""
    username: str
    email: str
    password: str
    full_name: Optional[str] = None


class UserLoginRequest(BaseModel):
    """Solicitud de login"""
    username: str
    password: str


class AuthResponse(BaseModel):
    """Respuesta de autenticación"""
    success: bool
    message: str
    token: Optional[str] = None
    user_id: Optional[str] = None
    username: Optional[str] = None


class QueryRequest(BaseModel):
    """Solicitud de consulta"""
    query: str
    token: Optional[str] = None  # ← Ahora usa token en lugar de user_id
    user_id: Optional[str] = "anonymous"  # ← Mantener para compatibilidad
    context: Optional[Dict[str, Any]] = None
    new_session: Optional[bool] = False


class QueryResponse(BaseModel):
    """Respuesta de consulta"""
    query: str
    response: str
    agents_used: List[str]
    timestamp: str
    success: bool
    db_results: Optional[Dict[str, Any]] = None
    thread_id: Optional[str] = None


class DBOperationRequest(BaseModel):
    """Solicitud de operación de base de datos"""
    operation: str  # 'save', 'retrieve', 'update', 'delete'
    user_id: str
    category: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
    filters: Optional[Dict[str, Any]] = None


class DBOperationResponse(BaseModel):
    """Respuesta de operación de base de datos"""
    operation: str
    success: bool
    results: Optional[Dict[str, Any]] = None
    message: str
    timestamp: str


class HealthResponse(BaseModel):
    """Respuesta de estado"""
    status: str
    version: str
    timestamp: str
    nodes_loaded: int


# ============= FUNCIONES DE INICIALIZACIÓN =============

def initialize_routes(graph, conv_node, srch_node, emot_node, mem: HybridMemory):
    """
    Inicializa las instancias globales del router
    Debe ser llamado desde main.py durante startup
    """
    global app_graph, conversational_node, search_node, emotion_node, memory
    app_graph = graph
    conversational_node = conv_node
    search_node = srch_node
    emotion_node = emot_node
    memory = mem


# ============= ENDPOINTS =============

@router.get("/", response_model=Dict[str, str])
async def root():
    """Endpoint raíz"""
    return {
        "name": "Cognita AI Assistant",
        "version": "2.1.0",
        "status": "online",
        "message": "Cognita AI Assistant con gestión de base de datos"
    }


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Verificación de salud"""
    nodes_count = sum([
        1 if conversational_node else 0,
        1 if search_node else 0,
        1 if emotion_node else 0,
        1  # database subgraph
    ])
    
    return HealthResponse(
        status="healthy",
        version="2.1.0 (LangGraph + DB)",
        timestamp=datetime.now().isoformat(),
        nodes_loaded=nodes_count
    )


@router.post("/query", response_model=QueryResponse)
async def chat_endpoint(request: QueryRequest):
    """
    Endpoint principal de chat con grafo LangGraph completo
    Incluye soporte para operaciones de base de datos y gestión de sesiones
    """
    try:
        start_time = datetime.now()

        logger.info("NUEVA CONSULTA")
        logger.info(f"Usuario: {request.user_id}")
        logger.info(f"Consulta: {request.query}")
        logger.info(f"Nueva sesión: {request.new_session}")
        logger.info(f"Timestamp: {start_time.strftime('%Y-%m-%d %H:%M:%S')}")

        # 1. Gestionar sesión
        thread_id = None
        if memory and request.user_id and request.user_id != "anonymous":
            try:
                # Si se solicita nueva sesión, limpiar la anterior
                if request.new_session:
                    await memory.clear_session(request.user_id)
                    thread_id = await memory.create_session(request.user_id)
                    logger.info(f"Nueva sesión creada: {thread_id}")
                else:
                    # Obtener sesión actual o crear una nueva
                    thread_id = await memory.get_current_session(request.user_id)
                    if not thread_id:
                        thread_id = await memory.create_session(request.user_id)
                        logger.info(f"Sesión creada: {thread_id}")
                    else:
                        logger.info(f"Sesión existente: {thread_id}")
            except Exception as e:
                logger.warning(f"Error gestionando sesión: {e}")
                thread_id = f"user_{request.user_id}"
        else:
            thread_id = f"user_{request.user_id}"

        # 2. Inicializar estado
        state = StateManager.initialize_state(
            query=request.query,
            context=request.context or {}
        )

        # 3. Recuperar historial conversacional (filtrado por thread_id)
        conversation_history = []
        if memory and request.user_id and request.user_id != "anonymous":
            try:
                history = await memory.get_conversation_history(
                    request.user_id, 
                    thread_id=thread_id,  # ← Filtrar por sesión
                    limit=10
                )
                conversation_history = history
                logger.info(f"Historial recuperado: {len(history)} interacciones de esta sesión")
            except Exception as e:
                logger.warning(f"Error recuperando historial: {e}")

        state["conversation_history"] = conversation_history

        # 4. Detectar si es operación DB y agregar contexto
        query_lower = request.query.lower()
        db_keywords = ["guarda", "guardar", "almacena", "recupera", "busca en mis", 
                       "actualiza", "modifica", "elimina", "borra"]
        
        if any(kw in query_lower for kw in db_keywords):
            state["context"]["user_id"] = request.user_id
            logger.info("Operación de base de datos detectada")

        # 5. Invocar grafo con thread_id
        config = {"configurable": {"thread_id": thread_id}}

        if not app_graph:
            raise Exception("Grafo no inicializado")

        result = await app_graph.ainvoke(state, config=config)

        # 6. Extraer respuesta
        agent_results = result.get("agent_results", {})
        db_results = result.get("db_results")

        # Priorizar respuesta según nodo ejecutado
        if "medical_intelligence" in agent_results:
            # Nodo de inteligencia médica (datos estructurados)
            medical_data = agent_results["medical_intelligence"]
            response_text = f"Datos médicos recuperados: {medical_data.get('query_type', 'consulta')}"
            logger.info("Respuesta generada por medical_intelligence")
        elif "medical_knowledge" in agent_results:
            # Nodo RAG médico
            response_text = agent_results["medical_knowledge"].get("response", "")
            logger.info("Respuesta generada por medical_knowledge (RAG)")
        elif "dashboard_intelligence" in agent_results:
            # Nodo de dashboard
            dashboard_data = agent_results["dashboard_intelligence"]
            response_text = f"Dashboard actualizado: {dashboard_data.get('narrative', {}).get('summary', '')}"
            logger.info("Respuesta generada por dashboard_intelligence")
        elif "open_search" in agent_results:
            response_text = agent_results["open_search"].get("synthesis", "")
            logger.info("Respuesta generada por búsqueda web")
        elif db_results:
            response_text = agent_results.get("conversational", {}).get("response", 
                                             "Operación de base de datos completada")
            logger.info("Respuesta generada con operación DB")
        else:
            response_text = agent_results.get("conversational", {}).get("response", "")
            logger.info("Respuesta generada por nodo conversacional")

        # Validar response_text
        if not isinstance(response_text, str):
            response_text = str(response_text) if response_text else "No se pudo generar respuesta"

        query_type = result.get("query_type", "conversational")
        user_emotion = result.get("user_emotion", "neutral")
        nodes_executed = result.get("nodes_executed", [])

        # Log de respuesta
        end_time = datetime.now()
        processing_time = (end_time - start_time).total_seconds()

        logger.info("RESPUESTA GENERADA")
        logger.info(f"Tipo: {query_type}")
        logger.info(f"Emoción: {user_emotion}")
        logger.info(f"Nodos: {nodes_executed}")
        logger.info(f"DB ejecutada: {'Sí' if db_results else 'No'}")
        logger.info(f"Tiempo: {processing_time:.2f}s")

        try:
            clean_text = re.sub(r'[^\w\s\-\|\,\.\:\;\(\)]', '[EMOJI]', response_text[:200])
            logger.info(f"Respuesta: {clean_text}{'...' if len(response_text) > 200 else ''}")
        except Exception as e:
            logger.warning(f"Error limpiando texto: {e}")

        logger.info("-" * 50)

        # 7. Almacenar en memoria (con thread_id)
        if request.user_id != "anonymous" and memory:
            try:
                await memory.store_episodic_memory(
                    user_id=str(request.user_id),
                    interaction={
                        "query": request.query,
                        "response": response_text,
                        "timestamp": start_time.isoformat(),
                        "query_type": query_type,
                        "user_emotion": user_emotion,
                        "nodes_activated": nodes_executed,
                        "db_operation": bool(db_results),
                        "success": True
                    },
                    thread_id=thread_id  # ← Asociar a sesión
                )
            except Exception as e:
                logger.warning(f"Error guardando en memoria: {e}")

        return QueryResponse(
            query=request.query,
            response=response_text,
            agents_used=nodes_executed,
            timestamp=start_time.isoformat(),
            success=True,
            db_results=db_results,
            thread_id=thread_id  # ← Retornar thread_id
        )

    except Exception as e:
        error_msg = f"Error procesando consulta: {str(e)}"
        logger.error(f"ERROR: {error_msg}")
        logger.error(f"Consulta: {request.query}")
        logger.error(f"Usuario: {request.user_id}")
        logger.error("-" * 50)

        return QueryResponse(
            query=request.query,
            response="Lo siento, ocurrió un error procesando tu consulta.",
            agents_used=[],
            timestamp=datetime.now().isoformat(),
            success=False
        )


@router.post("/database", response_model=DBOperationResponse)
async def database_operation(request: DBOperationRequest):
    """
    Endpoint directo para operaciones de base de datos
    """
    try:
        start_time = datetime.now()
        
        logger.info(f"OPERACIÓN DB DIRECTA: {request.operation}")
        logger.info(f"Usuario: {request.user_id}")
        logger.info(f"Categoría: {request.category}")

        # Crear query artificial para activar subgrafo DB
        query_map = {
            "save": f"Guarda estos datos en {request.category or 'general'}",
            "retrieve": f"Recupera datos de {request.category or 'general'}",
            "update": f"Actualiza datos en {request.category or 'general'}",
            "delete": f"Elimina datos de {request.category or 'general'}"
        }

        state = StateManager.initialize_state(
            query=query_map.get(request.operation, ""),
            context={
                "user_id": request.user_id,
                "category": request.category,
                "data": request.data,
                "filters": request.filters
            }
        )
        state["db_operation"] = request.operation

        thread_id = f"db_{request.user_id}_{start_time.timestamp()}"
        config = {"configurable": {"thread_id": thread_id}}

        result = await app_graph.ainvoke(state, config=config)
        db_results = result.get("db_results")

        logger.info(f"Operación DB completada en {(datetime.now() - start_time).total_seconds():.2f}s")

        return DBOperationResponse(
            operation=request.operation,
            success=bool(db_results and not db_results.get("error")),
            results=db_results,
            message=db_results.get("error", "Operación exitosa") if db_results else "Sin resultados",
            timestamp=start_time.isoformat()
        )

    except Exception as e:
        logger.error(f"Error en operación DB: {e}")
        return DBOperationResponse(
            operation=request.operation,
            success=False,
            results=None,
            message=str(e),
            timestamp=datetime.now().isoformat()
        )


@router.get("/agents")
async def list_agents():
    """Lista nodos disponibles"""
    try:
        agents = {
            "conversational": {
                "name": conversational_node.name if conversational_node else "Nodo Conversacional",
                "description": conversational_node.description if conversational_node else "Nodo principal",
                "type": "conversational",
                "status": "active" if conversational_node else "inactive"
            },
            "database": {
                "name": "Database Manager",
                "description": "Gestión de datos personalizados",
                "type": "database",
                "status": "active"
            }
        }
        
        if search_node:
            agents["open_search"] = {
                "name": "Open Search",
                "description": "Búsqueda web en tiempo real",
                "type": "search",
                "status": "active"
            }
            
        return agents
        
    except Exception as e:
        logger.error(f"Error obteniendo nodos: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats")
async def get_stats():
    """Estadísticas del sistema"""
    try:
        return {
            "version": "2.1.0 (LangGraph + DB)",
            "nodes_count": 4,  # conversational, search, emotion, database
            "memory_initialized": memory is not None,
            "features": ["chat", "search", "emotion_detection", "database_management", "session_management"],
            "nodes": {
                "conversational": {"status": "active" if conversational_node else "inactive"},
                "search": {"status": "active" if search_node else "inactive"},
                "emotion": {"status": "active" if emotion_node else "inactive"},
                "database": {"status": "active"}
            }
        }
    except Exception as e:
        logger.error(f"Error obteniendo estadísticas: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/session/clear")
async def clear_session(user_id: str):
    """
    Limpia la sesión actual del usuario (útil para empezar conversación nueva)
    """
    try:
        if not memory:
            raise HTTPException(status_code=500, detail="Memoria no inicializada")
        
        success = await memory.clear_session(user_id)
        
        if success:
            return {
                "success": True,
                "message": f"Sesión limpiada para usuario {user_id}",
                "timestamp": datetime.now().isoformat()
            }
        else:
            raise HTTPException(status_code=500, detail="Error limpiando sesión")
            
    except Exception as e:
        logger.error(f"Error limpiando sesión: {e}")
        raise HTTPException(status_code=500, detail=str(e))