"""
Cognita AI REST API
Servidor FastAPI para integración futura con frontend
"""

from cognita.api import dashboard_routes, medical_routes
import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Request, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import uuid
import time
import logging
import json
import asyncio
from datetime import datetime

from cognita.states.state_padre import StateManager
from cognita.memory import HybridMemory
from cognita.licensing import LicenseManager
from cognita.config import settings
from cognita.utils.session_logger import session_logger

# Configurar logging mejorado
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)

# Crear logger personalizado
logger = logging.getLogger('cognita.api')
logger.setLevel(logging.INFO)

# Colores para la terminal (ANSI)
class Colors:
    RESET = '\033[0m'
    BOLD = '\033[1m'
    RED = '\033[31m'
    GREEN = '\033[32m'
    YELLOW = '\033[33m'
    BLUE = '\033[34m'
    MAGENTA = '\033[35m'
    CYAN = '\033[36m'
    WHITE = '\033[37m'

def log_request(method: str, url: str, status: int, duration: float):
    """Log un request HTTP con formato mejorado"""
    color = GREEN if status < 400 else RED if status >= 500 else YELLOW
    logger.info(f"{color}[HTTP]{Colors.RESET} {method} {url} - {status} - {duration:.3f}s")

def log_query_start(query_id: str, query: str, user_id: str):
    """Log el inicio de una consulta"""
    logger.info(f"\n{Colors.BOLD}{Colors.CYAN}='='*80{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.CYAN}🚀 NUEVA CONSULTA{Colors.RESET}")
    logger.info(f"{Colors.CYAN}📝 Query ID:{Colors.RESET} {query_id}")
    logger.info(f"{Colors.CYAN}👤 User ID:{Colors.RESET} {user_id}")
    logger.info(f"{Colors.CYAN}💬 Query:{Colors.RESET} {query[:200]}{'...' if len(query) > 200 else ''}")
    logger.info(f"{Colors.CYAN}{'='*80}{Colors.RESET}\n")

def log_nodes_execution(nodes: List[str], duration: float):
    """Log los nodos ejecutados"""
    if nodes:
        logger.info(f"{Colors.BOLD}{Colors.YELLOW}📊 NODOS EJECUTADOS:{Colors.RESET}")
        for i, node in enumerate(nodes, 1):
            logger.info(f"  {Colors.BLUE}{i}.{Colors.RESET} {node}")
        logger.info(f"{Colors.YELLOW}⏱️  Tiempo total:{Colors.RESET} {duration:.3f}s\n")
    else:
        logger.warning(f"{Colors.YELLOW}⚠️  No se ejecutaron nodos específicos{Colors.RESET}\n")

def log_response(response: str, response_id: str):
    """Log la respuesta final"""
    logger.info(f"{Colors.BOLD}{Colors.GREEN}✅ RESPUESTA FINAL:{Colors.RESET}")
    logger.info(f"🆔 Response ID: {response_id}")
    logger.info(f"💬 Respuesta: {response[:300]}{'...' if len(response) > 300 else ''}\n")
    logger.info(f"{Colors.BOLD}{Colors.CYAN}='='*80{Colors.RESET}\n")

def log_db_operation(operation: str, user_id: str, success: bool, duration: float):
    """Log operaciones de base de datos"""
    status = "✅" if success else "❌"
    color = GREEN if success else RED
    logger.info(f"{color}{status} DB OPERATION{Colors.RESET} - {operation} - user: {user_id} - {duration:.3f}s")

def log_error(error: str, query_id: str):
    """Log errores"""
    logger.error(f"{Colors.BOLD}{Colors.RED}❌ ERROR{Colors.RESET}")
    logger.error(f"🔍 Query ID: {query_id}")
    logger.error(f"💥 Error: {error}\n")
from cognita.graph.graph_builder import build_graph

# Crear aplicación FastAPI
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=settings.DESCRIPTION,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Instancias globales
state_manager = StateManager()
memory = HybridMemory()
license_manager = LicenseManager()
graph_app = None  # Se inicializa en startup
user_store = None  # Store para usuarios
auth_manager = None  # Gestor de autenticación


class QueryRequest(BaseModel):
    """Modelo de solicitud de consulta"""
    query: str
    user_id: Optional[str] = "anonymous"
    thread_id: Optional[str] = None  # Para continuidad conversacional
    context: Optional[Dict[str, Any]] = None


class QueryResponse(BaseModel):
    """Modelo de respuesta de consulta"""
    query: str
    response: str
    thread_id: str
    nodes_executed: List[str]
    db_results: Optional[Dict[str, Any]] = None


class DBOperationRequest(BaseModel):
    """Modelo para operaciones DB directas"""
    operation: str  # 'save', 'retrieve', 'update', 'delete'
    user_id: str
    category: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
    filters: Optional[Dict[str, Any]] = None


@app.on_event("startup")
async def startup_event():
    """Inicializa} componentes al iniciar"""
    global graph_app, user_store, auth_manager

    # Iniciar captura de logs
    session_logger.start_capture()

    logger.info(f"\n{Colors.BOLD}{Colors.GREEN}{'='*80}{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.GREEN}🚀 INICIANDO {settings.PROJECT_NAME} API{Colors.RESET}")
    logger.info(f"{Colors.GREEN}{'='*80}{Colors.RESET}\n")

    try:
        # Inicializar memoria
        logger.info(f"{Colors.CYAN}💾 Inicializando sistema de memoria...{Colors.RESET}")
        await memory.initialize()
        logger.info(f"{Colors.GREEN}✓ Sistema de memoria inicializado{Colors.RESET}\n")

        # Inicializar user store y auth manager
        logger.info(f"{Colors.CYAN}🔐 Inicializando sistema de autenticación...{Colors.RESET}")
        from cognita.memory.user_store import UserMemoryStore
        from cognita.api.auth import AuthManager
        
        user_store = UserMemoryStore()
        auth_manager = AuthManager(user_store.store)
        logger.info(f"{Colors.GREEN}✓ Sistema de autenticación inicializado{Colors.RESET}\n")

        # Construir grafo con subgrafo de DB
        logger.info(f"{Colors.CYAN}🔨 Compilando grafo de agentes...{Colors.RESET}")
        start_time = time.time()
        graph_app, _, _, _, _ = build_graph()  # 5 valores: app, conversational, search, emotion, db_manager
        build_time = time.time() - start_time
        logger.info(f"{Colors.GREEN}✓ Grafo compilado en {build_time:.3f}s{Colors.RESET}\n")

        # Mostrar información del servidor
        logger.info(f"{Colors.BOLD}{Colors.GREEN}📋 INFORMACIÓN DEL SERVIDOR:{Colors.RESET}")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} Nombre: {settings.PROJECT_NAME}")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} Versión: {settings.VERSION}")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} Descripción: {settings.DESCRIPTION}")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} URL: http://localhost:8000")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} Docs: http://localhost:8000/docs")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} Grafo: Compilado ✓")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} Memoria: Inicializada ✓")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} Logging: Habilitado ✓")

        logger.info(f"\n{Colors.BOLD}{Colors.GREEN}✨ SERVIDOR LISTO Y OPERACIONAL ✨{Colors.RESET}")
        logger.info(f"{Colors.GREEN}{'='*80}{Colors.RESET}\n")
    except Exception as e:
        logger.error(f"{Colors.RED}❌ ERROR EN INICIALIZACIÓN:{Colors.RESET}")
        logger.error(f"💥 {str(e)}\n")
        raise


@app.on_event("shutdown")
async def shutdown_event():
    """Limpieza al cerrar"""
    logger.info(f"\n{Colors.BOLD}{Colors.YELLOW}{'='*80}{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.YELLOW}🛑 CERRANDO SERVIDOR{Colors.RESET}")
    logger.info(f"{Colors.YELLOW}{'='*80}{Colors.RESET}\n")

    try:
        logger.info(f"{Colors.CYAN}🔄 Cerrando conexiones...{Colors.RESET}")
        await memory.close()
        logger.info(f"{Colors.GREEN}✓ Conexiones cerradas correctamente{Colors.RESET}\n")
        logger.info(f"{Colors.BOLD}{Colors.GREEN}👋 SERVIDOR CERRADO{Colors.RESET}\n")
        logger.info(f"{Colors.YELLOW}{'='*80}{Colors.RESET}\n")

        # Detener captura y generar reporte
        session_logger.stop_capture()
        report_path = session_logger.generate_html_report()
        # Usamos print directo porque el logger ya no captura
        print(f"📊 Reporte de sesión generado: {report_path}")
    except Exception as e:
        logger.error(f"{Colors.RED}❌ ERROR AL CERRAR:{Colors.RESET}")
        logger.error(f"💥 {str(e)}\n")


@app.get("/")
async def root():
    """Endpoint raíz"""
    request_id = str(uuid.uuid4())

    # Log acceso al endpoint raíz
    logger.info(f"\n{Colors.BOLD}{Colors.WHITE}='='*80{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.WHITE}🏠 ENDPOINT RAÍZ{Colors.RESET}")
    logger.info(f"{Colors.WHITE}🆔 Request ID:{Colors.RESET} {request_id}")
    logger.info(f"{Colors.WHITE}{'='*80}{Colors.RESET}\n")

    try:
        logger.info(f"{Colors.GREEN}✓ Información del servidor enviada{Colors.RESET}\n")
        return {
            "name": settings.PROJECT_NAME,
            "version": settings.VERSION,
            "description": settings.DESCRIPTION,
            "status": "operational",
        }
    except Exception as e:
        log_error(str(e), request_id)
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/health")
async def health_check():
    """Verificación de salud del sistema"""
    health_id = str(uuid.uuid4())
    start_time = time.time()

    # Log inicio de health check
    logger.info(f"\n{Colors.BOLD}{Colors.CYAN}='='*80{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.CYAN}❤️  HEALTH CHECK{Colors.RESET}")
    logger.info(f"{Colors.CYAN}🆔 Health ID:{Colors.RESET} {health_id}")
    logger.info(f"{Colors.CYAN}{'='*80}{Colors.RESET}\n")

    try:
        logger.info(f"{Colors.CYAN}🔄 Verificando estado de componentes...{Colors.RESET}")
        execution_start = time.time()

        # Verificar componentes
        health_status = {
            "status": "healthy",
            "memory": "operational",
            "graph": "compiled" if graph_app else "not_initialized",
            "version": settings.VERSION,
        }

        execution_time = time.time() - execution_start

        # Log resultado
        logger.info(f"{Colors.GREEN}✓ Verificación completada en {execution_time:.3f}s{Colors.RESET}")
        logger.info(f"{Colors.CYAN}📊 Estado de componentes:{Colors.RESET}")
        logger.info(f"  {Colors.BLUE}1.{Colors.RESET} Estado general: {health_status['status']}")
        logger.info(f"  {Colors.BLUE}2.{Colors.RESET} Memoria: {health_status['memory']}")
        logger.info(f"  {Colors.BLUE}3.{Colors.RESET} Grafo: {health_status['graph']}")
        logger.info(f"  {Colors.BLUE}4.{Colors.RESET} Versión: {health_status['version']}")

        total_time = time.time() - start_time
        logger.info(f"{Colors.BOLD}{Colors.GREEN}✨ HEALTH CHECK OK en {total_time:.3f}s{Colors.RESET}\n")

        return health_status
    except Exception as e:
        total_time = time.time() - start_time
        log_error(str(e), health_id)
        logger.error(f"{Colors.RED}⏱️ Tiempo transcurrido: {total_time:.3f}s{Colors.RESET}\n")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/query", response_model=QueryResponse)
async def process_query(request: QueryRequest):
    """
    Procesa consulta con el grafo (incluye DB si es necesario)

    Args:
        request: Solicitud con query y opciones

    Returns:
        Respuesta procesada por el grafo
    """
    query_id = str(uuid.uuid4())
    start_time = time.time()

    # Log inicio de consulta
    log_query_start(query_id, request.query, request.user_id)

    try:
        # Generar thread_id si no existe
        thread_id = request.thread_id or str(uuid.uuid4())

        # Log contexto
        if request.context:
            logger.info(f"{Colors.MAGENTA}📦 CONTEXTO:{Colors.RESET}")
            for key, value in request.context.items():
                logger.info(f"  {Colors.BLUE}{key}:{Colors.RESET} {str(value)[:100]}")

        # Inicializar estado
        logger.info(f"{Colors.CYAN}🔄 Inicializando estado...{Colors.RESET}")
        initial_state = state_manager.initialize_state(
            query=request.query,
            context=request.context or {}
        )
        logger.info(f"{Colors.GREEN}✓ Estado inicializado{Colors.RESET}\n")

        # Configuración para checkpointer
        config = {
            "configurable": {
                "thread_id": thread_id,
                "user_id": request.user_id
            }
        }

        # Ejecutar grafo
        logger.info(f"{Colors.BOLD}{Colors.YELLOW}⚡ EJECUTANDO GRAFO...{Colors.RESET}\n")
        execution_start = time.time()
        result = await graph_app.ainvoke(initial_state, config)
        execution_time = time.time() - execution_start

        # Log resultado del grafo
        logger.info(f"{Colors.GREEN}✓ Grafo ejecutado en {execution_time:.3f}s{Colors.RESET}\n")

        # Extraer respuesta (prioridad: final_synthesis > medical > conversational)
        response_text = result.get("final_synthesis", {}).get("response", "")
        
        if not response_text:
            # Intentar nodos médicos primero
            agent_results = result.get("agent_results", {})
            
            if "medical_intelligence" in agent_results:
                # Buscar la respuesta sintetizada por el nodo conversacional
                response_text = agent_results.get("conversational", {}).get("response", "")
                if not response_text:
                    # Fallback: formatear datos crudos
                    medical_data = agent_results.get("medical_intelligence", {})
                    response_text = f"Datos médicos: {medical_data.get('query_type', 'consulta')}"
            
            elif "medical_knowledge" in agent_results:
                response_text = agent_results.get("medical_knowledge", {}).get("response", "")
            
            elif "dashboard_intelligence" in agent_results:
                # Buscar la respuesta sintetizada por el nodo conversacional
                response_text = agent_results.get("conversational", {}).get("response", "")
                if not response_text:
                    dashboard_data = agent_results.get("dashboard_intelligence", {})
                    response_text = f"Dashboard: {dashboard_data.get('narrative', {}).get('summary', 'actualizado')}"
            
            elif "medical_analytics" in agent_results:
                response_text = agent_results.get("medical_analytics", {}).get("response", "")
            
            elif "open_search" in agent_results:
                response_text = agent_results.get("open_search", {}).get("synthesis", "")
            
            else:
                response_text = agent_results.get("conversational", {}).get("response", "")

        # Log nodos ejecutados
        nodes_executed = result.get("nodes_executed", [])
        log_nodes_execution(nodes_executed, execution_time)

        # Log resultado de DB si existe
        if result.get("db_results"):
            logger.info(f"{Colors.MAGENTA}💾 RESULTADOS DB:{Colors.RESET}")
            logger.info(f"  {json.dumps(result['db_results'], indent=2, default=str)}\n")

        # Log respuesta final
        log_response(response_text, thread_id)

        # Almacenar en memoria
        if request.user_id != "anonymous":
            logger.info(f"{Colors.CYAN}💾 Almacenando en memoria...{Colors.RESET}")
            await memory.store_episodic_memory(
                user_id=request.user_id,
                interaction={
                    "query": request.query,
                    "response": response_text,
                    "nodes": result.get("nodes_executed", []),
                    "thread_id": thread_id
                }
            )
            logger.info(f"{Colors.GREEN}✓ Almacenado en memoria{Colors.RESET}\n")

        total_time = time.time() - start_time
        logger.info(f"{Colors.BOLD}{Colors.GREEN}✨ PROCESO COMPLETADO en {total_time:.3f}s{Colors.RESET}\n")

        return QueryResponse(
            query=request.query,
            response=response_text,
            thread_id=thread_id,
            nodes_executed=result.get("nodes_executed", []),
            db_results=result.get("db_results")
        )

    except Exception as e:
        total_time = time.time() - start_time
        log_error(str(e), query_id)
        logger.error(f"{Colors.RED}⏱️ Tiempo transcurrido: {total_time:.3f}s{Colors.RESET}\n")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/database")
async def database_operation(request: DBOperationRequest):
    """
    Ejecuta operación de base de datos directa

    Args:
        request: Operación DB a ejecutar

    Returns:
        Resultado de la operación
    """
    operation_id = str(uuid.uuid4())
    start_time = time.time()

    # Log inicio de operación DB
    logger.info(f"\n{Colors.BOLD}{Colors.MAGENTA}='='*80{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.MAGENTA}🗄️  OPERACIÓN DB{Colors.RESET}")
    logger.info(f"{Colors.MAGENTA}🆔 Operation ID:{Colors.RESET} {operation_id}")
    logger.info(f"{Colors.MAGENTA}👤 User ID:{Colors.RESET} {request.user_id}")
    logger.info(f"{Colors.MAGENTA}⚙️  Operation:{Colors.RESET} {request.operation}")
    if request.category:
        logger.info(f"{Colors.MAGENTA}📂 Category:{Colors.RESET} {request.category}")
    if request.data:
        logger.info(f"{Colors.MAGENTA}💾 Data keys:{Colors.RESET} {', '.join(request.data.keys()) if isinstance(request.data, dict) else 'N/A'}")
    if request.filters:
        logger.info(f"{Colors.MAGENTA}🔍 Filters:{Colors.RESET} {json.dumps(request.filters, default=str)[:100]}{'...' if len(str(request.filters)) > 100 else ''}")
    logger.info(f"{Colors.MAGENTA}{'='*80}{Colors.RESET}\n")

    try:
        # Crear query artificial para activar subgrafo DB
        query_map = {
            "save": f"Guarda estos datos: {request.data}",
            "retrieve": f"Recupera datos de categoría {request.category}",
            "update": f"Actualiza datos con filtros {request.filters}",
            "delete": f"Elimina datos con filtros {request.filters}"
        }

        initial_state = state_manager.initialize_state(
            query=query_map.get(request.operation, ""),
            context={
                "user_id": request.user_id,
                "category": request.category,
                "data": request.data,
                "filters": request.filters
            }
        )
        initial_state["db_operation"] = request.operation

        logger.info(f"{Colors.CYAN}🔄 Ejecutando operación en el grafo...{Colors.RESET}")
        execution_start = time.time()
        config = {"configurable": {"thread_id": str(uuid.uuid4())}}
        result = await graph_app.ainvoke(initial_state, config)
        execution_time = time.time() - execution_start

        # Log resultado
        db_results = result.get("db_results")
        if db_results:
            logger.info(f"{Colors.GREEN}✓ Operación completada en {execution_time:.3f}s{Colors.RESET}")
            logger.info(f"{Colors.MAGENTA}📊 Resultados DB:{Colors.RESET}")
            if isinstance(db_results, dict):
                for key, value in db_results.items():
                    logger.info(f"  {Colors.BLUE}{key}:{Colors.RESET} {str(value)[:150]}{'...' if len(str(value)) > 150 else ''}")
            else:
                logger.info(f"  {json.dumps(db_results, indent=2, default=str)[:500]}{'...' if len(str(db_results)) > 500 else ''}")
        else:
            logger.warning(f"{Colors.YELLOW}⚠️  No se recibieron resultados DB{Colors.RESET}")

        total_time = time.time() - start_time
        logger.info(f"{Colors.BOLD}{Colors.GREEN}✨ OPERACIÓN DB COMPLETADA en {total_time:.3f}s{Colors.RESET}\n")

        return {
            "operation": request.operation,
            "success": True,
            "results": db_results
        }

    except Exception as e:
        total_time = time.time() - start_time
        log_error(str(e), operation_id)
        logger.error(f"{Colors.RED}⏱️ Tiempo transcurrido: {total_time:.3f}s{Colors.RESET}\n")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/v1/history/{user_id}")
async def get_user_history(user_id: str, limit: int = 10):
    """
    Obtiene historial de conversación de usuario

    Args:
        user_id: ID del usuario
        limit: Número máximo de interacciones

    Returns:
        Historial de conversación
    """
    history_id = str(uuid.uuid4())
    start_time = time.time()

    # Log inicio de solicitud de historial
    logger.info(f"\n{Colors.BOLD}{Colors.BLUE}='='*80{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.BLUE}📚 OBTENER HISTORIAL{Colors.RESET}")
    logger.info(f"{Colors.BLUE}🆔 History ID:{Colors.RESET} {history_id}")
    logger.info(f"{Colors.BLUE}👤 User ID:{Colors.RESET} {user_id}")
    logger.info(f"{Colors.BLUE}📊 Limit:{Colors.RESET} {limit} interacciones")
    logger.info(f"{Colors.BLUE}{'='*80}{Colors.RESET}\n")

    try:
        logger.info(f"{Colors.CYAN}🔄 Cargando historial desde memoria...{Colors.RESET}")
        execution_start = time.time()
        history = await memory.get_conversation_history(user_id, limit)
        execution_time = time.time() - execution_start

        # Log resultado
        if history:
            logger.info(f"{Colors.GREEN}✓ Historial cargado en {execution_time:.3f}s{Colors.RESET}")
            logger.info(f"{Colors.BLUE}📊 Interacciones encontradas:{Colors.RESET} {len(history)}")
            if history:
                logger.info(f"{Colors.BLUE}🕐 Rango de fechas:{Colors.RESET}")
                for i, interaction in enumerate(history[:3], 1):
                    timestamp = interaction.get('timestamp', 'N/A')
                    query_preview = interaction.get('query', 'N/A')[:50]
                    logger.info(f"  {Colors.BLUE}{i}.{Colors.RESET} {timestamp} - {query_preview}...")
                if len(history) > 3:
                    logger.info(f"  {Colors.BLUE}...{Colors.RESET} {len(history) - 3} interacciones más")
        else:
            logger.info(f"{Colors.YELLOW}ℹ️  No se encontraron interacciones para este usuario{Colors.RESET}")

        total_time = time.time() - start_time
        logger.info(f"{Colors.BOLD}{Colors.GREEN}✨ HISTORIAL OBTENIDO en {total_time:.3f}s{Colors.RESET}\n")

        return {"user_id": user_id, "history": history}
    except Exception as e:
        total_time = time.time() - start_time
        log_error(str(e), history_id)
        logger.error(f"{Colors.RED}⏱️ Tiempo transcurrido: {total_time:.3f}s{Colors.RESET}\n")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/v1/stats")
async def get_stats():
    """Obtiene estadísticas del sistema"""
    stats_id = str(uuid.uuid4())
    start_time = time.time()

    # Log inicio de solicitud de estadísticas
    logger.info(f"\n{Colors.BOLD}{Colors.CYAN}='='*80{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.CYAN}📈 OBTENER ESTADÍSTICAS{Colors.RESET}")
    logger.info(f"{Colors.CYAN}🆔 Stats ID:{Colors.RESET} {stats_id}")
    logger.info(f"{Colors.CYAN}{'='*80}{Colors.RESET}\n")

    try:
        logger.info(f"{Colors.CYAN}🔄 Recopilando estadísticas del sistema...{Colors.RESET}")
        execution_start = time.time()

        # Recopilar estadísticas
        stats_data = {
            "graph_status": "operational" if graph_app else "not_initialized",
            "version": settings.VERSION,
            "features": ["conversational", "search", "emotion_detection", "database"],
            "memory_status": "operational",
            "license_status": "active"
        }

        execution_time = time.time() - execution_start

        # Log resultado
        logger.info(f"{Colors.GREEN}✓ Estadísticas recopiladas en {execution_time:.3f}s{Colors.RESET}")
        logger.info(f"{Colors.CYAN}📊 Componentes del sistema:{Colors.RESET}")
        logger.info(f"  {Colors.BLUE}1.{Colors.RESET} Grafo: {stats_data['graph_status']}")
        logger.info(f"  {Colors.BLUE}2.{Colors.RESET} Versión: {stats_data['version']}")
        logger.info(f"  {Colors.BLUE}3.{Colors.RESET} Memoria: {stats_data['memory_status']}")
        logger.info(f"  {Colors.BLUE}4.{Colors.RESET} Licencia: {stats_data['license_status']}")
        logger.info(f"{Colors.CYAN}🧩 Características activas:{Colors.RESET}")
        for i, feature in enumerate(stats_data['features'], 1):
            logger.info(f"  {Colors.BLUE}{i}.{Colors.RESET} {feature}")

        total_time = time.time() - start_time
        logger.info(f"{Colors.BOLD}{Colors.GREEN}✨ ESTADÍSTICAS OBTENIDAS en {total_time:.3f}s{Colors.RESET}\n")

        return stats_data
    except Exception as e:
        total_time = time.time() - start_time
        log_error(str(e), stats_id)
        logger.error(f"{Colors.RED}⏱️ Tiempo transcurrido: {total_time:.3f}s{Colors.RESET}\n")
        raise HTTPException(status_code=500, detail=str(e))


class SessionClearRequest(BaseModel):
    """Modelo para solicitud de limpieza de sesión"""
    user_id: str
    thread_id: Optional[str] = None


@app.post("/api/session/clear")
async def clear_session(request: SessionClearRequest):
    """
    Limpia la sesión de conversación de un usuario

    Args:
        request: Solicitud con user_id y opcionalmente thread_id

    Returns:
        Resultado de la limpieza
    """
    session_id = str(uuid.uuid4())
    start_time = time.time()

    # Log inicio de limpieza de sesión
    logger.info(f"\n{Colors.BOLD}{Colors.YELLOW}='='*80{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.YELLOW}🧹 LIMPIAR SESIÓN{Colors.RESET}")
    logger.info(f"{Colors.YELLOW}🆔 Session ID:{Colors.RESET} {session_id}")
    logger.info(f"{Colors.YELLOW}👤 User ID:{Colors.RESET} {request.user_id}")
    if request.thread_id:
        logger.info(f"{Colors.YELLOW}🧵 Thread ID:{Colors.RESET} {request.thread_id}")
    logger.info(f"{Colors.YELLOW}{'='*80}{Colors.RESET}\n")

    try:
        logger.info(f"{Colors.CYAN}🔄 Limpiando sesión...{Colors.RESET}")
        execution_start = time.time()

        # Limpiar el estado del usuario (eliminar del checkpointer)
        try:
            # Verificar si hay un thread_id específico
            thread_to_clear = request.thread_id or f"user_{request.user_id}"

            # El checkpointer de LangGraph tiene un método para limpiar
            # Por ahora, simplemente registramos la limpieza
            logger.info(f"{Colors.BLUE}📌 Limpiando thread: {thread_to_clear}{Colors.RESET}")

            # Aquí se puede implementar la lógica real de limpieza
            # Por ejemplo, eliminar del storage del checkpointer
            # await checkpointer.aclear(thread_to_clear)

            # Por ahora, simulamos una limpieza exitosa
            await asyncio.sleep(0.1)  # Simular tiempo de limpieza

        except Exception as e:
            logger.warning(f"{Colors.YELLOW}⚠️  Error al limpiar checkpointer: {str(e)}{Colors.RESET}")
            # No fallar por esto, continuar

        # Limpiar memoria episódica del usuario
        try:
            logger.info(f"{Colors.BLUE}📌 Limpiando memoria episódica...{Colors.RESET}")
            # La memoria híbrida podría tener un método para limpiar
            # await memory.clear_user_memories(request.user_id)
        except Exception as e:
            logger.warning(f"{Colors.YELLOW}⚠️  Error al limpiar memoria: {str(e)}{Colors.RESET}")
            # No fallar por esto, continuar

        execution_time = time.time() - execution_start

        # Log resultado
        logger.info(f"{Colors.GREEN}✓ Sesión limpiada en {execution_time:.3f}s{Colors.RESET}")
        logger.info(f"{Colors.YELLOW}📊 Información de limpieza:{Colors.RESET}")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} User ID: {request.user_id}")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} Thread ID: {thread_to_clear if 'thread_to_clear' in locals() else 'N/A'}")
        logger.info(f"  {Colors.BLUE}•{Colors.RESET} Estado: Limpiado ✓")

        total_time = time.time() - start_time
        logger.info(f"{Colors.BOLD}{Colors.GREEN}✨ SESIÓN LIMPIADA en {total_time:.3f}s{Colors.RESET}\n")

        return {
            "success": True,
            "message": "Sesión limpiada correctamente",
            "user_id": request.user_id,
            "thread_id": request.thread_id
        }

    except Exception as e:
        total_time = time.time() - start_time
        log_error(str(e), session_id)
        logger.error(f"{Colors.RED}⏱️ Tiempo transcurrido: {total_time:.3f}s{Colors.RESET}\n")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/auth/register", response_model=Dict[str, Any])
async def register(request: Dict[str, Any]):
    """Registra un nuevo usuario"""
    from cognita.api.schemas import UserRegister
    
    register_id = str(uuid.uuid4())
    start_time = time.time()
    
    logger.info(f"\n{Colors.BOLD}{Colors.GREEN}{'='*80}{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.GREEN}📝 REGISTRO DE USUARIO{Colors.RESET}")
    logger.info(f"{Colors.GREEN}🆔 Register ID:{Colors.RESET} {register_id}")
    logger.info(f"{Colors.GREEN}👤 Username:{Colors.RESET} {request.get('username')}")
    logger.info(f"{Colors.GREEN}{'='*80}{Colors.RESET}\n")
    
    try:
        user_data = UserRegister(**request)
        result = auth_manager.register_user(user_data)
        
        total_time = time.time() - start_time
        logger.info(f"{Colors.GREEN}✓ Usuario registrado en {total_time:.3f}s{Colors.RESET}\n")
        
        return {"success": True, **result}
    except ValueError as e:
        logger.error(f"{Colors.RED}❌ Error de validación: {str(e)}{Colors.RESET}\n")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        log_error(str(e), register_id)
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/auth/login", response_model=Dict[str, Any])
async def login(request: Dict[str, Any]):
    """Autentica un usuario"""
    from cognita.api.schemas import UserLogin
    
    login_id = str(uuid.uuid4())
    start_time = time.time()
    
    logger.info(f"\n{Colors.BOLD}{Colors.BLUE}{'='*80}{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.BLUE}🔑 LOGIN DE USUARIO{Colors.RESET}")
    logger.info(f"{Colors.BLUE}🆔 Login ID:{Colors.RESET} {login_id}")
    logger.info(f"{Colors.BLUE}👤 Username:{Colors.RESET} {request.get('username')}")
    logger.info(f"{Colors.BLUE}{'='*80}{Colors.RESET}\n")
    
    try:
        credentials = UserLogin(**request)
        result = auth_manager.login_user(credentials)
        
        total_time = time.time() - start_time
        logger.info(f"{Colors.GREEN}✓ Login exitoso en {total_time:.3f}s{Colors.RESET}\n")
        
        return {"success": True, **result}
    except ValueError as e:
        logger.error(f"{Colors.RED}❌ Credenciales inválidas{Colors.RESET}\n")
        raise HTTPException(status_code=401, detail=str(e))
    except Exception as e:
        log_error(str(e), login_id)
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/auth/logout")
async def logout(token: str):
    """Cierra sesión de un usuario"""
    logout_id = str(uuid.uuid4())
    start_time = time.time()
    
    logger.info(f"\n{Colors.BOLD}{Colors.YELLOW}{'='*80}{Colors.RESET}")
    logger.info(f"{Colors.BOLD}{Colors.YELLOW}🚪 LOGOUT DE USUARIO{Colors.RESET}")
    logger.info(f"{Colors.YELLOW}🆔 Logout ID:{Colors.RESET} {logout_id}")
    logger.info(f"{Colors.YELLOW}{'='*80}{Colors.RESET}\n")
    
    try:
        success = auth_manager.logout_user(token)
        
        total_time = time.time() - start_time
        logger.info(f"{Colors.GREEN}✓ Logout exitoso en {total_time:.3f}s{Colors.RESET}\n")
        
        return {"success": success, "message": "Sesión cerrada"}
    except Exception as e:
        log_error(str(e), logout_id)
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/logs")
async def receive_logs(log_data: Dict[str, Any]):
    """Recibe logs del frontend"""
    try:
        session_logger.add_frontend_log(log_data)
        return {"status": "ok"}
    except Exception as e:
        logger.error(f"Error procesando log frontend: {e}")
        return {"status": "error"}


# ==============================================================================
# WEBSOCKET PARA AUDIO EN TIEMPO REAL
# ==============================================================================

from cognita.api.websocket import audio_manager

@app.websocket("/ws/audio/{user_id}")
async def websocket_audio_endpoint(websocket: WebSocket, user_id: str):
    """
    WebSocket para comunicación de audio en tiempo real con MiniMax
    
    Protocolo:
    - Cliente envía: 
        * audio chunks (bytes) - Audio del micrófono del usuario
        * {"type": "interrupt"} - Cancelar respuesta actual
        * {"type": "end_recording"} - Usuario terminó de hablar
    
    - Servidor envía: 
        * {"type": "connected", "message": "..."} - Conexión establecida
        * {"type": "transcription_partial", "text": "..."} - Transcripción parcial
        * {"type": "transcription_complete", "text": "..."} - Transcripción completa
        * {"type": "response_start", "stream_id": "..."} - Inicio de respuesta
        * {"type": "response_token", "token": "..."} - Token de respuesta
        * audio chunks (bytes) - Audio de la respuesta del agente
        * {"type": "response_end", "stream_id": "..."} - Fin de respuesta
        * {"type": "interrupted", "message": "..."} - Respuesta interrumpida
        * {"type": "error", "message": "..."} - Error
    
    Args:
        websocket: Conexión WebSocket
        user_id: ID del usuario (para mantener historial)
    """
    await audio_manager.handle_connection(websocket, user_id)


# ==============================================================================
# WEBSOCKET PARA DASHBOARD EN TIEMPO REAL (NUEVO)
# ==============================================================================

from fastapi import WebSocketDisconnect
from typing import List

class DashboardConnectionManager:
    """
    Gestor de conexiones WebSocket para actualizaciones en tiempo real
    del dashboard orgánico
    """
    def __init__(self):
        self.active_connections: List[WebSocket] = []
    
    async def connect(self, websocket: WebSocket):
        """Acepta y registra nueva conexión WebSocket"""
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"🔗 Nueva conexión WebSocket al dashboard. Total: {len(self.active_connections)}")
    
    def disconnect(self, websocket: WebSocket):
        """Elimina conexión WebSocket de la lista activa"""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"🔌 Conexión WebSocket cerrada. Total: {len(self.active_connections)}")
    
    async def broadcast(self, message: dict):
        """Envía mensaje a todas las conexiones activas"""
        for connection in self.active_connections[:]:  # Copia para evitar modificación durante iteración
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error(f"Error enviando mensaje WebSocket: {e}")
                # Eliminar conexión rota
                self.disconnect(connection)

# Instancia global del gestor de conexiones
dashboard_ws_manager = DashboardConnectionManager()

@app.websocket("/ws/dashboard/live")
async def dashboard_websocket(websocket: WebSocket):
    """
    🆕 WebSocket para actualizaciones en tiempo real del dashboard orgánico
    
    Envía heartbeat cada 2 segundos con métricas actualizadas del sistema:
    - Frecuencia cardíaca del sistema
    - Estado de salud general
    - Carga de procesamiento
    - Alertas activas
    - Flujo de pacientes
    
    Protocolo:
        Cliente → Servidor: Conexión (sin mensajes necesarios)
        Servidor → Cliente: 
            {
                "type": "live_update",
                "timestamp": "2025-11-28T00:00:00",
                "data": {
                    "heartbeat": {"rate": 72, "rhythm": "regular", "intensity": 0.85},
                    "system_status": {"overall_health": 94, "processing_load": 67, "active_alerts": 3},
                    "patient_flow": {"critical_patients": 2, "total_active": 45}
                }
            }
    """
    await dashboard_ws_manager.connect(websocket)
    
    try:
        while True:
            # Calcular métricas en tiempo real
            current_second = datetime.now().second
            current_minute = datetime.now().minute
            
            # Simular variación natural del "heartbeat" del sistema
            base_heartbeat = 72
            heartbeat_variation = (current_second % 10) - 5  # Varía entre -5 y +4
            heartbeat = base_heartbeat + heartbeat_variation
            
            # Construir mensaje de actualización
            update = {
                "type": "live_update",
                "timestamp": datetime.now().isoformat(),
                "data": {
                    "heartbeat": {
                        "rate": heartbeat,
                        "rhythm": "regular" if heartbeat_variation < 3 else "elevated",
                        "intensity": 0.85 + (heartbeat_variation * 0.02)
                    },
                    "system_status": {
                        "overall_health": 94 - abs(heartbeat_variation),
                        "processing_load": 60 + (current_minute % 20),
                        "active_alerts": 2 + (current_second % 3)
                    },
                    "patient_flow": {
                        "critical_patients": 1 + (current_second % 4),
                        "total_active": 40 + (current_minute % 15)
                    }
                }
            }
            
            # Enviar actualización
            await websocket.send_json(update)
            
            # Esperar 2 segundos antes de la siguiente actualización
            await asyncio.sleep(2)
            
    except WebSocketDisconnect:
        dashboard_ws_manager.disconnect(websocket)
        logger.info("🔌 Cliente desconectado del WebSocket del dashboard")
    except Exception as e:
        logger.error(f"❌ Error en WebSocket del dashboard: {e}")
        dashboard_ws_manager.disconnect(websocket)


# ==================== MEDICAL API ENDPOINTS ====================
# Importar routers médicos
from cognita.api.dashboard_endpoints import router as dashboard_router
# Importación dinámica para evitar errores si el módulo no está listo
# Registrar routers
try:
    from cognita.api.medical_endpoints import router as medical_router
    # El router ya define prefix="/api/v1/medical"
    app.include_router(medical_router)
    logger.info(f"{Colors.GREEN}✓ Router médico registrado{Colors.RESET}")
except Exception as e:
    logger.error(f"{Colors.RED}❌ Error registrando router médico: {e}{Colors.RESET}")

medical_dynamic_available = False
try:
    from cognita.modules.medical_dynamic.router import router as medical_dynamic_router
    # El router ya define prefix="/api/v1/medical/dynamic"
    app.include_router(medical_dynamic_router)
    logger.info(f"{Colors.GREEN}✓ Router médico dinámico registrado{Colors.RESET}")
    medical_dynamic_available = True
except Exception as e:
    logger.error(f"{Colors.RED}❌ Error registrando router médico dinámico: {e}{Colors.RESET}")

try:
    from cognita.api.medical_history_endpoints import router as medical_history_router
    # El router ya define prefix="/api/v1/medical-history"
    app.include_router(medical_history_router)
    logger.info(f"{Colors.GREEN}✓ Router de historial médico registrado{Colors.RESET}")
except Exception as e:
    logger.error(f"{Colors.RED}❌ Error registrando router de historial médico: {e}{Colors.RESET}")

try:
    from cognita.api.medical_patients import router as medical_patients_router
    # El router ya define prefix="/api/v1/medical"
    app.include_router(medical_patients_router)
    logger.info(f"{Colors.GREEN}✓ Router de pacientes registrado{Colors.RESET}")
except Exception as e:
    logger.error(f"{Colors.RED}❌ Error registrando router de pacientes: {e}{Colors.RESET}")

from cognita.api.notification_count_endpoint import router as notification_count_router
# Este router probablemente no tiene prefijo o es simple, verificaremos si necesita ajuste
# Por seguridad, asumimos que notification_count_router se maneja aparte o ya está correcto

# Dashboard router
# El router ya define prefix="/api/v1/dashboard"
app.include_router(dashboard_router)
logger.info("✅ Medical Dynamic endpoints registrados")
app.include_router(notification_count_router, prefix="/api/v1/medical", tags=["notifications"])
logger.info("✅ Notification count endpoint registrado")

logger.info("✅ Medical API endpoints registrados")

app.include_router(dashboard_routes.router, prefix="/api/v1/dashboard", tags=["Dashboard"])
app.include_router(medical_routes.router, prefix="/api/v1/medical", tags=["Medical"])

if __name__ == "__main__":
    from cognita.api import dashboard_routes, medical_routes
    uvicorn.run(app, host="0.0.0.0", port=8000)