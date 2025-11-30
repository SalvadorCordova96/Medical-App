"""
Medical History API Endpoints
Endpoints para gestionar historiales clínicos de pacientes
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import psycopg2
from psycopg2.extras import RealDictCursor
import json
from datetime import datetime, date
from decimal import Decimal

from .medical_history_models import (
    MedicalHistoryCreate,
    MedicalHistoryUpdate,
    MedicalHistoryResponse,
    MedicalHistoryListResponse,
    MedicalHistoryStats
)

router = APIRouter(prefix="/api/v1/medical-history", tags=["Medical History"])


# ============================================================================
# DATABASE CONNECTION
# ============================================================================

def get_db_connection():
    """Obtener conexión a la base de datos PostgreSQL"""
    from cognita.config.settings import get_settings
    settings = get_settings()
    return psycopg2.connect(
        host=settings.POSTGRES_HOST,
        port=settings.POSTGRES_PORT,
        database=settings.POSTGRES_DB,
        user=settings.POSTGRES_USER,
        password=settings.POSTGRES_PASSWORD
    )


def convert_to_json_serializable(obj):
    """Convertir objetos a formato JSON serializable"""
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    if isinstance(obj, Decimal):
        return float(obj)
    return obj


# ============================================================================
# CREATE - Crear nuevo historial médico
# ============================================================================

@router.post("/histories", response_model=MedicalHistoryResponse, status_code=201)
async def create_medical_history(history: MedicalHistoryCreate):
    """
    Crear un nuevo historial médico completo
    """
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        # Convertir modelos Pydantic a dict para JSON
        antecedentes_hf = history.antecedentes_heredofamiliares.dict() if history.antecedentes_heredofamiliares else None
        antecedentes_pat = history.antecedentes_patologicos.dict() if history.antecedentes_patologicos else None
        antecedentes_nopat = history.antecedentes_no_patologicos.dict() if history.antecedentes_no_patologicos else None
        antecedentes_gineco = history.antecedentes_gineco_obstetricos.dict() if history.antecedentes_gineco_obstetricos else None
        
        query = """
            INSERT INTO medical_histories (
                paciente_nombre, edad, sexo, fecha_nacimiento,
                estado_civil, domicilio, escolaridad, ocupacion, religion, como_supo,
                alergias, alergias_descripcion, peso, talla, imc,
                telefono, correo,
                antecedentes_heredofamiliares, antecedentes_patologicos,
                antecedentes_no_patologicos, antecedentes_gineco_obstetricos,
                motivo_consulta, diagnostico, tratamiento,
                firma_paciente, firma_profesional
            ) VALUES (
                %(paciente_nombre)s, %(edad)s, %(sexo)s, %(fecha_nacimiento)s,
                %(estado_civil)s, %(domicilio)s, %(escolaridad)s, %(ocupacion)s, %(religion)s, %(como_supo)s,
                %(alergias)s, %(alergias_descripcion)s, %(peso)s, %(talla)s, %(imc)s,
                %(telefono)s, %(correo)s,
                %(antecedentes_heredofamiliares)s, %(antecedentes_patologicos)s,
                %(antecedentes_no_patologicos)s, %(antecedentes_gineco_obstetricos)s,
                %(motivo_consulta)s, %(diagnostico)s, %(tratamiento)s,
                %(firma_paciente)s, %(firma_profesional)s
            )
            RETURNING *
        """
        
        params = {
            **history.dict(exclude={
                'antecedentes_heredofamiliares',
                'antecedentes_patologicos',
                'antecedentes_no_patologicos',
                'antecedentes_gineco_obstetricos'
            }),
            'antecedentes_heredofamiliares': json.dumps(antecedentes_hf) if antecedentes_hf else None,
            'antecedentes_patologicos': json.dumps(antecedentes_pat) if antecedentes_pat else None,
            'antecedentes_no_patologicos': json.dumps(antecedentes_nopat) if antecedentes_nopat else None,
            'antecedentes_gineco_obstetricos': json.dumps(antecedentes_gineco) if antecedentes_gineco else None,
        }
        
        cur.execute(query, params)
        result = cur.fetchone()
        conn.commit()
        
        # Convertir fecha_nacimiento a string para el modelo de respuesta
        if result and 'fecha_nacimiento' in result and result['fecha_nacimiento']:
            result = dict(result)
            result['fecha_nacimiento'] = str(result['fecha_nacimiento'])
        
        return MedicalHistoryResponse(**result)
        
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error al crear historial: {str(e)}")
    finally:
        cur.close()
        conn.close()


# ============================================================================
# READ - Obtener historiales médicos
# ============================================================================

@router.get("/histories", response_model=MedicalHistoryListResponse)
async def get_medical_histories(
    page: int = Query(1, ge=1, description="Número de página"),
    page_size: int = Query(20, ge=1, le=100, description="Elementos por página"),
    search: Optional[str] = Query(None, description="Búsqueda por nombre de paciente"),
    sexo: Optional[str] = Query(None, pattern="^[MF]$", description="Filtrar por sexo"),
    con_alergias: Optional[bool] = Query(None, description="Filtrar pacientes con alergias")
):
    """
    Obtener listado de historiales médicos con paginación y filtros
    """
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        # Construir query dinámico con filtros
        where_clauses = []
        params = {}
        
        if search:
            where_clauses.append("paciente_nombre ILIKE %(search)s")
            params['search'] = f"%{search}%"
        
        if sexo:
            where_clauses.append("sexo = %(sexo)s")
            params['sexo'] = sexo
        
        if con_alergias is not None:
            where_clauses.append("alergias = %(con_alergias)s")
            params['con_alergias'] = con_alergias
        
        where_clause = " AND ".join(where_clauses) if where_clauses else "TRUE"
        
        # Contar total
        count_query = f"SELECT COUNT(*) as total FROM medical_histories WHERE {where_clause}"
        cur.execute(count_query, params)
        total = cur.fetchone()['total']
        
        # Obtener datos paginados
        offset = (page - 1) * page_size
        data_query = f"""
            SELECT * FROM medical_histories 
            WHERE {where_clause}
            ORDER BY fecha_elaboracion DESC
            LIMIT %(limit)s OFFSET %(offset)s
        """
        params['limit'] = page_size
        params['offset'] = offset
        
        cur.execute(data_query, params)
        items = cur.fetchall()
        
        # Convertir fecha_nacimiento a string para cada item
        items_converted = []
        for item in items:
            item_dict = dict(item)
            if 'fecha_nacimiento' in item_dict and item_dict['fecha_nacimiento']:
                item_dict['fecha_nacimiento'] = str(item_dict['fecha_nacimiento'])
            items_converted.append(item_dict)
        
        total_pages = (total + page_size - 1) // page_size
        
        return MedicalHistoryListResponse(
            items=[MedicalHistoryResponse(**item) for item in items_converted],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener historiales: {str(e)}")
    finally:
        cur.close()
        conn.close()


@router.get("/histories/{history_id}", response_model=MedicalHistoryResponse)
async def get_medical_history(history_id: int):
    """
    Obtener un historial médico específico por ID
    """
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        query = "SELECT * FROM medical_histories WHERE id = %s"
        cur.execute(query, (history_id,))
        result = cur.fetchone()
        
        if not result:
            raise HTTPException(status_code=404, detail="Historial no encontrado")
        
        # Convertir fecha_nacimiento a string
        result = dict(result)
        if 'fecha_nacimiento' in result and result['fecha_nacimiento']:
            result['fecha_nacimiento'] = str(result['fecha_nacimiento'])
        
        return MedicalHistoryResponse(**result)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener historial: {str(e)}")
    finally:
        cur.close()
        conn.close()


# ============================================================================
# UPDATE - Actualizar historial médico
# ============================================================================

@router.put("/histories/{history_id}", response_model=MedicalHistoryResponse)
async def update_medical_history(history_id: int, history: MedicalHistoryUpdate):
    """
    Actualizar un historial médico existente (actualización parcial)
    """
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        # Verificar que existe
        cur.execute("SELECT id FROM medical_histories WHERE id = %s", (history_id,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="Historial no encontrado")
        
        # Construir UPDATE dinámico solo con campos proporcionados
        update_fields = []
        params = {'id': history_id}
        
        for field, value in history.dict(exclude_unset=True).items():
            if field in ['antecedentes_heredofamiliares', 'antecedentes_patologicos', 
                        'antecedentes_no_patologicos', 'antecedentes_gineco_obstetricos']:
                if value:
                    update_fields.append(f"{field} = %({field})s")
                    params[field] = json.dumps(value.dict() if hasattr(value, 'dict') else value)
            else:
                update_fields.append(f"{field} = %({field})s")
                params[field] = value
        
        if not update_fields:
            raise HTTPException(status_code=400, detail="No hay campos para actualizar")
        
        query = f"""
            UPDATE medical_histories 
            SET {', '.join(update_fields)}
            WHERE id = %(id)s
            RETURNING *
        """
        
        cur.execute(query, params)
        result = cur.fetchone()
        conn.commit()
        
        # Convertir fecha_nacimiento a string para la respuesta
        result = dict(result)
        if 'fecha_nacimiento' in result and result['fecha_nacimiento']:
            result['fecha_nacimiento'] = str(result['fecha_nacimiento'])
        
        return MedicalHistoryResponse(**result)
        
    except HTTPException:
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error al actualizar historial: {str(e)}")
    finally:
        cur.close()
        conn.close()


# ============================================================================
# DELETE - Eliminar historial médico
# ============================================================================

@router.delete("/histories/{history_id}", status_code=204)
async def delete_medical_history(history_id: int):
    """
    Eliminar un historial médico
    """
    conn = get_db_connection()
    cur = conn.cursor()
    
    try:
        cur.execute("DELETE FROM medical_histories WHERE id = %s RETURNING id", (history_id,))
        deleted = cur.fetchone()
        
        if not deleted:
            raise HTTPException(status_code=404, detail="Historial no encontrado")
        
        conn.commit()
        return None
        
    except HTTPException:
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error al eliminar historial: {str(e)}")
    finally:
        cur.close()
        conn.close()


# ============================================================================
# STATISTICS - Estadísticas de historiales
# ============================================================================

@router.get("/stats", response_model=MedicalHistoryStats)
async def get_medical_history_stats():
    """
    Obtener estadísticas generales de historiales médicos
    """
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        query = "SELECT * FROM medical_histories_stats"
        cur.execute(query)
        stats = cur.fetchone()
        
        if not stats:
            # Si no hay datos, devolver estadísticas vacías
            return MedicalHistoryStats(
                total_historiales=0,
                historiales_hoy=0,
                historiales_mes=0,
                pacientes_con_alergias=0,
                promedio_edad=0.0,
                distribucion_sexo={'M': 0, 'F': 0}
            )
        
        return MedicalHistoryStats(
            total_historiales=stats['total_historiales'],
            historiales_hoy=stats['historiales_hoy'],
            historiales_mes=stats['historiales_mes'],
            pacientes_con_alergias=stats['pacientes_con_alergias'],
            promedio_edad=float(stats['promedio_edad']) if stats['promedio_edad'] else 0.0,
            distribucion_sexo={
                'M': stats['pacientes_masculinos'],
                'F': stats['pacientes_femeninos']
            }
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener estadísticas: {str(e)}")
    finally:
        cur.close()
        conn.close()


# ============================================================================
# SEARCH - Búsqueda avanzada
# ============================================================================

@router.get("/search/{patient_name}")
async def search_histories_by_patient(patient_name: str):
    """
    Buscar todos los historiales de un paciente por nombre
    """
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        query = """
            SELECT * FROM medical_histories 
            WHERE paciente_nombre ILIKE %s
            ORDER BY fecha_elaboracion DESC
        """
        cur.execute(query, (f"%{patient_name}%",))
        results = cur.fetchall()
        
        return [MedicalHistoryResponse(**item) for item in results]
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en búsqueda: {str(e)}")
    finally:
        cur.close()
        conn.close()
