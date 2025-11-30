"""
Medical Intelligence Node - Conecta el chat con la base de datos médica
Analiza consultas del usuario y proporciona datos médicos reales
"""

import logging
from typing import Dict, Any, Optional, List
from datetime import datetime, timedelta
import asyncpg
from cognita.states.state_padre import CognitaState
from cognita.config.settings import settings

logger = logging.getLogger(__name__)


class MedicalIntelligenceNode:
    """
    Nodo de Inteligencia Médica
    
    Analiza consultas del chat y consulta la base de datos médica real
    para proporcionar respuestas precisas y datos actualizados.
    
    Ejemplo de uso:
    - Usuario: "¿Qué pacientes tengo hoy?"
    - Nodo: Consulta BD → Retorna datos estructurados
    - LLM: Mejora respuesta → "Tienes 3 pacientes hoy: Juan (9:00), María (10:30)..."
    """
    
    def __init__(self):
        self.db_pool = None
        
    async def initialize_db_pool(self):
        """Inicializa el pool de conexiones a la BD"""
        if not self.db_pool:
            self.db_pool = await asyncpg.create_pool(
                host=settings.POSTGRES_HOST,
                port=settings.POSTGRES_PORT,
                user=settings.POSTGRES_USER,
                password=settings.POSTGRES_PASSWORD,
                database=settings.POSTGRES_DB,
                min_size=1,
                max_size=10
            )
    
    async def __call__(self, state: CognitaState) -> Dict[str, Any]:
        """
        Procesa consultas médicas del usuario
        
        Args:
            state: Estado actual con la query del usuario
            
        Returns:
            Actualización del estado con datos médicos
        """
        await self.initialize_db_pool()
        
        query = state.get("query", "").lower()
        user_id = state.get("context", {}).get("user_id", "default")
        
        logger.info(f"MedicalIntelligence: Procesando consulta '{query}'")
        
        try:
            # Detectar tipo de consulta médica
            query_type = self._detect_medical_query_type(query)
            
            if query_type == "notifications_today":
                medical_data = await self._get_todays_notifications()
            elif query_type == "patients_scheduled":
                medical_data = await self._get_patients_schedule()
            elif query_type == "weekly_overview":
                medical_data = await self._get_weekly_overview()
            elif query_type == "professional_stats":
                medical_data = await self._get_professional_stats()
            elif query_type == "follow_ups":
                medical_data = await self._get_follow_ups_pending()
            elif query_type == "risk_patients":
                medical_data = await self._get_risk_patients()
            else:
                # Consulta general - intentar detectar qué busca
                medical_data = await self._get_general_medical_summary(query)
            
            # Estructurar respuesta
            result = {
                "agent_results": {
                    "medical_intelligence": {
                        "query_type": query_type,
                        "data": medical_data,
                        "timestamp": datetime.now().isoformat(),
                        "user_context": user_id
                    }
                },
                "nodes_executed": ["medical_intelligence"],
                "final_synthesis": {
                    "medical_insights": True,
                    "requires_llm_enhancement": True
                }
            }
            
            logger.info(f"MedicalIntelligence: Datos obtenidos para tipo '{query_type}'")
            return result
            
        except Exception as e:
            logger.error(f"Error en MedicalIntelligence: {str(e)}")
            return {
                "agent_results": {
                    "medical_intelligence": {
                        "error": str(e),
                        "query_type": "error",
                        "timestamp": datetime.now().isoformat()
                    }
                },
                "nodes_executed": ["medical_intelligence"]
            }
    
    def _detect_medical_query_type(self, query: str) -> str:
        """
        Detecta el tipo de consulta médica basándose en palabras clave
        """
        query_patterns = {
            "notifications_today": [
                "notificaciones", "notificaciones de hoy", "qué tengo hoy",
                "agenda de hoy", "citas de hoy", "pacientes de hoy",
                "para hoy", "hoy tengo", "programado para hoy"
            ],
            "patients_scheduled": [
                "pacientes", "citas", "agenda", "programadas", "horarios",
                "qué tengo", "schedule", "calendario"
            ],
            "weekly_overview": [
                "semana", "semanal", "esta semana", "última semana",
                "resumen semanal", "patrón semanal", "tendencia semanal"
            ],
            "professional_stats": [
                "profesionales", "doctores", "médicos", "especialidades",
                "estadísticas", "rendimiento", "ranking", "más pedido"
            ],
            "follow_ups": [
                "seguimiento", "seguimientos", "pendientes", "revisiones",
                "control", "vuelve", "próxima cita", "recordatorios"
            ],
            "risk_patients": [
                "riesgo", "críticos", "urgentes", "importante",
                "no vienen", "ausentes", "abandonados"
            ]
        }
        
        for query_type, patterns in query_patterns.items():
            for pattern in patterns:
                if pattern in query:
                    return query_type
        
        # Por defecto, consulta general
        return "general"
    
    async def _get_todays_notifications(self) -> Dict[str, Any]:
        """Obtiene notificaciones inteligentes para hoy"""
        conn = await self.db_pool.acquire()
        try:
            today = datetime.now().date()
            
            # Citas de hoy
            todays_appointments = await conn.fetch("""
                SELECT 
                    a.id,
                    a.paciente,
                    a.telefono,
                    a.fecha,
                    a.hora,
                    a.estado,
                    p.nombre as profesional,
                    s.nombre as servicio,
                    s.duracion_minutos
                FROM appointments a
                LEFT JOIN profesionales p ON p.id = a.profesional_id
                LEFT JOIN servicios_tratamientos s ON s.id = a.servicio_id
                WHERE a.fecha = $1 
                  AND a.activo = true
                ORDER BY a.fecha, a.hora ASC
            """, today)
            
            # Pacientes en riesgo (no vienen hace tiempo)
            risk_patients = await conn.fetch("""
                SELECT 
                    DISTINCT paciente,
                    MAX(fecha) as ultima_cita,
                    telefono
                FROM appointments 
                WHERE activo = true
                  AND fecha < $1 - INTERVAL '90 days'
                GROUP BY paciente, telefono
            """, today)
            
            # Seguimientos pendientes
            pending_follow_ups = await conn.fetch("""
                SELECT 
                    a.paciente,
                    a.telefono,
                    mh.ultimo_seguimiento,
                    (CURRENT_DATE - mh.ultimo_seguimiento) as dias_pendiente
                FROM medical_history mh
                JOIN appointments a ON a.historial_id = mh.id
                WHERE mh.ultimo_seguimiento < $1 - INTERVAL '30 days'
                ORDER BY dias_pendiente DESC
                LIMIT 5
            """, today)
            
            # Profesionales con agenda libre hoy
            free_schedules = await conn.fetch("""
                SELECT 
                    p.nombre,
                    p.especialidad,
                    COUNT(a.id) as citas_programadas
                FROM profesionales p
                LEFT JOIN appointments a ON a.profesional_id = p.id 
                    AND a.fecha = $1
                WHERE p.activo = true
                GROUP BY p.id, p.nombre, p.especialidad
                ORDER BY citas_programadas ASC
            """, today)
            
            return {
                "fecha": today.isoformat(),
                "resumen": {
                    "total_pacientes_hoy": len(todays_appointments),
                    "pacientes_en_riesgo": len(risk_patients),
                    "seguimientos_pendientes": len(pending_follow_ups)
                },
                "citas_hoy": [
                    {
                        "hora": appt["hora"].strftime("%H:%M"),
                        "paciente": appt["paciente"],
                        "telefono": appt["telefono"],
                        "profesional": appt["profesional"],
                        "servicio": appt["servicio"],
                        "duracion": appt["duracion_minutos"] or 30
                    }
                    for appt in todays_appointments
                ],
                "pacientes_riesgo": [
                    {
                        "paciente": pat["paciente"],
                        "telefono": pat["telefono"],
                        "ultima_cita": pat["ultima_cita"].strftime("%Y-%m-%d") if pat["ultima_cita"] else "Desconocida",
                        "dias_ausente": (today - pat["ultima_cita"]).days if pat["ultima_cita"] else "Desconocido"
                    }
                    for pat in risk_patients
                ],
                "seguimientos_pendientes": [
                    {
                        "paciente": follow["paciente"],
                        "telefono": follow["telefono"],
                        "ultimo_seguimiento": follow["ultimo_seguimiento"].strftime("%Y-%m-%d"),
                        "dias_pendiente": follow["dias_pendiente"]
                    }
                    for follow in pending_follow_ups
                ],
                "profesionales_libres": [
                    {
                        "nombre": prof["nombre"],
                        "especialidad": prof["especialidad"],
                        "citas_programadas": prof["citas_programadas"]
                    }
                    for prof in free_schedules
                ]
            }
            
        finally:
            await self.db_pool.release(conn)
    
    async def _get_patients_schedule(self) -> Dict[str, Any]:
        """Obtiene el programa de pacientes general"""
        conn = await self.db_pool.acquire()
        try:
            # Próximas citas (próximos 7 días)
            next_appointments = await conn.fetch("""
                SELECT 
                    a.fecha,
                    a.hora,
                    a.paciente,
                    a.telefono,
                    a.estado,
                    p.nombre as profesional,
                    s.nombre as servicio
                FROM appointments a
                LEFT JOIN profesionales p ON p.id = a.profesional_id
                LEFT JOIN servicios_tratamientos s ON s.id = a.servicio_id
                WHERE a.fecha >= CURRENT_DATE
                  AND a.fecha < CURRENT_DATE + INTERVAL '7 days'
                  AND a.activo = true
                ORDER BY a.fecha, a.hora ASC
            """)
            
            return {
                "periodo": "Próximos 7 días",
                "total_citas": len(next_appointments),
                "citas": [
                    {
                        "fecha": appt["fecha"].strftime("%Y-%m-%d"),
                        "hora": appt["hora"].strftime("%H:%M"),
                        "paciente": appt["paciente"],
                        "telefono": appt["telefono"],
                        "profesional": appt["profesional"],
                        "servicio": appt["servicio"],
                        "estado": appt["estado"]
                    }
                    for appt in next_appointments
                ]
            }
            
        finally:
            await self.db_pool.release(conn)
    
    async def _get_weekly_overview(self) -> Dict[str, Any]:
        """Obtiene resumen semanal"""
        conn = await self.db_pool.acquire()
        try:
            # Esta semana
            week_start = datetime.now() - timedelta(days=datetime.now().weekday())
            
            weekly_stats = await conn.fetch("""
                SELECT 
                    fecha as dia,
                    COUNT(*) as total_citas
                FROM appointments 
                WHERE fecha >= $1
                  AND fecha < $1 + INTERVAL '7 days'
                  AND activo = true
                GROUP BY fecha
                ORDER BY dia ASC
            """, week_start)
            
            # Especialidades más solicitadas
            top_specialties = await conn.fetch("""
                SELECT 
                    s.nombre as especialidad,
                    COUNT(*) as total_citas
                FROM appointments a
                JOIN servicios_tratamientos s ON s.id = a.servicio_id
                WHERE a.fecha >= $1
                  AND a.fecha < $1 + INTERVAL '7 days'
                  AND a.activo = true
                GROUP BY s.nombre
                ORDER BY total_citas DESC
                LIMIT 5
            """, week_start)
            
            return {
                "periodo": f"Semana del {week_start.strftime('%Y-%m-%d')}",
                "dias_activos": len(weekly_stats),
                "estadisticas_diarias": [
                    {
                        "dia": stat["dia"].strftime("%Y-%m-%d"),
                        "citas": stat["total_citas"],
                        "pacientes_unicos": "N/A" # Removed from query, placeholder
                    }
                    for stat in weekly_stats
                ],
                "especialidades_top": [
                    {
                        "especialidad": spec["especialidad"],
                        "total_citas": spec["total_citas"]
                    }
                    for spec in top_specialties
                ]
            }
            
        finally:
            await self.db_pool.release(conn)
    
    async def _get_professional_stats(self) -> Dict[str, Any]:
        """Obtiene estadísticas de profesionales"""
        conn = await self.db_pool.acquire()
        try:
            # Top profesionales por citas
            top_professionals = await conn.fetch("""
                SELECT 
                    p.nombre,
                    p.especialidad,
                    COUNT(a.id) as total_citas,
                    COUNT(DISTINCT a.paciente) as pacientes_unicos
                FROM profesionales p
                LEFT JOIN appointments a ON a.profesional_id = p.id
                    AND a.fecha >= CURRENT_DATE - INTERVAL '30 days'
                    AND a.activo = true
                WHERE p.activo = true
                GROUP BY p.id, p.nombre, p.especialidad
                ORDER BY total_citas DESC
            """)
            
            return {
                "periodo": "Últimos 30 días",
                "total_profesionales": len(top_professionals),
                "ranking": [
                    {
                        "nombre": prof["nombre"],
                        "especialidad": prof["especialidad"],
                        "citas_realizadas": prof["total_citas"],
                        "pacientes_unicos": prof["pacientes_unicos"]
                    }
                    for prof in top_professionals
                ]
            }
            
        finally:
            await self.db_pool.release(conn)
    
    async def _get_follow_ups_pending(self) -> Dict[str, Any]:
        """Obtiene seguimientos pendientes"""
        conn = await self.db_pool.acquire()
        try:
            # Seguimientos que requieren atención
            pending = await conn.fetch("""
                SELECT 
                    a.paciente,
                    a.telefono,
                    mh.ultimo_seguimiento,
                    mh.diagnostico_principal,
                    (CURRENT_DATE - mh.ultimo_seguimiento) as dias_pendiente
                FROM medical_history mh
                JOIN appointments a ON a.historial_id = mh.id
                WHERE mh.ultimo_seguimiento < CURRENT_DATE - INTERVAL '30 days'
                ORDER BY dias_pendiente DESC
                LIMIT 10
            """)
            
            return {
                "total_pendientes": len(pending),
                "seguimientos": [
                    {
                        "paciente": follow["paciente"],
                        "telefono": follow["telefono"],
                        "diagnostico": follow["diagnostico_principal"],
                        "ultimo_seguimiento": follow["ultimo_seguimiento"].strftime("%Y-%m-%d"),
                        "dias_pendiente": follow["dias_pendiente"]
                    }
                    for follow in pending
                ]
            }
            
        finally:
            await self.db_pool.release(conn)
    
    async def _get_risk_patients(self) -> Dict[str, Any]:
        """Obtiene pacientes en riesgo"""
        conn = await self.db_pool.acquire()
        try:
            # Pacientes que no vienen hace tiempo
            risk = await conn.fetch("""
                SELECT 
                    DISTINCT paciente,
                    telefono,
                    MAX(fecha) as ultima_cita,
                    (CURRENT_DATE - MAX(fecha)) as dias_ausente
                FROM appointments
                WHERE activo = true
                  AND fecha < CURRENT_DATE - INTERVAL '90 days'
                GROUP BY paciente, telefono
                ORDER BY dias_ausente DESC
            """)
            
            return {
                "total_en_riesgo": len(risk),
                "pacientes": [
                    {
                        "paciente": pat["paciente"],
                        "telefono": pat["telefono"],
                        "ultima_cita": pat["ultima_cita"].strftime("%Y-%m-%d"),
                        "dias_ausente": pat["dias_ausente"],
                        "nivel_riesgo": "Alto" if pat["dias_ausente"] > 180 else "Medio"
                    }
                    for pat in risk
                ]
            }
            
        finally:
            await self.db_pool.release(conn)
    
    async def _get_general_medical_summary(self, query: str) -> Dict[str, Any]:
        """Resumen médico general basado en la consulta"""
        # Por ahora, retornar información general
        # En futuras versiones, usar RAG para consultas más específicas
        
        return {
            "tipo_consulta": "general",
            "consulta_original": query,
            "sugerencia": "Para consultas específicas, intenta con: 'pacientes hoy', 'notificaciones', 'seguimientos', 'estadísticas'",
            "fecha_consulta": datetime.now().isoformat()
        }
