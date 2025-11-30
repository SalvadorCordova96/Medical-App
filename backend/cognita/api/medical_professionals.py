"""
Endpoints para gestión de Profesionales de Salud
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
import psycopg2
from psycopg2.extras import RealDictCursor
from pydantic import BaseModel
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/medical", tags=["Medical - Profesionales"])


# ========== MODELOS PYDANTIC ==========

class ProfesionalCreate(BaseModel):
    """Datos para crear un profesional"""
    nombre: str
    especialidad: Optional[str] = None
    email: Optional[str] = None
    telefono: Optional[str] = None


class ProfesionalUpdate(BaseModel):
    """Datos para actualizar un profesional (todos opcionales)"""
    nombre: Optional[str] = None
    especialidad: Optional[str] = None
    email: Optional[str] = None
    telefono: Optional[str] = None
    activo: Optional[bool] = None


class Profesional(BaseModel):
    """Profesional completo con ID"""
    id: int
    nombre: str
    especialidad: Optional[str]
    email: Optional[str]
    telefono: Optional[str]
    activo: bool
    created_at: str
    updated_at: str


# ========== HELPER: CONEXIÓN DB ==========

def get_db_connection():
    """Obtener conexión a SQLite (Entorno de Pruebas)"""
    import sqlite3
    import os
    
    # Buscar la DB en el directorio backend (padre de cognita/api)
    # Ajustar ruta según estructura: backend/cognita/api -> backend/test_medical.db
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    db_path = os.path.join(base_dir, 'test_medical.db')
    
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row  # Para acceder por nombre de columna
    return conn


# ========== ENDPOINTS CRUD ==========

@router.get("/profesionales", response_model=List[Profesional])
async def get_profesionales(
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    search: Optional[str] = Query(None, description="Buscar por nombre"),
    activo: Optional[bool] = Query(None, description="Filtrar por activos/inactivos")
):
    """
    Obtiene lista de profesionales con paginación
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        query = "SELECT * FROM profesionales WHERE 1=1"
        params = []
        
        if search:
            query += " AND nombre LIKE ?"
            params.append(f"%{search}%")
        
        if activo is not None:
            query += " AND activo = ?"
            params.append(1 if activo else 0)
        
        query += " ORDER BY nombre LIMIT ? OFFSET ?"
        params.extend([limit, offset])
        
        cursor.execute(query, params)
        rows = cursor.fetchall()
        
        # Convertir sqlite3.Row a dict
        profesionales = [dict(row) for row in rows]
        
        cursor.close()
        conn.close()
        
        return profesionales
        
    except Exception as e:
        logger.error(f"Error obteniendo profesionales: {e}")
        raise HTTPException(500, str(e))


@router.post("/profesionales", response_model=Profesional, status_code=201)
async def create_profesional(profesional: ProfesionalCreate):
    """
    Crea un nuevo profesional
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute(
            """
            INSERT INTO profesionales (nombre, especialidad, email, telefono)
            VALUES (?, ?, ?, ?)
            """,
            (profesional.nombre, profesional.especialidad, profesional.email, profesional.telefono)
        )
        
        new_id = cursor.lastrowid
        conn.commit()
        
        # Obtener el creado
        cursor.execute("SELECT * FROM profesionales WHERE id = ?", (new_id,))
        nuevo = dict(cursor.fetchone())
        
        cursor.close()
        conn.close()
        
        return nuevo
        
    except Exception as e:
        logger.error(f"Error creando profesional: {e}")
        raise HTTPException(500, str(e))


@router.put("/profesionales/{id}", response_model=Profesional)
async def update_profesional(id: int, profesional: ProfesionalUpdate):
    """
    Actualiza un profesional existente
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Construir query dinámica solo con campos enviados
        updates = []
        params = []
        
        if profesional.nombre is not None:
            updates.append("nombre = ?")
            params.append(profesional.nombre)
        if profesional.especialidad is not None:
            updates.append("especialidad = ?")
            params.append(profesional.especialidad)
        if profesional.email is not None:
            updates.append("email = ?")
            params.append(profesional.email)
        if profesional.telefono is not None:
            updates.append("telefono = ?")
            params.append(profesional.telefono)
        if profesional.activo is not None:
            updates.append("activo = ?")
            params.append(1 if profesional.activo else 0)
        
        if not updates:
            raise HTTPException(400, "No se proporcionaron campos para actualizar")
        
        updates.append("updated_at = CURRENT_TIMESTAMP")
        params.append(id)
        
        query = f"UPDATE profesionales SET {', '.join(updates)} WHERE id = ?"
        
        cursor.execute(query, params)
        
        if cursor.rowcount == 0:
            conn.close()
            raise HTTPException(404, "Profesional no encontrado")
            
        conn.commit()
        
        # Obtener actualizado
        cursor.execute("SELECT * FROM profesionales WHERE id = ?", (id,))
        updated = dict(cursor.fetchone())
        
        cursor.close()
        conn.close()
        
        return updated
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error actualizando profesional: {e}")
        raise HTTPException(500, str(e))


@router.delete("/profesionales/{id}")
async def delete_profesional(id: int):
    """
    Marca un profesional como inactivo (soft delete)
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute(
            "UPDATE profesionales SET activo = 0 WHERE id = ?",
            (id,)
        )
        
        if cursor.rowcount == 0:
            conn.close()
            raise HTTPException(404, "Profesional no encontrado")
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return {"success": True, "message": f"Profesional {id} marcado como inactivo"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando profesional: {e}")
        raise HTTPException(500, str(e))


@router.get("/profesionales/autocomplete")
async def get_profesionales_autocomplete(
    search: Optional[str] = Query(None)
):
    """
    Autocomplete para profesionales (solo activos)
    Retorna: [{ id: int, label: string }]
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        query = """
            SELECT id, nombre as label
            FROM profesionales
            WHERE activo = 1
        """
        params = []
        
        if search:
            query += " AND nombre LIKE ?"
            params.append(f"%{search}%")
        
        query += " ORDER BY nombre LIMIT 20"
        
        cursor.execute(query, params)
        rows = cursor.fetchall()
        
        results = [dict(row) for row in rows]
        
        cursor.close()
        conn.close()
        
        return results
        
    except Exception as e:
        logger.error(f"Error en autocomplete profesionales: {e}")
        raise HTTPException(500, str(e))