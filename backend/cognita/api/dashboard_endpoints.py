"""
Dashboard Endpoints - Exposición de la Inteligencia del Dashboard
Conecta el frontend con el DashboardIntelligenceNode
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, Any
import logging
from datetime import datetime, timedelta
from cognita.nodes.dashboard_intelligence_node import DashboardIntelligenceNode

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard Intelligence"])

# Instancia global del nodo (singleton)
dashboard_node = DashboardIntelligenceNode()

# ============================================================================
# SISTEMA DE CACHÉ SIMPLE
# ============================================================================
class DashboardCache:
    """
    Caché simple con TTL para evitar recálculos innecesarios
    de métricas del dashboard orgánico
    """
    def __init__(self, ttl_seconds: int = 2):
        self.cache: Dict[str, tuple[Any, datetime]] = {}
        self.ttl = timedelta(seconds=ttl_seconds)
    
    def get(self, key: str) -> Any:
        """Obtiene valor del caché si no ha expirado"""
        if key in self.cache:
            data, timestamp = self.cache[key]
            if datetime.now() - timestamp < self.ttl:
                return data
        return None
    
    def set(self, key: str, data: Any) -> None:
        """Almacena valor en caché con timestamp actual"""
        self.cache[key] = (data, datetime.now())
    
    def clear(self) -> None:
        """Limpia todo el caché"""
        self.cache.clear()

# Instancia global del caché (TTL de 2 segundos)
dashboard_cache = DashboardCache(ttl_seconds=2)

# ============================================================================
# ENDPOINTS INDIVIDUALES
# ============================================================================

@router.get("/organic-metrics")
async def get_organic_metrics() -> Dict[str, Any]:
    """
    Obtiene métricas del sistema cardiovascular orgánico
    (Corazón, Pulmones, Circulación)
    """
    try:
        # Intentar obtener del caché
        cached = dashboard_cache.get("organic_metrics")
        if cached:
            return cached
        
        # Si no hay caché, calcular
        data = await dashboard_node.get_organic_metrics()
        dashboard_cache.set("organic_metrics", data)
        return data
    except Exception as e:
        logger.error(f"Error en endpoint organic-metrics: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/analytical-brain")
async def get_analytical_brain() -> Dict[str, Any]:
    """
    Obtiene métricas del cerebro analítico
    (Procesos, IA, Red Neuronal)
    """
    try:
        cached = dashboard_cache.get("analytical_brain")
        if cached:
            return cached
        
        data = await dashboard_node.get_analytical_brain()
        dashboard_cache.set("analytical_brain", data)
        return data
    except Exception as e:
        logger.error(f"Error en endpoint analytical-brain: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/patient-nodes")
async def get_patient_nodes() -> Dict[str, Any]:
    """
    Obtiene estado de pacientes como nodos pulsantes
    """
    try:
        cached = dashboard_cache.get("patient_nodes")
        if cached:
            return cached
        
        data = await dashboard_node.get_patient_nodes()
        dashboard_cache.set("patient_nodes", data)
        return data
    except Exception as e:
        logger.error(f"Error en endpoint patient-nodes: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/nervous-system")
async def get_nervous_system() -> Dict[str, Any]:
    """
    Obtiene alertas y estado del sistema nervioso
    """
    try:
        cached = dashboard_cache.get("nervous_system")
        if cached:
            return cached
        
        data = await dashboard_node.get_nervous_system()
        dashboard_cache.set("nervous_system", data)
        return data
    except Exception as e:
        logger.error(f"Error en endpoint nervous-system: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/energy-flow")
async def get_energy_flow() -> Dict[str, Any]:
    """
    Obtiene flujo de energía y partículas
    """
    try:
        cached = dashboard_cache.get("energy_flow")
        if cached:
            return cached
        
        data = await dashboard_node.get_energy_flow()
        dashboard_cache.set("energy_flow", data)
        return data
    except Exception as e:
        logger.error(f"Error en endpoint energy-flow: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/predictive-insights")
async def get_predictive_insights() -> Dict[str, Any]:
    """
    Obtiene predicciones y anomalías
    """
    try:
        cached = dashboard_cache.get("predictive_insights")
        if cached:
            return cached
        
        data = await dashboard_node.get_predictive_insights()
        dashboard_cache.set("predictive_insights", data)
        return data
    except Exception as e:
        logger.error(f"Error en endpoint predictive-insights: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/narrative")
async def get_narrative() -> Dict[str, Any]:
    """
    Obtiene la narrativa orgánica del sistema
    """
    try:
        cached = dashboard_cache.get("narrative")
        if cached:
            return cached
        
        data = await dashboard_node.get_narrative()
        dashboard_cache.set("narrative", data)
        return data
    except Exception as e:
        logger.error(f"Error en endpoint narrative: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============================================================================
# ENDPOINT AGREGADOR (NUEVO)
# ============================================================================

@router.get("/all")
async def get_all_dashboard_data() -> Dict[str, Any]:
    """
    🆕 Endpoint agregador que retorna TODOS los datos del dashboard
    en una sola llamada para optimizar carga inicial.
    
    Retorna:
        Dict con todas las métricas del dashboard orgánico:
        - organicMetrics: Métricas cardiovasculares
        - analyticalBrain: Procesamiento de IA
        - patientNodes: Estado de pacientes
        - nervousSystem: Alertas y sistema nervioso
        - energyFlow: Flujo de energía
        - predictiveInsights: Predicciones
        - narrative: Narrativa del sistema
    """
    try:
        # Intentar obtener del caché primero
        cached = dashboard_cache.get("all_dashboard_data")
        if cached:
            logger.info("✅ Retornando datos del dashboard desde caché")
            return cached
        
        logger.info("🔄 Calculando todos los datos del dashboard...")
        
        # Obtener todos los datos (usa caché individual de cada endpoint)
        data = {
            "organicMetrics": await get_organic_metrics(),
            "analyticalBrain": await get_analytical_brain(),
            "patientNodes": await get_patient_nodes(),
            "nervousSystem": await get_nervous_system(),
            "energyFlow": await get_energy_flow(),
            "predictiveInsights": await get_predictive_insights(),
            "narrative": await get_narrative(),
            "timestamp": datetime.now().isoformat(),
            "cached": False
        }
        
        # Cachear el resultado agregado
        dashboard_cache.set("all_dashboard_data", data)
        
        logger.info("✅ Datos del dashboard calculados y cacheados")
        return data
        
    except Exception as e:
        logger.error(f"❌ Error en endpoint /all: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/organic-status")
async def get_organic_status() -> Dict[str, Any]:
    """
    🆕 Endpoint ligero para el Header Orgánico
    Retorna solo los signos vitales esenciales para la animación del header.
    """
    try:
        # Usamos caché corto (5s) para no saturar
        cached = dashboard_cache.get("organic_status")
        if cached:
            return cached
            
        organic = await get_organic_metrics()
        brain = await get_analytical_brain()
        
        status = {
            "heart": {
                "bpm": organic.get("heartRate", 70),
                "status": organic.get("heartStatus", "normal")
            },
            "lungs": {
                "rate": organic.get("breathingRate", 16),
                "status": organic.get("breathingStatus", "normal")
            },
            "brain": {
                "state": brain.get("thinkingState", "idle"),
                "brightness": brain.get("brightness", 0.2)
            },
            "nervous": organic.get("nervousSystem", {"status": "homeostasis"})
        }
        
        dashboard_cache.set("organic_status", status)
        return status
        
    except Exception as e:
        logger.error(f"Error en organic-status: {e}")
        # Fallback seguro
        return {
            "heart": {"bpm": 70, "status": "normal"},
            "lungs": {"rate": 16, "status": "normal"},
            "brain": {"state": "idle", "brightness": 0.2},
            "nervous": {"status": "homeostasis"}
        }

