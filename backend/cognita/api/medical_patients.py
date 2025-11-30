"""
Medical Patients API Endpoints - Lista Unificada de Pacientes
Endpoint especializado para Ventana de Listas
Combina datos de appointments + medical_history + sesiones
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
from pydantic import BaseModel
import logging
import psycopg2
from psycopg2.extras import RealDictCursor
from cognita.config.settings import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter(prefix="/api/v1/medical", tags=["Medical - Listas"])

class PatientListItem(BaseModel):
    """
    Datos de paciente para lista rápida
    """
    # Identificación
    paciente_nombre: str
    paciente_id: Optional[str] = None  # ID del paciente (si existe)
    historial_id: Optional[int] = None  # ID del historial (si existe)
    
    # Contacto
    telefono: Optional[str] = None
    
    # Citas y sesiones
    ultima_cita_fecha: Optional[str] = None
    proxima_cita_fecha: Optional[str] = None
    proxima_sesion_fecha: Optional[str] = None
    total_citas: int = 0
    total_sesiones: int = 0
    
    # Profesional
    profesional: Optional[str] = None
    
    # Estado
    tiene_historial: bool = False  # Para agrupar visualmente
    estado_cita: Optional[str] = None


def get_db_connection():
    """Obtiene conexión a PostgreSQL"""
    try:
        conn = psycopg2.connect(
            host=settings.POSTGRES_HOST,
            port=settings.POSTGRES_PORT,
            user=settings.POSTGRES_USER,
            password=settings.POSTGRES_PASSWORD,
            dbname=settings.POSTGRES_DB
        )
        return conn
    except Exception as e:
        logger.error(f"Error conectando a PostgreSQL: {e}")
        raise HTTPException(status_code=500, detail="Error de conexión a base de datos")


@router.get("/patients/list", response_model=List[PatientListItem])
async def get_patients_list(
    search: Optional[str] = Query(None, description="Búsqueda por nombre, teléfono, profesional"),
    order_by: Optional[str] = Query("nombre", description="Campo para ordenar"),
    order_dir: Optional[str] = Query("asc", description="Dirección: asc o desc"),
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0)
):
    """
    Lista unificada de pacientes con datos de appointments + historiales
    
    Agrupa automáticamente:
    - Pacientes con historial (tiene_historial = true)
    - Pacientes solo con citas (tiene_historial = false)
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        # Query complejo que combina appointments + medical_history
        # NOTA: En PostgreSQL usamos %s para parámetros, no ?
        query = """
        WITH patient_data AS (
            SELECT 
                -- Datos básicos del paciente
                COALESCE(a.paciente, mh.nombre_completo) as paciente_nombre,
                a.paciente_id,
                mh.id as historial_id,
                COALESCE(a.telefono, mh.telefono) as telefono,
                
                -- Citas y sesiones
                MAX(CASE WHEN a.fecha <= CURRENT_DATE THEN a.fecha END) as ultima_cita_fecha,
                MIN(CASE WHEN a.fecha > CURRENT_DATE THEN a.fecha END) as proxima_cita_fecha,
                (SELECT MIN(fecha_realizacion) 
                 FROM sesiones s 
                 JOIN appointments app ON s.appointment_id = app.id
                 WHERE app.paciente = COALESCE(a.paciente, mh.nombre_completo)
                 AND fecha_realizacion > CURRENT_DATE) as proxima_sesion_fecha,
                COUNT(DISTINCT a.id) as total_citas,
                COUNT(DISTINCT s.id) as total_sesiones,
                
                -- Profesional más reciente
                (SELECT profesional 
                 FROM appointments 
                 WHERE paciente = COALESCE(a.paciente, mh.nombre_completo)
                 ORDER BY fecha DESC 
                 LIMIT 1) as profesional,
                
                -- Estado
                CASE WHEN mh.id IS NOT NULL THEN TRUE ELSE FALSE END as tiene_historial,
                (SELECT estado 
                 FROM appointments 
                 WHERE paciente = COALESCE(a.paciente, mh.nombre_completo)
                 ORDER BY fecha DESC 
                 LIMIT 1) as estado_cita
                
            FROM appointments a
            FULL OUTER JOIN medical_history mh 
                ON a.paciente = mh.nombre_completo
            LEFT JOIN sesiones s ON s.appointment_id = a.id
            WHERE 1=1
        """
        
        params = []
        
        # ========== BÚSQUEDA EN TIEMPO REAL ==========
        if search:
            # Búsqueda sin acento y case-insensitive
            query += """
                AND (
                    COALESCE(a.paciente, mh.nombre_completo) ILIKE %s OR
                    COALESCE(a.telefono, mh.telefono) ILIKE %s OR
                    a.profesional ILIKE %s OR
                    CAST(mh.id AS TEXT) ILIKE %s
                )
            """
            search_pattern = f"%{search}%"
            params.extend([search_pattern, search_pattern, search_pattern, search_pattern])
        
        query += """
            GROUP BY 
                paciente_nombre, a.paciente_id, mh.id, 
                COALESCE(a.telefono, mh.telefono)
        )
        SELECT * FROM patient_data
        """
        
        # Ordenamiento
        allowed_order = ["nombre", "ultima_cita", "proxima_cita", "tiene_historial"]
        if order_by not in allowed_order:
            order_by = "nombre"
        
        order_column = {
            "nombre": "paciente_nombre",
            "ultima_cita": "ultima_cita_fecha",
            "proxima_cita": "proxima_cita_fecha",
            "tiene_historial": "tiene_historial"
        }.get(order_by, "paciente_nombre")
        
        direction = "DESC" if order_dir.lower() == "desc" else "ASC"
        query += f" ORDER BY {order_column} {direction}"
        
        # Paginación
        query += " LIMIT %s OFFSET %s"
        params.extend([limit, offset])
        
        cursor.execute(query, params)
        rows = cursor.fetchall()
        
        # Convertir a objetos Python
        results = []
        for row in rows:
            # RealDictCursor ya devuelve dicts
            # Convertir fechas a string si es necesario
            if row.get('ultima_cita_fecha'):
                row['ultima_cita_fecha'] = str(row['ultima_cita_fecha'])
            if row.get('proxima_cita_fecha'):
                row['proxima_cita_fecha'] = str(row['proxima_cita_fecha'])
            if row.get('proxima_sesion_fecha'):
                row['proxima_sesion_fecha'] = str(row['proxima_sesion_fecha'])
                
            results.append(row)
        
        cursor.close()
        conn.close()
        
        return results
        
    except Exception as e:
        logger.error(f"Error obteniendo lista de pacientes: {e}")
        raise HTTPException(500, str(e))