"""
Cognita AI - Servidor Principal
Optimizado para LangGraph con gestión de base de datos
"""

import uvicorn
import logging
import sys
from pathlib import Path

# Configurar logging con soporte para UTF-8
class SafeStreamHandler(logging.StreamHandler):
    """Handler seguro que evita errores de codificación"""
    def __init__(self, stream=None):
        super().__init__(stream)
        # Asegurar que el stream soporte UTF-8
        if hasattr(stream, 'reconfigure'):
            try:
                stream.reconfigure(encoding='utf-8', errors='replace')
            except:
                pass

    def emit(self, record):
        try:
            super().emit(record)
        except Exception:
            # Si hay error de codificación, usar un mensaje seguro
            self.stream.write(f"[LOG ERROR] No se pudo escribir el log\n")

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        SafeStreamHandler(sys.stdout),
        logging.FileHandler('cognita_server.log', encoding='utf-8')
    ]
)
logger = logging.getLogger(__name__)

# Añadir directorio cognita al path
sys.path.insert(0, str(Path(__file__).parent))

try:
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware

    from cognita.nodes.node_conversacional import node_conversacional
    from cognita.memory import HybridMemory
    from cognita.api.routes import router, initialize_routes
    from cognita.graph.graph_builder import build_graph
    from cognita.modules.medical_dynamic import router as medical_dynamic_router
    from cognita.api.medical_endpoints import router as medical_router
    from cognita.api.medical_history_endpoints import router as medical_history_router
    from cognita.api.medical_professionals import router as medical_professionals_router

    logger.info("OK: Dependencias cargadas correctamente")
except ImportError as e:
    logger.error(f"ERROR: Error importando dependencias: {e}")
    sys.exit(1)

# Crear aplicación FastAPI
app = FastAPI(
    title="Cognita AI Assistant",
    version="2.1.0",
    description="Asistente inteligente con LangGraph y gestión de base de datos",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Incluir routers
app.include_router(router)
app.include_router(medical_dynamic_router)
app.include_router(medical_router)
app.include_router(medical_history_router)
app.include_router(medical_professionals_router)

# Instancias globales
app_graph = None
conversational_node = None
search_node = None
emotion_node = None
memory = None


@app.on_event("startup")
async def startup_event():
    """Inicializa el servidor y componentes"""
    global app_graph, conversational_node, search_node, emotion_node, memory

    try:
        logger.info("=" * 60)
        logger.info("INICIANDO COGNITA AI ASSISTANT v2.1")
        logger.info("Características: Chat + Búsqueda + Emociones + Base de Datos")
        logger.info("=" * 60)

        # Inicializar memoria
        logger.info("1/3 Inicializando memoria híbrida...")
        memory = HybridMemory()
        await memory.initialize()
        logger.info("    [OK] Memoria inicializada")

        # Construir grafo con checkpointer y subgrafo DB
        logger.info("Construyendo grafo LangGraph con checkpointer...")
        app_graph, conversational_node, search_node, emotion_node, db_manager = build_graph()
        #                                                            ↑ Nuevo retorno

        # Inicializar router
        initialize_routes(app_graph, conversational_node, search_node, emotion_node, memory)

        logger.info("=" * 60)
        logger.info("[OK] SERVIDOR LISTO")
        logger.info("  URL Principal: http://localhost:8000")
        logger.info("  Documentación: http://localhost:8000/docs")
        logger.info("  Health Check:  http://localhost:8000/health")
        logger.info("")
        logger.info("Endpoints disponibles:")
        logger.info("  POST /chat              - Chat conversacional")
        logger.info("  POST /api/database      - Operaciones DB directas")
        logger.info("  GET  /api/agents        - Lista de agentes")
        logger.info("  GET  /api/stats         - Estadísticas del sistema")
        logger.info("=" * 60)

    except Exception as e:
        logger.error(f"ERROR: Error durante la inicialización: {e}")
        logger.error(f"Tipo de error: {type(e).__name__}")
        import traceback
        logger.error(f"Traceback:\n{traceback.format_exc()}")
        raise


@app.on_event("shutdown")
async def shutdown_event():
    """Limpieza al cerrar"""
    global memory

    logger.info("=" * 60)
    logger.info("Cerrando servidor...")

    if memory:
        try:
            await memory.close()
            logger.info("✓ Memoria cerrada correctamente")
        except Exception as e:
            logger.warning(f"Advertencia al cerrar memoria: {e}")

    logger.info("✓ Servidor cerrado correctamente")
    logger.info("=" * 60)


@app.get("/")
async def root():
    """Endpoint raíz con información del sistema"""
    return {
        "name": "Cognita AI Assistant",
        "version": "2.1.0",
        "status": "operational",
        "features": [
            "conversational_chat",
            "web_search",
            "emotion_detection",
            "database_management"
        ],
        "endpoints": {
            "chat": "/chat",
            "database": "/api/database",
            "docs": "/docs",
            "health": "/health"
        }
    }


@app.get("/health")
async def health():
    """Health check detallado"""
    return {
        "status": "healthy",
        "version": "2.1.0",
        "components": {
            "graph": "operational" if app_graph else "not_initialized",
            "memory": "operational" if memory else "not_initialized",
            "conversational_node": "active" if conversational_node else "inactive",
            "search_node": "active" if search_node else "inactive",
            "emotion_node": "active" if emotion_node else "inactive",
            "database_subgraph": "active"
        }
    }


if __name__ == "__main__":
    print("""
    ╔══════════════════════════════════════════════════════════════╗
    ║                    COGNITA AI ASSISTANT                     ║
    ║              LangGraph + Database Manager v2.1              ║
    ╠══════════════════════════════════════════════════════════════╣
    ║ URL:  http://localhost:8000                                  ║
    ║ Docs: http://localhost:8000/docs                            ║
    ║                                                              ║
    ║ Características:                                             ║
    ║  ✓ Chat conversacional con memoria                          ║
    ║  ✓ Búsqueda web en tiempo real                              ║
    ║  ✓ Detección de emociones                                   ║
    ║  ✓ Gestión de base de datos personalizada                   ║
    ╚══════════════════════════════════════════════════════════════╝
    """)

    try:
        uvicorn.run(
            "main:app",  # Cambiado de "cognita.main:app" a "main:app"
            host="0.0.0.0",
            port=8000,
            reload=True,  # Activado para desarrollo
            log_level="info",
            access_log=True  # Activado para ver requests
        )
    except KeyboardInterrupt:
        logger.info("\n✓ Servidor detenido por el usuario")
    except Exception as e:
        logger.error(f"ERROR: Error ejecutando servidor: {e}")
        sys.exit(1)