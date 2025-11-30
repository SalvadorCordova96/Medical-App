"""
Dashboard API Routes - Endpoints del Dashboard Revolucionario
Maneja las rutas HTTP para el sistema cardiovascular orgánico
"""

import asyncio
import logging
from datetime import datetime
from typing import Dict, Any
import os

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse

# Importar el nodo de inteligencia del dashboard
from cognita.nodes.dashboard_intelligence_node import (
    DashboardIntelligenceNode,
    get_organic_metrics_endpoint,
    get_analytical_brain_endpoint, 
    get_patient_nodes_endpoint,
    get_nervous_system_endpoint,
    get_energy_flow_endpoint,
    get_predictive_insights_endpoint,
    get_narrative_endpoint
)

logger = logging.getLogger(__name__)

# Crear router para las rutas del dashboard
dashboard_router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

# Instancia del nodo (se puede usar singleton o dependency injection)
dashboard_node = None

def get_dashboard_node():
    """Dependency para obtener la instancia del nodo"""
    global dashboard_node
    if dashboard_node is None:
        database_url = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/cognita_medical")
        dashboard_node = DashboardIntelligenceNode(database_url)
    return dashboard_node

# ============================================================================
# ENDPOINTS DEL SISTEMA CARDIOVASCULAR ORGÁNICO
# ============================================================================

@dashboard_router.get("/organic-metrics")
async def organic_metrics():
    """
    GET /api/dashboard/organic-metrics
    
    Retorna datos del sistema cardiovascular (corazón, pulmones, circulación)
    - heartRate: BPM del "corazón" del dashboard
    - breathingRate: Respiraciones por minuto
    - bloodFlowRate: Flujo de datos (%)
    - oxygenSaturation: Saturación de oxígeno del sistema (%)
    - circulationHealth: Salud general del sistema (%)
    - arterialPressure: Presión arterial del sistema
    - lungCapacity: Capacidad pulmonar y flujo de pacientes
    - energyDistribution: Distribución de energía por órganos
    - organicPulsation: Pulsación orgánica del sistema
    """
    try:
        node = get_dashboard_node()
        metrics = await node.get_organic_metrics()
        
        logger.info(f"✅ Organic metrics fetched successfully at {datetime.now()}")
        return JSONResponse(content=metrics)
        
    except Exception as e:
        logger.error(f"❌ Error fetching organic metrics: {e}")
        raise HTTPException(status_code=500, detail=f"Error interno del sistema: {str(e)}")

@dashboard_router.get("/analytical-brain")
async def analytical_brain():
    """
    GET /api/dashboard/analytical-brain
    
    Retorna datos del cerebro analítico y procesamiento de IA
    - activeProcesses: Procesos activos del sistema
    - processingPrecision: Precisión del procesamiento (%)
    - aiLoad: Carga de IA actual, pico y promedio
    - cognitiveFunctions: Funciones cognitivas (reconocimiento, predicción, etc.)
    - neuralNetworkActivity: Actividad de la red neuronal
    - thinkingState: Estado del pensamiento (idle, active, intensive, overloaded)
    - reasoningDepth: Nivel de profundidad analítica (1-10)
    """
    try:
        node = get_dashboard_node()
        brain_data = await node.get_analytical_brain()
        
        logger.info(f"✅ Analytical brain data fetched successfully at {datetime.now()}")
        return JSONResponse(content=brain_data)
        
    except Exception as e:
        logger.error(f"❌ Error fetching analytical brain data: {e}")
        raise HTTPException(status_code=500, detail=f"Error interno del sistema: {str(e)}")

@dashboard_router.get("/patient-nodes")
async def patient_nodes(
    limit: int = Query(50, ge=1, le=200, description="Límite de pacientes a retornar"),
    urgency_filter: str = Query(None, regex="^(critical|high|medium|low|stable)$", description="Filtrar por nivel de urgencia")
):
    """
    GET /api/dashboard/patient-nodes
    
    Retorna estado individual de cada paciente como nodo pulsante
    - totalPatients: Total de pacientes en el sistema
    - activeNodes: Nodos activos
    - criticalNodes: Pacientes críticos
    - warningNodes: Pacientes en advertencia
    - stableNodes: Pacientes estables
    - patients: Lista de nodos de pacientes con datos detallados
    - clustering: Información de agrupación de pacientes
    """
    try:
        node = get_dashboard_node()
        patients_data = await node.get_patient_nodes()
        
        # Aplicar filtros si se solicitan
        if urgency_filter and urgency_filter != "all":
            patients_data["patients"] = [
                p for p in patients_data["patients"] 
                if p["urgencyLevel"] == urgency_filter
            ]
        
        # Aplicar límite
        if limit < len(patients_data["patients"]):
            patients_data["patients"] = patients_data["patients"][:limit]
            patients_data["activeNodes"] = len(patients_data["patients"])
        
        logger.info(f"✅ Patient nodes fetched successfully ({len(patients_data['patients'])} patients) at {datetime.now()}")
        return JSONResponse(content=patients_data)
        
    except Exception as e:
        logger.error(f"❌ Error fetching patient nodes: {e}")
        raise HTTPException(status_code=500, detail=f"Error interno del sistema: {str(e)}")

@dashboard_router.get("/nervous-system")
async def nervous_system(
    include_alerts: bool = Query(True, description="Incluir detalles de alertas"),
    alert_severity: str = Query(None, regex="^(critical|high|medium|low)$", description="Filtrar alertas por severidad")
):
    """
    GET /api/dashboard/nervous-system
    
    Retorna datos del sistema nervioso y alertas en tiempo real
    - activeAlerts: Número de alertas activas
    - alertDistribution: Distribución de alertas por severidad
    - nervousActivity: Actividad del sistema nervioso
    - alerts: Lista detallada de alertas (si include_alerts=True)
    - neuralNetworkHealth: Salud de la red neuronal
    """
    try:
        node = get_dashboard_node()
        nervous_data = await node.get_nervous_system()
        
        # Filtrar alertas por severidad si se solicita
        if alert_severity and include_alerts:
            nervous_data["alerts"] = [
                alert for alert in nervous_data["alerts"]
                if alert["severity"] == alert_severity
            ]
            nervous_data["activeAlerts"] = len(nervous_data["alerts"])
        
        # No incluir alertas si no se solicitan
        if not include_alerts:
            nervous_data["alerts"] = []
            nervous_data["activeAlerts"] = 0
        
        logger.info(f"✅ Nervous system data fetched successfully ({nervous_data['activeAlerts']} alerts) at {datetime.now()}")
        return JSONResponse(content=nervous_data)
        
    except Exception as e:
        logger.error(f"❌ Error fetching nervous system data: {e}")
        raise HTTPException(status_code=500, detail=f"Error interno del sistema: {str(e)}")

@dashboard_router.get("/energy-flow")
async def energy_flow():
    """
    GET /api/dashboard/energy-flow
    
    Retorna datos del flujo de energía/partículas en el sistema orgánico
    - energyParticles: Partículas de energía activas
    - flowRate: Velocidad del flujo (%)
    - energyDistribution: Distribución de energía por categorías
    - particleBehavior: Comportamiento de las partículas
    - energySources: Fuentes de energía con intensidades
    - systemCharge: Estado de carga del sistema
    """
    try:
        node = get_dashboard_node()
        energy_data = await node.get_energy_flow()
        
        logger.info(f"✅ Energy flow data fetched successfully at {datetime.now()}")
        return JSONResponse(content=energy_data)
        
    except Exception as e:
        logger.error(f"❌ Error fetching energy flow data: {e}")
        raise HTTPException(status_code=500, detail=f"Error interno del sistema: {str(e)}")

@dashboard_router.get("/predictive-insights")
async def predictive_insights():
    """
    GET /api/dashboard/predictive-insights
    
    Retorna predicciones y análisis predictivo del sistema
    - predictions: Predicciones sobre saturación, flujo de pacientes, recursos
    - anomalies: Anomalías detectadas en el sistema
    - healthIndicators: Indicadores de salud del sistema
    """
    try:
        node = get_dashboard_node()
        insights_data = await node.get_predictive_insights()
        
        logger.info(f"✅ Predictive insights fetched successfully at {datetime.now()}")
        return JSONResponse(content=insights_data)
        
    except Exception as e:
        logger.error(f"❌ Error fetching predictive insights: {e}")
        raise HTTPException(status_code=500, detail=f"Error interno del sistema: {str(e)}")

@dashboard_router.get("/narrative")
async def narrative():
    """
    GET /api/dashboard/narrative
    
    Retorna la narrativa del día médico - historia orgánica del sistema
    - currentStory: Historia actual del sistema (título, resumen, capítulo, tema)
    - eventsTimeline: Timeline de eventos del día
    - characterProfiles: Perfiles de personajes (protagonista, cast de apoyo)
    - tomorrowPreview: Vista previa de lo que viene mañana
    """
    try:
        node = get_dashboard_node()
        narrative_data = await node.get_narrative()
        
        logger.info(f"✅ Narrative data fetched successfully at {datetime.now()}")
        return JSONResponse(content=narrative_data)
        
    except Exception as e:
        logger.error(f"❌ Error fetching narrative data: {e}")
        raise HTTPException(status_code=500, detail=f"Error interno del sistema: {str(e)}")

# ============================================================================
# ENDPOINTS DE CONSULTA CONSOLIDADA
# ============================================================================

@dashboard_router.get("/all")
async def get_all_dashboard_data():
    """
    GET /api/dashboard/all
    
    Retorna todos los datos del dashboard de una vez
    Útil para inicialización o actualización completa
    """
    try:
        node = get_dashboard_node()
        
        # Ejecutar todas las consultas en paralelo para mejor rendimiento
        results = await asyncio.gather(
            node.get_organic_metrics(),
            node.get_analytical_brain(),
            node.get_patient_nodes(),
            node.get_nervous_system(),
            node.get_energy_flow(),
            node.get_predictive_insights(),
            node.get_narrative(),
            return_exceptions=True
        )
        
        # Verificar que no hay errores
        for result in results:
            if isinstance(result, Exception):
                raise result
        
        return JSONResponse(content={
            "organicMetrics": results[0],
            "analyticalBrain": results[1],
            "patientNodes": results[2],
            "nervousSystem": results[3],
            "energyFlow": results[4],
            "predictiveInsights": results[5],
            "narrative": results[6],
            "timestamp": datetime.now().isoformat(),
            "status": "success"
        })
        
    except Exception as e:
        logger.error(f"❌ Error fetching all dashboard data: {e}")
        raise HTTPException(status_code=500, detail=f"Error interno del sistema: {str(e)}")

@dashboard_router.get("/health")
async def dashboard_health():
    """
    GET /api/dashboard/health
    
    Health check del dashboard orgánico
    Verifica que todos los sistemas estén funcionando
    """
    try:
        node = get_dashboard_node()
        
        # Test rápido de cada endpoint
        health_status = {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "checks": {}
        }
        
        # Verificar cada sistema
        systems = {
            "organic_metrics": node.get_organic_metrics(),
            "analytical_brain": node.get_analytical_brain(),
            "patient_nodes": node.get_patient_nodes(),
            "nervous_system": node.get_nervous_system(),
            "energy_flow": node.get_energy_flow(),
            "predictive_insights": node.get_predictive_insights(),
            "narrative": node.get_narrative()
        }
        
        # Ejecutar health checks en paralelo
        results = await asyncio.gather(*systems.values(), return_exceptions=True)
        
        for (system_name, _), result in zip(systems.items(), results):
            if isinstance(result, Exception):
                health_status["checks"][system_name] = {
                    "status": "error",
                    "error": str(result)
                }
                health_status["status"] = "unhealthy"
            else:
                health_status["checks"][system_name] = {
                    "status": "healthy",
                    "timestamp": datetime.now().isoformat()
                }
        
        # Determinar código de respuesta
        status_code = 200 if health_status["status"] == "healthy" else 503
        
        return JSONResponse(content=health_status, status_code=status_code)
        
    except Exception as e:
        logger.error(f"❌ Error in dashboard health check: {e}")
        raise HTTPException(status_code=503, detail=f"Dashboard health check failed: {str(e)}")

# ============================================================================
# ENDPOINTS DE INFORMACIÓN
# ============================================================================

@dashboard_router.get("/info")
async def dashboard_info():
    """
    GET /api/dashboard/info
    
    Información sobre el dashboard revolucionario
    """
    return JSONResponse(content={
        "name": "Dashboard Revolucionario Cardiovascular Médico",
        "version": "1.0.0",
        "description": "Sistema cardiovascular médico orgánico que 'respira' y evoluciona en tiempo real",
        "features": [
            "Sistema cardiovascular que pulsa",
            "Cerebro analítico con IA",
            "Nodos de pacientes interconectados",
            "Sistema nervioso de alertas",
            "Flujo de energía orgánica",
            "Predicciones inteligentes",
            "Narrativa del día médico"
        ],
        "endpoints": [
            "/api/dashboard/organic-metrics",
            "/api/dashboard/analytical-brain", 
            "/api/dashboard/patient-nodes",
            "/api/dashboard/nervous-system",
            "/api/dashboard/energy-flow",
            "/api/dashboard/predictive-insights",
            "/api/dashboard/narrative",
            "/api/dashboard/all",
            "/api/dashboard/health",
            "/api/dashboard/info"
        ],
        "documentation": "Ver ENDPOINTS_DASHBOARD_REVOLUCIONARIO.md para detalles completos",
        "last_updated": datetime.now().isoformat()
    })

# ============================================================================
# EXPORTAR ROUTER
# ============================================================================

__all__ = ["dashboard_router"]