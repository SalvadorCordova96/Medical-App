"""
Endpoint ligero para obtener conteo de notificaciones sin ejecutar LLM
"""
from fastapi import APIRouter
from typing import Dict
import asyncpg
from cognita.config.settings import get_settings
from datetime import date

router = APIRouter()

@router.get("/notifications/count")
async def get_notification_count() -> Dict[str, int]:
    """
    Obtiene un conteo rápido de notificaciones sin ejecutar el LLM.
    
    Esto evita llamadas costosas a Anthropic al cargar la página.
    Solo cuenta registros en la base de datos.
    """
    settings = get_settings()
    
    try:
        conn = await asyncpg.connect(
            user=settings.POSTGRES_USER,
            password=settings.POSTGRES_PASSWORD,
            database=settings.POSTGRES_DB,
            host=settings.POSTGRES_HOST,
            port=settings.POSTGRES_PORT
        )
        
        try:
            today = date.today()
            
            # Contar pacientes con citas hoy
            patients_today = await conn.fetchval("""
                SELECT COUNT(DISTINCT paciente)
                FROM appointments
                WHERE fecha = $1 AND activo = true
            """, today)
            
            # Contar seguimientos pendientes (últimas 2 semanas)
            pending_followups = await conn.fetchval("""
                SELECT COUNT(*)
                FROM appointments
                WHERE fecha >= CURRENT_DATE - INTERVAL '14 days'
                  AND fecha < CURRENT_DATE
                  AND estado = 'completada'
                  AND activo = true
            """)
            
            # Contar pacientes en riesgo (no vienen hace más de 30 días)
            risk_patients = await conn.fetchval("""
                SELECT COUNT(DISTINCT paciente)
                FROM appointments
                WHERE fecha < CURRENT_DATE - INTERVAL '30 days'
                  AND activo = true
            """)
            
            total_alerts = (pending_followups or 0) + (risk_patients or 0)
            
            return {
                "total_alerts": total_alerts,
                "patients_today": patients_today or 0,
                "pending_followups": pending_followups or 0,
                "risk_patients": risk_patients or 0
            }
            
        finally:
            await conn.close()
            
    except Exception as e:
        # En caso de error, retornar ceros
        return {
            "total_alerts": 0,
            "patients_today": 0,
            "pending_followups": 0,
            "risk_patients": 0
        }
