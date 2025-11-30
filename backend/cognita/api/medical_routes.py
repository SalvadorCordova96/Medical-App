from fastapi import APIRouter, HTTPException, Depends
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from cognita.database.database import get_db
from sqlalchemy import text

router = APIRouter()


@router.get("/patients/list")
async def get_patients_list(db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    """
    Obtiene la lista real de pacientes desde la base de datos.
    """
    try:
        # Consulta SQL directa para obtener pacientes reales
        query = text("SELECT id, nombre_completo, telefono, email FROM pacientes ORDER BY nombre_completo ASC")
        result = db.execute(query).fetchall()
        
        patients = []
        for row in result:
            # Separar nombre completo para mantener compatibilidad con el frontend por ahora
            partes = row.nombre_completo.split()
            nombre = partes[0] if partes else ""
            apellido_paterno = partes[1] if len(partes) > 1 else ""
            apellido_materno = " ".join(partes[2:]) if len(partes) > 2 else ""

            patients.append({
                "id": row.id,
                "nombre": nombre,
                "apellido_paterno": apellido_paterno,
                "apellido_materno": apellido_materno,
                "telefono": row.telefono,
                # Campos calculados simulados por ahora
                "total_citas": 0,
                "tiene_historial": False
            })
        return patients
    except Exception as e:
        print(f"Error getting patients: {e}")
        return []

@router.get("/config/services")
async def get_services_config(db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    """
    Obtiene la lista de servicios configurados para los dropdowns.
    """
    try:
        query = text("SELECT id, nombre, precio_base, duracion_minutos FROM servicios_tratamientos WHERE activo = TRUE ORDER BY nombre ASC")
        result = db.execute(query).fetchall()
        
        return [
            {
                "id": row.id,
                "label": row.nombre,
                "value": row.id,
                "precio": float(row.precio_base),
                "duracion": row.duracion_minutos
            }
            for row in result
        ]
    except Exception as e:
        print(f"Error getting services: {e}")
        return []

@router.get("/config/professionals")
async def get_professionals_config(db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    """
    Obtiene la lista de profesionales activos.
    """
    try:
        query = text("SELECT id, nombre, especialidad FROM profesionales WHERE activo = TRUE ORDER BY nombre ASC")
        result = db.execute(query).fetchall()
        
        return [
            {
                "id": row.id,
                "label": row.nombre,
                "value": row.id,
                "especialidad": row.especialidad
            }
            for row in result
        ]
    except Exception as e:
        print(f"Error getting professionals: {e}")
        return []

