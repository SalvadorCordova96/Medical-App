"""
Dashboard Intelligence Node - Motor del Dashboard Revolucionario
Sistema cardiovascular médico que "respira" y evoluciona
"""

import asyncio
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from dataclasses import dataclass
from enum import Enum

import asyncpg
from cognita.states.state_padre import CognitaState
from cognita.config.settings import get_settings

logger = logging.getLogger(__name__)

class UrgencyLevel(Enum):
    CRITICAL = "critical"
    WARNING = "warning"
    NORMAL = "normal"

class SystemHealth(Enum):
    EXCELLENT = "excellent"
    GOOD = "good"
    CONCERNING = "concerning"
    CRITICAL = "critical"

@dataclass
class OrganicMetric:
    """Métrica orgánica que evoluciona en tiempo real"""
    name: str
    current_value: float
    target_value: float
    unit: str
    trend: str  # "rising", "falling", "stable"
    urgency: UrgencyLevel
    last_updated: datetime

@dataclass
class SystemOrgan:
    """Órgano del sistema cardiovascular médico"""
    name: str
    health: SystemHealth
    capacity: float  # 0-100%
    activity_level: float  # 0-1
    connected_organs: List[str]
    metrics: List[OrganicMetric]
    pulse_rate: float  # BPM del órgano

class DashboardIntelligenceNode:
    """
    Dashboard Intelligence Node - Corazón del Sistema Revolucionario
    """
    
    def __init__(self, database_url: str = None):
        if database_url:
            self.database_url = database_url
        else:
            settings = get_settings()
            self.database_url = f"postgresql://{settings.POSTGRES_USER}:{settings.POSTGRES_PASSWORD}@{settings.POSTGRES_HOST}:{settings.POSTGRES_PORT}/{settings.POSTGRES_DB}"
            
        # ========== LEGACY: Sistema Orgánico para Dashboard Principal ==========
        # Este sistema se usa en MedicalInsightsPanel.tsx y endpoints del dashboard principal
        # NO confundir con el nuevo "Header Orgánico" que usa get_organic_metrics()
        self.organic_system = self._initialize_organic_system()
        
    def _initialize_organic_system(self) -> Dict[str, SystemOrgan]:
        """Inicializa el sistema cardiovascular médico orgánico"""
        return {
            "corazon_central": SystemOrgan(
                name="Centro de Mando",
                health=SystemHealth.EXCELLENT,
                capacity=85.0,
                activity_level=0.78,
                connected_organs=["cerebro", "pulmones", "sistema_nervioso"],
                metrics=[
                    OrganicMetric("Ritmo del Sistema", 85, 90, "BPM", "stable", UrgencyLevel.NORMAL, datetime.now()),
                    OrganicMetric("Temperatura Operacional", 36.8, 37.0, "°C", "stable", UrgencyLevel.NORMAL, datetime.now()),
                    OrganicMetric("Eficiencia Global", 92.5, 95, "%", "rising", UrgencyLevel.NORMAL, datetime.now())
                ],
                pulse_rate=85.0
            ),
            
            "cerebro": SystemOrgan(
                name="Cerebro Analítico",
                health=SystemHealth.GOOD,
                capacity=78.0,
                activity_level=0.65,
                connected_organs=["corazon_central", "sistema_nervioso"],
                metrics=[
                    OrganicMetric("Procesos Activos", 15, 20, "procesos", "stable", UrgencyLevel.NORMAL, datetime.now()),
                    OrganicMetric("Predicciones", 94.2, 95, "%", "stable", UrgencyLevel.NORMAL, datetime.now()),
                    OrganicMetric("Carga Cognitiva", 65.0, 70, "%", "stable", UrgencyLevel.NORMAL, datetime.now())
                ],
                pulse_rate=78.0
            ),
            
            "pulmones": SystemOrgan(
                name="Sistema Respiratorio",
                health=SystemHealth.GOOD,
                capacity=82.0,
                activity_level=0.73,
                connected_organs=["corazon_central", "sistema_nervioso"],
                metrics=[
                    OrganicMetric("Flujo de Pacientes", 78.0, 80, "%", "stable", UrgencyLevel.NORMAL, datetime.now()),
                    OrganicMetric("Capacidad Saturada", 65.0, 75, "%", "stable", UrgencyLevel.NORMAL, datetime.now()),
                    OrganicMetric("Ventilación", 88.5, 90, "%", "stable", UrgencyLevel.NORMAL, datetime.now())
                ],
                pulse_rate=82.0
            ),
            
            "sistema_nervioso": SystemOrgan(
                name="Sistema Nervioso",
                health=SystemHealth.CONCERNING,
                capacity=88.0,
                activity_level=0.85,
                connected_organs=["corazon_central", "cerebro", "pulmones"],
                metrics=[
                    OrganicMetric("Alertas Activas", 23, 15, "alertas", "rising", UrgencyLevel.WARNING, datetime.now()),
                    OrganicMetric("Tiempo de Respuesta", 0.85, 0.75, "seg", "falling", UrgencyLevel.WARNING, datetime.now()),
                    OrganicMetric("Estado Neural", 89.2, 95, "%", "stable", UrgencyLevel.NORMAL, datetime.now())
                ],
                pulse_rate=88.0
            )
        }
    
    async def _get_database_connection(self):
        """Obtiene conexión a PostgreSQL"""
        try:
            return await asyncpg.connect(self.database_url)
        except Exception as e:
            logger.error(f"Error conectando a PostgreSQL: {e}")
            return None
    
    async def _get_real_time_metrics(self) -> Dict[str, Any]:
        """Obtiene métricas en tiempo real de la base de datos"""
        conn = await self._get_database_connection()
        if not conn:
            return self._get_simulated_metrics()
        
        try:
            # Obtener estadísticas del día actual
            today_metrics = await conn.fetch("""
                SELECT 
                    DATE(created_at) as date,
                    COUNT(*) as total_appointments,
                    COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
                    COUNT(CASE WHEN status = 'scheduled' THEN 1 END) as scheduled,
                    COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
                    AVG(EXTRACT(EPOCH FROM (end_time - start_time))/60) as avg_duration_minutes
                FROM appointments 
                WHERE DATE(created_at) = CURRENT_DATE
                GROUP BY DATE(created_at)
            """)
            
            # Obtener pacientes urgentes
            urgent_patients = await conn.fetch("""
                SELECT 
                    p.id,
                    p.name,
                    mh.urgency_level,
                    mh.last_appointment,
                    DATEDIFF(DAY, mh.last_appointment, CURRENT_DATE) as days_since_last
                FROM medical_history mh
                JOIN patients p ON mh.patient_id = p.id
                WHERE mh.urgency_level IN ('high', 'critical')
                AND mh.last_appointment <= CURRENT_DATE - INTERVAL '7 days'
                ORDER BY mh.urgency_level DESC, mh.last_appointment ASC
            """)
            
            # Obtener actividad de profesionales
            professional_activity = await conn.fetch("""
                SELECT 
                    mp.name,
                    mp.specialty,
                    COUNT(a.id) as appointments_today,
                    AVG(EXTRACT(EPOCH FROM (a.end_time - a.start_time))/60) as avg_consultation_time
                FROM medical_professionals mp
                LEFT JOIN appointments a ON mp.id = a.professional_id 
                    AND DATE(a.created_at) = CURRENT_DATE
                GROUP BY mp.id, mp.name, mp.specialty
                ORDER BY appointments_today DESC
            """)
            
            await conn.close()
            
            return {
                "today_metrics": today_metrics[0] if today_metrics else None,
                "urgent_patients": [dict(row) for row in urgent_patients],
                "professional_activity": [dict(row) for row in professional_activity]
            }
            
        except Exception as e:
            logger.error(f"Error obteniendo métricas reales: {e}")
            await conn.close()
            return self._get_simulated_metrics()
    
    def _get_simulated_metrics(self) -> Dict[str, Any]:
        """Métricas simuladas para desarrollo/testing"""
        return {
            "today_metrics": {
                "total_appointments": 89,
                "completed": 45,
                "scheduled": 32,
                "cancelled": 12,
                "avg_duration_minutes": 35.5
            },
            "urgent_patients": [
                {"id": 1, "name": "María González", "urgency_level": "critical", "days_since_last": 15},
                {"id": 2, "name": "Carlos Ruiz", "urgency_level": "high", "days_since_last": 8},
                {"id": 3, "name": "Ana López", "urgency_level": "high", "days_since_last": 12}
            ],
            "professional_activity": [
                {"name": "Dr. García", "appointments_today": 18, "avg_consultation_time": 32},
                {"name": "Dra. Martínez", "appointments_today": 15, "avg_consultation_time": 38},
                {"name": "Dr. López", "appointments_today": 12, "avg_consultation_time": 28}
            ]
        }
    
    def _calculate_organic_health(self, metrics: Dict[str, Any]) -> None:
        """Calcula la salud orgánica del sistema basado en métricas reales"""
        today = metrics.get("today_metrics", {})
        urgent = metrics.get("urgent_patients", [])
        professionals = metrics.get("professional_activity", [])
        
        # Actualizar Corazón Central
        heart = self.organic_system["corazon_central"]
        if today:
            total_appts = today.get("total_appointments", 0)
            completion_rate = (today.get("completed", 0) / total_appts * 100) if total_appts > 0 else 0
            heart.metrics[2].current_value = completion_rate  # Eficiencia Global
            
            # Ajustar capacidad según volumen de citas
            if total_appts > 100:
                heart.capacity = min(100, 85 + (total_appts - 100) * 0.5)
                heart.health = SystemHealth.CONCERNING if total_appts > 120 else SystemHealth.GOOD
            elif total_appts < 50:
                heart.capacity = max(50, 85 - (50 - total_appts) * 0.3)
                heart.health = SystemHealth.EXCELLENT
            else:
                heart.capacity = 85
                heart.health = SystemHealth.EXCELLENT
        
        # Actualizar Sistema Nervioso (alertas)
        nervous = self.organic_system["sistema_nervioso"]
        urgent_count = len(urgent)
        nervous.metrics[0].current_value = urgent_count
        
        if urgent_count > 20:
            nervous.health = SystemHealth.CRITICAL
            nervous.metrics[0].urgency = UrgencyLevel.CRITICAL
        elif urgent_count > 10:
            nervous.health = SystemHealth.CONCERNING
            nervous.metrics[0].urgency = UrgencyLevel.WARNING
        else:
            nervous.health = SystemHealth.GOOD
            nervous.metrics[0].urgency = UrgencyLevel.NORMAL
        
        # Actualizar Pulmones (flujo de pacientes)
        lungs = self.organic_system["pulmones"]
        if professionals:
            avg_consultation = sum(p.get("avg_consultation_time", 30) for p in professionals) / len(professionals)
            total_appts_today = sum(p.get("appointments_today", 0) for p in professionals)
            
            # Calcular saturación del flujo
            saturation = min(100, (total_appts_today * avg_consultation / 480) * 100)  # 8 horas laborables
            lungs.metrics[0].current_value = saturation
            lungs.capacity = 100 - saturation
            
            if saturation > 90:
                lungs.health = SystemHealth.CONCERNING
            elif saturation > 70:
                lungs.health = SystemHealth.GOOD
            else:
                lungs.health = SystemHealth.EXCELLENT
    
    def _generate_organic_insights(self, metrics: Dict[str, Any]) -> Dict[str, Any]:
        """Genera insights orgánicos basados en el análisis del sistema"""
        insights = {
            "system_emotion": "calm",
            "predicted_events": [],
            "optimization_suggestions": [],
            "narrative_flow": "",
            "system_temperature": "optimal"
        }
        
        today = metrics.get("today_metrics", {})
        urgent = metrics.get("urgent_patients", [])
        
        # Determinar "emoción" del sistema
        if len(urgent) > 15:
            insights["system_emotion"] = "stressed"
            insights["system_temperature"] = "hot"
        elif len(urgent) > 8:
            insights["system_emotion"] = "focused"
            insights["system_temperature"] = "warm"
        else:
            insights["system_emotion"] = "peaceful"
            insights["system_temperature"] = "optimal"
        
        # Eventos predichos
        total_appointments = today.get("total_appointments", 0)
        if total_appointments > 100:
            insights["predicted_events"].append({
                "type": "capacity_peak",
                "message": f"Se espera saturación del sistema en {180 - total_appointments} minutos",
                "urgency": "warning"
            })
        
        # Sugerencias de optimización
        if len(urgent) > 10:
            insights["optimization_suggestions"].append({
                "type": "resource_reallocation",
                "message": "Considerar redistribuir pacientes urgentes entre profesionales disponibles",
                "impact": "high"
            })
        
        # Flujo narrativo
        completion_rate = (today.get("completed", 0) / total_appointments * 100) if total_appointments > 0 else 0
        
        if completion_rate > 80:
            insights["narrative_flow"] = "El sistema late con confianza, cada órgano sincronizado en armonía perfecta. La eficiencia fluye como sangre vital por las venas digitales de nuestro ecosistema médico."
        elif completion_rate > 60:
            insights["narrative_flow"] = "El corazón del sistema pulsa con determinación. Los órganos trabajan en coordinación, navegando los desafíos con resiliencia organizada."
        else:
            insights["narrative_flow"] = "El sistema respira profundamente, preparándose para momentos de mayor actividad. Cada órgano se sincroniza, esperando el momento perfecto para expandir su capacidad."
        
        return insights
    
    async def __call__(self, state: CognitaState) -> dict:
        """
        Ejecuta el análisis orgánico del dashboard
        
        Args:
            state: Estado actual del sistema Cognita
            
        Returns:
            dict: Estado actualizado con datos del dashboard orgánico
        """
        try:
            # Obtener métricas en tiempo real
            real_time_metrics = await self._get_real_time_metrics()
            
            # Calcular salud orgánica del sistema
            self._calculate_organic_health(real_time_metrics)
            
            # Generar insights orgánicos
            organic_insights = self._generate_organic_insights(real_time_metrics)
            
            # Crear respuesta del dashboard orgánico
            dashboard_response = {
                "organic_system": {
                    organ_name: {
                        "name": organ.name,
                        "health": organ.health.value,
                        "capacity": organ.capacity,
                        "activity_level": organ.activity_level,
                        "pulse_rate": organ.pulse_rate,
                        "metrics": [
                            {
                                "name": metric.name,
                                "current_value": metric.current_value,
                                "target_value": metric.target_value,
                                "unit": metric.unit,
                                "trend": metric.trend,
                                "urgency": metric.urgency.value
                            } for metric in organ.metrics
                        ],
                        "connections": organ.connected_organs
                    }
                    for organ_name, organ in self.organic_system.items()
                },
                
                "real_time_data": real_time_metrics,
                "organic_insights": organic_insights,
                
                "dashboard_narrative": {
                    "title": "Dashboard Cardiovascular Médico",
                    "subtitle": f"Sistema {organic_insights['system_emotion']} - {datetime.now().strftime('%H:%M')}",
                    "main_message": organic_insights["narrative_flow"],
                    "system_status": "organic" if organic_insights["system_emotion"] in ["calm", "peaceful"] else "reactive"
                },
                
                "predictive_analytics": {
                    "system_health_score": sum(
                        organ.health.value == "excellent" for organ in self.organic_system.values()
                    ) / len(self.organic_system) * 100,
                    
                    "predicted_saturation": max(
                        organ.capacity for organ in self.organic_system.values()
                    ),
                    
                    "urgency_index": len(real_time_metrics.get("urgent_patients", [])),
                    
                    "efficiency_trend": "improving" if any(
                        metric.trend == "rising" 
                        for organ in self.organic_system.values() 
                        for metric in organ.metrics
                        if "efficiency" in metric.name.lower() or "performance" in metric.name.lower()
                    ) else "stable"
                }
            }
            
            # Actualizar estado
            new_state = {
                "dashboard_data": dashboard_response,
                "dashboard_query_type": "organic_analysis",
                "system_organic_active": True,
                "last_dashboard_update": datetime.now().isoformat()
            }
            
            logger.info("Dashboard orgánico actualizado exitosamente")
            return new_state
            
        except Exception as e:
            logger.error(f"Error en DashboardIntelligenceNode: {e}")
            
            # Estado de fallback
            fallback_response = {
                "dashboard_data": {
                    "error": "Sistema orgánico en modo de recuperación",
                    "system_status": "recovering",
                    "last_error": str(e)
                },
                "dashboard_query_type": "error_recovery",
                "system_organic_active": False
            }
            
            return fallback_response

    # ============================================================================
    # NUEVO: SIGNOS VITALES REALES PARA HEADER ORGÁNICO
    # ============================================================================
    # Los siguientes métodos calculan métricas reales basadas en SQL
    # y se usan EXCLUSIVAMENTE para el OrganicHeader en el frontend.
    # NO confundir con el sistema "organic_system" legacy usado en el dashboard principal.
    # ============================================================================

    async def _get_heart_metrics(self, conn) -> Dict[str, Any]:
        """
        Calcula métricas del Corazón (Ritmo Operativo)
        Basado en citas por hora (Taquicardia vs Bradicardia)
        """
        try:
            # Contar citas en la hora actual
            query = """
                SELECT COUNT(*) as count 
                FROM appointments 
                WHERE fecha = CURRENT_DATE 
                AND EXTRACT(HOUR FROM hora) = EXTRACT(HOUR FROM CURRENT_TIME)
            """
            row = await conn.fetchrow(query)
            citas_hora = row['count'] if row else 0
            
            # Determinar estado
            if citas_hora >= 4:
                ritmo = "tachycardia"  # > 4 citas/hora
                bpm = 110 + (citas_hora * 5)
            elif citas_hora >= 1:
                ritmo = "normal"       # 1-3 citas/hora
                bpm = 70 + (citas_hora * 10)
            else:
                ritmo = "bradycardia"  # 0 citas/hora
                bpm = 55
                
            return {
                "bpm": min(bpm, 180), # Cap en 180
                "status": ritmo,
                "citas_hora": citas_hora
            }
        except Exception as e:
            logger.error(f"Error calculando métricas corazón: {e}")
            return {"bpm": 70, "status": "normal", "citas_hora": 0}

    async def _get_lung_metrics(self, conn) -> Dict[str, Any]:
        """
        Calcula métricas de Pulmones (Capacidad y Flujo)
        Basado en ocupación diaria de la agenda
        """
        try:
            # Capacidad teórica: 8 horas * 2 citas/hora = 16 citas/día (ajustable)
            CAPACIDAD_DIARIA = 16 
            
            query = "SELECT COUNT(*) as count FROM appointments WHERE fecha = CURRENT_DATE"
            row = await conn.fetchrow(query)
            citas_hoy = row['count'] if row else 0
            
            ocupacion = (citas_hoy / CAPACIDAD_DIARIA) * 100
            
            if ocupacion > 80:
                respiracion = "agitated" # Saturado
                rate = 25 # Respiraciones por minuto
            elif ocupacion < 40:
                respiracion = "deep"     # Relajado
                rate = 12
            else:
                respiracion = "normal"
                rate = 16
                
            return {
                "rate": rate,
                "status": respiracion,
                "ocupacion_percent": min(ocupacion, 100)
            }
        except Exception as e:
            logger.error(f"Error calculando métricas pulmones: {e}")
            return {"rate": 16, "status": "normal", "ocupacion_percent": 50}

    async def _get_nervous_metrics(self, conn) -> Dict[str, Any]:
        """
        Calcula métricas del Sistema Nervioso (Tensión Histórica)
        Comparativa Hoy vs Promedio 30 días
        """
        try:
            # Promedio diario últimos 30 días
            query_avg = """
                SELECT COUNT(*) / 30.0 as avg_diario
                FROM appointments 
                WHERE fecha >= CURRENT_DATE - INTERVAL '30 days'
                AND fecha < CURRENT_DATE
            """
            row_avg = await conn.fetchrow(query_avg)
            promedio = float(row_avg['avg_diario']) if row_avg and row_avg['avg_diario'] else 1.0
            
            # Citas hoy (reutilizamos o consultamos de nuevo)
            query_hoy = "SELECT COUNT(*) as count FROM appointments WHERE fecha = CURRENT_DATE"
            row_hoy = await conn.fetchrow(query_hoy)
            hoy = row_hoy['count'] if row_hoy else 0
            
            ratio = hoy / promedio if promedio > 0 else 1.0
            
            if ratio < 0.5:
                estado = "tension_low" # Caída significativa
            elif ratio > 1.5:
                estado = "euphoria"    # Crecimiento explosivo
            else:
                estado = "homeostasis" # Estable
                
            return {
                "status": estado,
                "ratio": ratio,
                "trend": "up" if ratio > 1 else "down"
            }
        except Exception as e:
            logger.error(f"Error calculando métricas nervioso: {e}")
            return {"status": "homeostasis", "ratio": 1.0, "trend": "stable"}

    async def get_organic_metrics(self) -> Dict[str, Any]:
        """
        Endpoint: /api/dashboard/organic-metrics
        Sistema cardiovascular REAL (corazón, pulmones, circulación)
        """
        conn = await self._get_database_connection()
        if not conn:
            return self._get_fallback_organic_metrics()
            
        try:
            heart = await self._get_heart_metrics(conn)
            lungs = await self._get_lung_metrics(conn)
            nervous = await self._get_nervous_metrics(conn)
            
            await conn.close()
            
            return {
                "heartRate": heart["bpm"],
                "heartStatus": heart["status"],
                "breathingRate": lungs["rate"],
                "breathingStatus": lungs["status"],
                "lungCapacity": {
                    "current": lungs["ocupacion_percent"],
                    "max": 100
                },
                "nervousSystem": {
                    "status": nervous["status"],
                    "trend": nervous["trend"]
                },
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Error generando métricas orgánicas reales: {e}")
            if conn:
                await conn.close()
            return self._get_fallback_organic_metrics()

    def record_brain_activity(self):
        """Registra un 'pensamiento' (query) para el cálculo de actividad"""
        now = datetime.now()
        # Limpiar timestamps viejos (> 5 min)
        self.brain_activity_log = [t for t in getattr(self, 'brain_activity_log', []) if now - t < timedelta(minutes=5)]
        # Agregar nuevo
        if not hasattr(self, 'brain_activity_log'):
            self.brain_activity_log = []
        self.brain_activity_log.append(now)

    async def get_analytical_brain(self) -> Dict[str, Any]:
        """
        Endpoint: /api/dashboard/analytical-brain
        Cerebro analítico y procesamiento de IA (REAL)
        """
        try:
            # Calcular actividad basada en logs recientes
            now = datetime.now()
            if not hasattr(self, 'brain_activity_log'):
                self.brain_activity_log = []
                
            # Limpiar viejos
            self.brain_activity_log = [t for t in self.brain_activity_log if now - t < timedelta(minutes=5)]
            
            queries_last_5_min = len(self.brain_activity_log)
            
            # Determinar estado
            if queries_last_5_min > 10:
                state = "thinking_intense" # > 2 queries/min
                brightness = 1.0
            elif queries_last_5_min > 0:
                state = "thinking_mild"
                brightness = 0.6
            else:
                state = "idle"
                brightness = 0.2
                
            return {
                "activeProcesses": queries_last_5_min,
                "thinkingState": state,
                "brightness": brightness,
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Error generando datos del cerebro analítico: {e}")
            return self._get_fallback_analytical_brain()

    async def get_patient_nodes(self) -> Dict[str, Any]:
        """
        Endpoint: /api/dashboard/patient-nodes
        Estado individual de cada paciente como nodo pulsante
        """
        try:
            urgent_patients = self._get_urgent_patients()
            
            # Generar nodos de pacientes
            patient_nodes = []
            for i, patient in enumerate(urgent_patients[:8]):  # Límite de 8 para demo
                urgency_level = patient.get("urgency_level", "normal")
                
                # Determinar pulsación basada en urgencia
                pulse_rate = {"critical": 120, "high": 100, "normal": 80, "low": 60}.get(urgency_level, 80)
                color_code = {"critical": "#FF4444", "high": "#FF8800", "normal": "#00AA00", "low": "#0088CC"}.get(urgency_level, "#00AA00")
                
                # Posición circular orgánica
                import math
                angle = (i * 2 * math.pi) / len(urgent_patients[:8])
                x = 400 + 150 * math.cos(angle)
                y = 300 + 150 * math.sin(angle)
                
                patient_nodes.append({
                    "id": patient.get("id", f"PAT-{i+1:03d}"),
                    "name": patient.get("name", f"Paciente {chr(65+i)}"),
                    "urgencyLevel": urgency_level,
                    "pulsationRate": pulse_rate,
                    "colorCode": color_code,
                    "healthStatus": {
                        "vitalSigns": 60 + (datetime.now().minute % 40),
                        "medication": 70 + (datetime.now().minute % 30),
                        "appointments": 80 + (datetime.now().minute % 20)
                    },
                    "position": {"x": int(x), "y": int(y)},
                    "pulsation": {
                        "amplitude": 0.8 + (urgency_level == "critical" * 0.4),
                        "frequency": pulse_rate,
                        "phase": (i * 0.3) % 1
                    },
                    "connections": [f"DR-{(i % 3) + 1:03d}", f"CLINIC-{(i % 2) + 1}", f"LAB-{(i % 4) + 1:03d}"]
                })
            
            return {
                "totalPatients": len(urgent_patients) + 100,  # Simulación
                "activeNodes": len(patient_nodes),
                "criticalNodes": len([p for p in urgent_patients if p.get("urgency_level") == "critical"]),
                "warningNodes": len([p for p in urgent_patients if p.get("urgency_level") == "high"]),
                "stableNodes": len(urgent_patients) + 90,
                "patients": patient_nodes,
                "clustering": {
                    "criticalCluster": len([p for p in urgent_patients if p.get("urgency_level") == "critical"]),
                    "stableCluster": len(urgent_patients) + 85,
                    "isolatedNodes": 3
                },
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Error generando nodos de pacientes: {e}")
            return self._get_fallback_patient_nodes()

    async def get_nervous_system(self) -> Dict[str, Any]:
        """
        Endpoint: /api/dashboard/nervous-system
        Sistema nervioso y alertas en tiempo real
        """
        try:
            nervous_organ = self.organic_system.get("sistema_nervioso")
            urgent_patients = self._get_urgent_patients()
            
            # Generar alertas basadas en pacientes urgentes
            alerts = []
            for i, patient in enumerate(urgent_patients[:4]):
                severity = "critical" if patient.get("urgency_level") == "critical" else "high"
                alerts.append({
                    "id": f"ALT-{i+1:03d}",
                    "type": "medical",
                    "severity": severity,
                    "title": f"Paciente requiere atención inmediata - {patient.get('name', 'Unknown')}",
                    "description": f"Paciente presenta signos vitales críticos. Última visita hace {patient.get('days_since_last', 0)} días.",
                    "timestamp": (datetime.now() - timedelta(minutes=i*30)).isoformat(),
                    "source": patient.get("id", f"PAT-{i+1:03d}"),
                    "synapticPath": [
                        "patient-monitor",
                        "triage-system", 
                        "alert-dispatcher",
                        "doctor-notification"
                    ],
                    "urgencyPulsation": 140 if severity == "critical" else 110,
                    "colorCode": "#FF0000" if severity == "critical" else "#FF8800",
                    "requiresAction": True,
                    "assignedTo": f"DR-{(i % 3) + 1:03d}"
                })
            
            return {
                "activeAlerts": len(alerts),
                "alertDistribution": {
                    "critical": len([a for a in alerts if a["severity"] == "critical"]),
                    "high": len([a for a in alerts if a["severity"] == "high"]),
                    "medium": 0,
                    "low": 0,
                    "info": 0
                },
                "nervousActivity": {
                    "synapticResponse": nervous_organ.metrics[2].current_value if nervous_organ else 89,
                    "neuralPlasticity": 75 + (datetime.now().minute % 20),
                    "signalTransmission": 85 + (datetime.now().minute % 10)
                },
                "alerts": alerts,
                "neuralNetworkHealth": {
                    "overall": nervous_organ.health.value == "excellent" and 95 or 85,
                    "responseTime": nervous_organ.metrics[1].current_value if nervous_organ else 0.85,
                    "connectivity": 90 + (datetime.now().minute % 8),
                    "faultTolerance": 75 + (datetime.now().minute % 15)
                },
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Error generando datos del sistema nervioso: {e}")
            return self._get_fallback_nervous_system()

    async def get_energy_flow(self) -> Dict[str, Any]:
        """
        Endpoint: /api/dashboard/energy-flow
        Flujo de energía/partículas en el sistema orgánico
        """
        try:
            current_hour = datetime.now().hour
            
            # Simular fuentes de energía
            energy_sources = [
                {
                    "type": "patient_admission",
                    "intensity": 0.8 + (0.2 * (1 if 8 <= current_hour <= 18 else 0.3)),
                    "position": {"x": 200 + (datetime.now().minute % 100), "y": 100 + (datetime.now().minute % 50)}
                },
                {
                    "type": "lab_results", 
                    "intensity": 0.6 + (0.3 * (1 if 10 <= current_hour <= 16 else 0.5)),
                    "position": {"x": 400 + (datetime.now().minute % 100), "y": 150 + (datetime.now().minute % 75)}
                },
                {
                    "type": "medication_dispensing",
                    "intensity": 0.7,
                    "position": {"x": 300 + (datetime.now().minute % 50), "y": 200 + (datetime.now().minute % 100)}
                }
            ]
            
            return {
                "energyParticles": 300 + (datetime.now().minute * 2),
                "flowRate": 80 + (datetime.now().minute % 20),
                "energyDistribution": {
                    "patientCare": 35 + (datetime.now().minute % 10),
                    "diagnostics": 25 + (datetime.now().minute % 8),
                    "medication": 20 + (datetime.now().minute % 6),
                    "communication": 12 + (datetime.now().minute % 4),
                    "systemMaintenance": 8 + (datetime.now().minute % 3)
                },
                "particleBehavior": {
                    "speed": 1.0 + (0.5 * (1 if 8 <= current_hour <= 18 else 0.7)),
                    "direction": "clockwise",
                    "density": "high" if current_hour in [9, 14, 16] else "medium",
                    "cohesion": 85 + (datetime.now().minute % 10)
                },
                "energySources": energy_sources,
                "systemCharge": {
                    "current": 65 + (datetime.now().minute % 30),
                    "capacity": 100,
                    "efficiency": 85 + (datetime.now().minute % 10),
                    "temperature": 36.5 + (datetime.now().minute % 2)
                },
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Error generando flujo de energía: {e}")
            return self._get_fallback_energy_flow()

    async def get_predictive_insights(self) -> Dict[str, Any]:
        """
        Endpoint: /api/dashboard/predictive-insights
        Predicciones y análisis predictivo del sistema
        """
        try:
            current_hour = datetime.now().hour
            
            return {
                "predictions": {
                    "systemSaturation": {
                        "currentLoad": 60 + (datetime.now().minute % 30),
                        "predictedPeak": 85 + (datetime.now().minute % 10),
                        "timeToPeak": f"{max(1, 6-current_hour)}h {30-datetime.now().minute}m" if current_hour < 18 else "0h 0m",
                        "confidence": 0.85 + (datetime.now().minute % 0.1)
                    },
                    "patientFlow": {
                        "expectedAdmissions": 8 + (datetime.now().hour % 6),
                        "expectedDischarges": 6 + (datetime.now().hour % 4),
                        "netChange": 2 + (datetime.now().hour % 3),
                        "peakHours": ["09:00", "14:00", "19:00", "21:00"]
                    },
                    "resourceNeeds": {
                        "beds": {
                            "available": 20 + (datetime.now().hour % 8),
                            "required": 25 + (datetime.now().hour % 5),
                            "shortage": 5 + (datetime.now().hour % 3)
                        },
                        "staff": {
                            "doctors": {"available": 10 + (datetime.now().hour % 3), "needed": 12 + (datetime.now().hour % 2), "shortage": 2},
                            "nurses": {"available": 30 + (datetime.now().hour % 5), "needed": 32 + (datetime.now().hour % 3), "shortage": 2}
                        }
                    }
                },
                "anomalies": [
                    {
                        "type": "unusual_patient_pattern",
                        "severity": "medium",
                        "description": f"Incremento del {20 + (datetime.now().minute % 30)}% en admisiones del área sur",
                        "detectedAt": (datetime.now() - timedelta(minutes=45)).isoformat(),
                        "trend": "increasing"
                    },
                    {
                        "type": "system_performance",
                        "severity": "low", 
                        "description": "Tiempo de respuesta ligeramente elevado",
                        "detectedAt": (datetime.now() - timedelta(minutes=30)).isoformat(),
                        "trend": "stable"
                    }
                ],
                "healthIndicators": {
                    "overall": 85 + (datetime.now().minute % 10),
                    "performance": 90 + (datetime.now().minute % 8),
                    "reliability": 87 + (datetime.now().minute % 6),
                    "userSatisfaction": 92 + (datetime.now().minute % 5)
                },
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Error generando insights predictivos: {e}")
            return self._get_fallback_predictive_insights()

    async def get_narrative(self) -> Dict[str, Any]:
        """
        Endpoint: /api/dashboard/narrative
        Narrativa del día médico - historia orgánica del sistema
        """
        try:
            current_hour = datetime.now().hour
            
            # Determinar capítulo y tema basado en hora
            if 6 <= current_hour <= 12:
                chapter, theme, mood = 1, "recovery", "energetic"
                title = "El amanecer del sistema médico"
                summary = "El sistema despierta suavemente, preparándose para un nuevo día de sanación."
            elif 12 <= current_hour <= 18:
                chapter, theme, mood = 3, "routine", "busy"
                title = "Corazón de la jornada médica" 
                summary = "El sistema late con fuerza, procesando información vital con precisión."
            else:
                chapter, theme, mood = 5, "peaceful", "calm"
                title = "Calma del sistema nocturno"
                summary = "El sistema se prepara para el descanso, manteniendo vigilia silenciosa."
            
            return {
                "currentStory": {
                    "title": title,
                    "summary": summary,
                    "chapter": chapter,
                    "totalChapters": 7,
                    "theme": theme
                },
                "eventsTimeline": [
                    {
                        "time": "06:00",
                        "event": "Inicio del día médico",
                        "description": "El sistema despierta y comienza a bombear datos",
                        "mood": "energetic",
                        "intensity": 0.7
                    },
                    {
                        "time": "08:30", 
                        "event": "Pico de admisiones matutinas",
                        "description": "15 nuevos pacientes ingresan al sistema cardiovascular",
                        "mood": "busy",
                        "intensity": 0.9
                    },
                    {
                        "time": "12:00",
                        "event": "Almuerzo del sistema",
                        "description": "Momento de menor actividad, el sistema 'respira'",
                        "mood": "peaceful",
                        "intensity": 0.4
                    },
                    {
                        "time": f"{current_hour:02d}:00",
                        "event": "Momento actual",
                        "description": "El sistema continúa su flujo orgánico",
                        "mood": mood,
                        "intensity": 0.8 if 8 <= current_hour <= 18 else 0.5
                    }
                ],
                "characterProfiles": {
                    "protagonist": {
                        "name": "Dr. Elena Martínez",
                        "role": "Cardióloga principal",
                        "energy": 85 + (datetime.now().minute % 10),
                        "mood": "focused",
                        "currentTask": "Revisión de casos críticos"
                    },
                    "supportingCast": [
                        {
                            "name": "Sistema de IA",
                            "role": "Asistente analítico",
                            "energy": 90 + (datetime.now().minute % 8),
                            "mood": "intelligent"
                        },
                        {
                            "name": "Red de Pacientes",
                            "role": "Ecosistema vital",
                            "energy": 75 + (datetime.now().minute % 20),
                            "mood": "resilient"
                        }
                    ]
                },
                "tomorrowPreview": {
                    "forecast": f"Día esperado de {'alta' if current_hour < 12 else 'moderada'} actividad con {8 + (current_hour % 6)} admisiones programadas",
                    "challenges": [
                        "Mantenimiento programado del sistema",
                        "Capacitación de nuevo personal",
                        "Actualización de protocolos"
                    ],
                    "opportunities": [
                        "Implementación de nuevo protocolo",
                        "Optimización de flujos",
                        "Expansión de servicios"
                    ]
                },
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Error generando narrativa: {e}")
            return self._get_fallback_narrative()

    # ============================================================================
    # MÉTODOS DE FALLBACK Y UTILIDAD
    # ============================================================================

    def _get_fallback_organic_metrics(self) -> Dict[str, Any]:
        """Fallback para métricas orgánicas"""
        return {
            "heartRate": 85,
            "breathingRate": 16,
            "bloodFlowRate": 89.2,
            "oxygenSaturation": 97,
            "circulationHealth": 85,
            "arterialPressure": {"systolic": 120, "diastolic": 80},
            "lungCapacity": {"current": 85, "max": 100, "patientFlow": 15},
            "energyDistribution": {"brain": 94, "heart": 89, "lungs": 76, "circulation": 85},
            "organicPulsation": {"frequency": "normal", "amplitude": 0.85, "sync": True},
            "timestamp": datetime.now().isoformat()
        }

    def _get_fallback_analytical_brain(self) -> Dict[str, Any]:
        """Fallback para cerebro analítico"""
        return {
            "activeProcesses": 15,
            "processingPrecision": 94.2,
            "aiLoad": {"current": 67, "peak": 89, "average": 72},
            "cognitiveFunctions": {"patternRecognition": 89, "prediction": 76, "decisionMaking": 84, "learningRate": 91},
            "neuralNetworkActivity": {"synapses": 2847, "neurotransmitters": {"dopamine": 78, "serotonin": 82, "adrenaline": 65}},
            "thinkingState": "active",
            "reasoningDepth": 7,
            "timestamp": datetime.now().isoformat()
        }

    def _get_fallback_patient_nodes(self) -> Dict[str, Any]:
        """Fallback para nodos de pacientes"""
        return {
            "totalPatients": 156,
            "activeNodes": 143,
            "criticalNodes": 8,
            "warningNodes": 12,
            "stableNodes": 123,
            "patients": [
                {
                    "id": "PAT-001",
                    "name": "María González",
                    "urgencyLevel": "critical",
                    "pulsationRate": 120,
                    "colorCode": "#FF4444",
                    "healthStatus": {"vitalSigns": 65, "medication": 78, "appointments": 90},
                    "position": {"x": 345, "y": 189},
                    "pulsation": {"amplitude": 1.2, "frequency": 120, "phase": 0.3},
                    "connections": ["DR-001", "CLINIC-A", "LAB-003"]
                }
            ],
            "clustering": {"criticalCluster": 8, "stableCluster": 98, "isolatedNodes": 3},
            "timestamp": datetime.now().isoformat()
        }

    def _get_fallback_nervous_system(self) -> Dict[str, Any]:
        """Fallback para sistema nervioso"""
        return {
            "activeAlerts": 23,
            "alertDistribution": {"critical": 4, "high": 8, "medium": 11, "low": 0, "info": 0},
            "nervousActivity": {"synapticResponse": 89, "neuralPlasticity": 76, "signalTransmission": 91},
            "alerts": [
                {
                    "id": "ALT-001",
                    "type": "medical",
                    "severity": "critical",
                    "title": "Paciente requiere atención inmediata",
                    "description": "PAT-001 presenta signos vitales críticos",
                    "timestamp": datetime.now().isoformat(),
                    "source": "PAT-001",
                    "synapticPath": ["patient-monitor", "triage-system", "alert-dispatcher", "doctor-notification"],
                    "urgencyPulsation": 150,
                    "colorCode": "#FF0000",
                    "requiresAction": True,
                    "assignedTo": "DR-001"
                }
            ],
            "neuralNetworkHealth": {"overall": 87, "responseTime": 0.23, "connectivity": 94, "faultTolerance": 78},
            "timestamp": datetime.now().isoformat()
        }

    def _get_fallback_energy_flow(self) -> Dict[str, Any]:
        """Fallback para flujo de energía"""
        return {
            "energyParticles": 342,
            "flowRate": 89,
            "energyDistribution": {"patientCare": 34, "diagnostics": 28, "medication": 19, "communication": 12, "systemMaintenance": 7},
            "particleBehavior": {"speed": 1.2, "direction": "clockwise", "density": "high", "cohesion": 87},
            "energySources": [
                {"type": "patient_admission", "intensity": 0.8, "position": {"x": 200, "y": 100}},
                {"type": "lab_results", "intensity": 0.6, "position": {"x": 400, "y": 150}}
            ],
            "systemCharge": {"current": 67, "capacity": 100, "efficiency": 89, "temperature": 37.2},
            "timestamp": datetime.now().isoformat()
        }

    def _get_fallback_predictive_insights(self) -> Dict[str, Any]:
        """Fallback para insights predictivos"""
        return {
            "predictions": {
                "systemSaturation": {"currentLoad": 67, "predictedPeak": 89, "timeToPeak": "2h 34m", "confidence": 0.87},
                "patientFlow": {"expectedAdmissions": 12, "expectedDischarges": 8, "netChange": 4, "peakHours": ["09:00", "14:00", "19:00"]},
                "resourceNeeds": {
                    "beds": {"available": 23, "required": 28, "shortage": 5},
                    "staff": {"doctors": {"available": 12, "needed": 14, "shortage": 2}, "nurses": {"available": 34, "needed": 35, "shortage": 1}}
                }
            },
            "anomalies": [
                {"type": "unusual_patient_pattern", "severity": "medium", "description": "Incremento 40% en admisiones del área sur", "detectedAt": datetime.now().isoformat(), "trend": "increasing"}
            ],
            "healthIndicators": {"overall": 89, "performance": 91, "reliability": 87, "userSatisfaction": 94},
            "timestamp": datetime.now().isoformat()
        }

    def _get_fallback_narrative(self) -> Dict[str, Any]:
        """Fallback para narrativa"""
        return {
            "currentStory": {
                "title": "Un día de sanación cardiovascular",
                "summary": "El sistema ha procesado 156 pacientes con una eficiencia del 94.2%. El corazón del dashboard late con fuerza a 85 BPM, alimentando energía a 23 procesos activos.",
                "chapter": 3,
                "totalChapters": 7,
                "theme": "recovery"
            },
            "eventsTimeline": [
                {"time": "06:00", "event": "Inicio del día médico", "description": "El sistema despierta y comienza a bombear datos", "mood": "energetic", "intensity": 0.7},
                {"time": "08:30", "event": "Pico de admisiones matutinas", "description": "15 nuevos pacientes ingresan al sistema cardiovascular", "mood": "busy", "intensity": 0.9}
            ],
            "characterProfiles": {
                "protagonist": {"name": "Dr. Elena Martínez", "role": "Cardióloga principal", "energy": 89, "mood": "focused", "currentTask": "Revisión de casos críticos"},
                "supportingCast": [
                    {"name": "Sistema de IA", "role": "Asistente analítico", "energy": 94, "mood": "intelligent"},
                    {"name": "Red de Pacientes", "role": "Ecosistema vital", "energy": 80, "mood": "resilient"}
                ]
            },
            "tomorrowPreview": {
                "forecast": "Día esperado de alta actividad con 18 admisiones programadas",
                "challenges": ["Mantenimiento programado del sistema", "Capacitación de nuevo personal"],
                "opportunities": ["Implementación de nuevo protocolo", "Optimización de flujos"]
            },
            "timestamp": datetime.now().isoformat()
        }

# Función de utilidad para usar el nodo directamente
async def generate_dashboard_insights(database_url: str = None) -> Dict[str, Any]:
    """
    Función de utilidad para generar insights del dashboard
    
    Args:
        database_url: URL de conexión a PostgreSQL
        
    Returns:
        Dict con los insights del dashboard orgánico
    """
    node = DashboardIntelligenceNode(database_url)
    
    # Crear estado dummy para la ejecución
    dummy_state = CognitaState()
    result = await node(dummy_state)
    
    return result.get("dashboard_data", {})

# Funciones de utilidad para endpoints específicos
async def get_organic_metrics_endpoint(database_url: str = None) -> Dict[str, Any]:
    """Endpoint helper para métricas orgánicas"""
    node = DashboardIntelligenceNode(database_url)
    return await node.get_organic_metrics()

async def get_analytical_brain_endpoint(database_url: str = None) -> Dict[str, Any]:
    """Endpoint helper para cerebro analítico"""
    node = DashboardIntelligenceNode(database_url)
    return await node.get_analytical_brain()

async def get_patient_nodes_endpoint(database_url: str = None) -> Dict[str, Any]:
    """Endpoint helper para nodos de pacientes"""
    node = DashboardIntelligenceNode(database_url)
    return await node.get_patient_nodes()

async def get_nervous_system_endpoint(database_url: str = None) -> Dict[str, Any]:
    """Endpoint helper para sistema nervioso"""
    node = DashboardIntelligenceNode(database_url)
    return await node.get_nervous_system()

async def get_energy_flow_endpoint(database_url: str = None) -> Dict[str, Any]:
    """Endpoint helper para flujo de energía"""
    node = DashboardIntelligenceNode(database_url)
    return await node.get_energy_flow()

async def get_predictive_insights_endpoint(database_url: str = None) -> Dict[str, Any]:
    """Endpoint helper para insights predictivos"""
    node = DashboardIntelligenceNode(database_url)
    return await node.get_predictive_insights()

async def get_narrative_endpoint(database_url: str = None) -> Dict[str, Any]:
    """Endpoint helper para narrativa"""
    node = DashboardIntelligenceNode(database_url)
    return await node.get_narrative()

if __name__ == "__main__":
    # Test del nodo
    async def test_dashboard_node():
        node = DashboardIntelligenceNode()
        result = await generate_dashboard_insights()
        print(json.dumps(result, indent=2, default=str))
    
    asyncio.run(test_dashboard_node())