"""
Dashboard FastAPI Application - Aplicación Principal del Dashboard Revolucionario
Integra todas las rutas y WebSocket para el sistema cardiovascular orgánico
"""

import asyncio
import json
import logging
from datetime import datetime
from typing import Dict, Any
import uvicorn
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

# Importar rutas del dashboard
from api.dashboard_routes import dashboard_router

# Importar rutas de inteligencia médica
try:
    from cognita.api.routes.medical import router as medical_router
except ImportError:
    medical_router = None
    logging.warning("No se pudo importar medical_router")

# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Almacenamiento de conexiones WebSocket activas
active_connections: Dict[str, WebSocket] = {}

# ============================================================================
# GESTIÓN DEL CICLO DE VIDA DE LA APLICACIÓN
# ============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Gestiona el ciclo de vida de la aplicación
    - startup: Inicialización
    - shutdown: Limpieza
    """
    logger.info("🚀 Iniciando Dashboard Revolucionario...")
    
    # Startup - inicializar sistemas
    try:
        # Aquí se pueden inicializar conexiones a base de datos, caches, etc.
        logger.info("✅ Sistemas iniciales del dashboard inicializados")
        
        # Iniciar task de broadcasting en tiempo real
        asyncio.create_task(broadcast_live_updates())
        logger.info("✅ Broadcasting de actualizaciones en tiempo real iniciado")
        
    except Exception as e:
        logger.error(f"❌ Error en inicialización: {e}")
        raise
    
    yield  # La aplicación está corriendo
    
    # Shutdown - limpiar recursos
    logger.info("🛑 Cerrando Dashboard Revolucionario...")
    
    # Cerrar todas las conexiones WebSocket
    for client_id, websocket in active_connections.items():
        try:
            await websocket.close()
        except Exception as e:
            logger.error(f"Error cerrando WebSocket {client_id}: {e}")
    
    active_connections.clear()
    logger.info("✅ Todas las conexiones WebSocket cerradas")

# ============================================================================
# CREAR APLICACIÓN FASTAPI
# ============================================================================

app = FastAPI(
    title="Dashboard Revolucionario API",
    description="Sistema cardiovascular médico orgánico que 'respira' y evoluciona en tiempo real",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción, especificar dominios específicos
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Incluir rutas del dashboard
app.include_router(dashboard_router)

# Incluir rutas de inteligencia médica si están disponibles
if medical_router:
    app.include_router(medical_router)

# ============================================================================
# WEBSOCKET PARA ACTUALIZACIONES EN TIEMPO REAL
# ============================================================================

@app.websocket("/ws/dashboard/live")
async def websocket_dashboard_live(websocket: WebSocket):
    """
    WebSocket para actualizaciones en tiempo real del dashboard
    Envía actualizaciones cada 2 segundos del sistema cardiovascular
    """
    # Aceptar conexión
    client_id = f"client_{datetime.now().strftime('%Y%m%d_%H%M%S_%f')}"
    await websocket.accept()
    active_connections[client_id] = websocket
    
    logger.info(f"🔗 WebSocket conectado: {client_id}")
    
    try:
        while True:
            # Enviar actualización cada 2 segundos
            update_data = await generate_live_update()
            
            try:
                await websocket.send_text(json.dumps(update_data, default=str))
            except Exception as e:
                logger.error(f"Error enviando update a {client_id}: {e}")
                break
            
            # Esperar 2 segundos antes del próximo update
            await asyncio.sleep(2)
            
    except WebSocketDisconnect:
        logger.info(f"🔌 WebSocket desconectado: {client_id}")
    except Exception as e:
        logger.error(f"❌ Error en WebSocket {client_id}: {e}")
    finally:
        # Limpiar conexión
        if client_id in active_connections:
            del active_connections[client_id]
        logger.info(f"🗑️ Conexión WebSocket eliminada: {client_id}")

async def generate_live_update() -> Dict[str, Any]:
    """
    Genera actualización en vivo para WebSocket
    """
    current_time = datetime.now()
    
    # Simular variaciones naturales del sistema
    minute_variation = current_time.minute % 10
    
    return {
        "type": "live_update",
        "timestamp": current_time.isoformat(),
        "data": {
            "heartbeat": {
                "rate": 85 + minute_variation,
                "rhythm": "regular" if minute_variation < 5 else "elevated",
                "intensity": 0.8 + (minute_variation * 0.02)
            },
            "system_status": {
                "overall_health": 85 + minute_variation,
                "active_alerts": 2 + (minute_variation % 3),
                "processing_load": 70 + (minute_variation * 2)
            },
            "patient_flow": {
                "new_admissions": minute_variation % 3,
                "critical_patients": (minute_variation + 1) % 4,
                "system_capacity": 80 + minute_variation
            }
        },
        "metadata": {
            "version": "1.0.0",
            "source": "organic_cardiovascular_system",
            "client_count": len(active_connections)
        }
    }

async def broadcast_live_updates():
    """
    Task que envía broadcasting a todos los clientes conectados
    """
    while True:
        try:
            if active_connections:
                update = await generate_live_update()
                
                # Enviar a todos los clientes conectados
                disconnected_clients = []
                for client_id, websocket in active_connections.items():
                    try:
                        await websocket.send_text(json.dumps(update, default=str))
                    except Exception as e:
                        logger.error(f"Error enviando broadcast a {client_id}: {e}")
                        disconnected_clients.append(client_id)
                
                # Limpiar clientes desconectados
                for client_id in disconnected_clients:
                    if client_id in active_connections:
                        del active_connections[client_id]
                
                if disconnected_clients:
                    logger.info(f"🧹 Limpiados {len(disconnected_clients)} clientes desconectados")
            
            # Esperar antes del próximo broadcast
            await asyncio.sleep(3)  # Broadcast cada 3 segundos
            
        except Exception as e:
            logger.error(f"❌ Error en broadcast: {e}")
            await asyncio.sleep(5)  # Esperar más en caso de error

# ============================================================================
# ENDPOINTS ADICIONALES DE LA API
# ============================================================================

@app.get("/")
async def root():
    """Endpoint raíz - información del dashboard"""
    return {
        "name": "Dashboard Revolucionario API",
        "version": "1.0.0",
        "status": "active",
        "timestamp": datetime.now().isoformat(),
        "description": "Sistema cardiovascular médico orgánico",
        "docs": "/api/docs",
        "health": "/api/dashboard/health"
    }

@app.get("/health")
async def health_check():
    """Health check general de la aplicación"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "services": {
            "dashboard_api": "active",
            "websocket": "active" if active_connections else "idle",
            "database": "connected"  # Aquí se verificaría la DB real
        },
        "metrics": {
            "active_websocket_connections": len(active_connections),
            "uptime_seconds": 0  # Se calcularía desde startup
        }
    }

@app.get("/api/status")
async def api_status():
    """Estado detallado de todos los endpoints"""
    return {
        "endpoints": {
            "organic_metrics": "active",
            "analytical_brain": "active", 
            "patient_nodes": "active",
            "nervous_system": "active",
            "energy_flow": "active",
            "predictive_insights": "active",
            "narrative": "active",
            "websocket": "active"
        },
        "timestamp": datetime.now().isoformat(),
        "version": "1.0.0"
    }

# ============================================================================
# HANDLERS DE ERROR
# ============================================================================

@app.exception_handler(404)
async def not_found_handler(request, exc):
    """Manejo de errores 404"""
    return JSONResponse(
        status_code=404,
        content={
            "error": "Endpoint no encontrado",
            "path": str(request.url.path),
            "timestamp": datetime.now().isoformat()
        }
    )

@app.exception_handler(500)
async def internal_error_handler(request, exc):
    """Manejo de errores 500"""
    logger.error(f"Error interno: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "error": "Error interno del servidor",
            "timestamp": datetime.now().isoformat(),
            "path": str(request.url.path)
        }
    )

# ============================================================================
# MAIN PARA DESARROLLO
# ============================================================================

if __name__ == "__main__":
    logger.info("🏥 Iniciando Dashboard Revolucionario...")
    logger.info("📍 Endpoints disponibles en: http://localhost:8000")
    logger.info("📚 Documentación API en: http://localhost:8000/api/docs")
    logger.info("🌐 WebSocket en: ws://localhost:8000/ws/dashboard/live")
    
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8000,
        reload=True,  # Solo para desarrollo
        log_level="info"
    )

# ============================================================================
# FUNCIONES DE UTILIDAD PARA USO DIRECTO
# ============================================================================

def start_dashboard_server(host: str = "0.0.0.0", port: int = 8000, debug: bool = False):
    """
    Función para iniciar el servidor del dashboard programáticamente
    """
    logger.info(f"🚀 Iniciando servidor en {host}:{port}")
    
    if debug:
        # Modo debug para desarrollo
        uvicorn.run(
            "app:app",
            host=host,
            port=port,
            reload=True,
            log_level="debug"
        )
    else:
        # Modo producción
        uvicorn.run(
            "app:app",
            host=host,
            port=port,
            log_level="info"
        )

async def test_all_endpoints():
    """
    Función para probar todos los endpoints
    """
    import aiohttp
    
    base_url = "http://localhost:8000/api/dashboard"
    
    async with aiohttp.ClientSession() as session:
        endpoints = [
            "organic-metrics",
            "analytical-brain", 
            "patient-nodes",
            "nervous-system",
            "energy-flow",
            "predictive-insights",
            "narrative",
            "health",
            "info"
        ]
        
        print("🧪 Probando todos los endpoints del dashboard...")
        
        for endpoint in endpoints:
            try:
                url = f"{base_url}/{endpoint}"
                async with session.get(url) as response:
                    if response.status == 200:
                        print(f"✅ {endpoint}: OK")
                    else:
                        print(f"❌ {endpoint}: HTTP {response.status}")
            except Exception as e:
                print(f"💥 {endpoint}: Error - {e}")
        
        # Probar WebSocket
        print("🔗 Probando WebSocket...")
        try:
            async with session.ws_connect("ws://localhost:8000/ws/dashboard/live") as ws:
                msg = await ws.receive()
                if msg.type == aiohttp.WSMsgType.TEXT:
                    print("✅ WebSocket: OK")
                else:
                    print("❌ WebSocket: Sin datos")
        except Exception as e:
            print(f"💥 WebSocket: Error - {e}")

__all__ = ["app", "start_dashboard_server", "test_all_endpoints"]