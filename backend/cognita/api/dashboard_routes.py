from fastapi import APIRouter, HTTPException
from typing import Dict, Any

router = APIRouter()

@router.get("/organic-status")
async def get_organic_status() -> Dict[str, Any]:
    """
    Endpoint temporal para devolver el estado orgánico del sistema.
    Evita errores 404 en el frontend.
    """
    return {
        "heart": {"bpm": 70, "status": "normal"},
        "lungs": {"rate": 16, "status": "normal"},
        "brain": {"state": "idle", "brightness": 0.2},
        "nervous": {"status": "homeostasis"}
    }
