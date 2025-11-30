"""
Medical Dynamic API Router
Endpoints para gestión dinámica de etiquetas y eventos médicos
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from typing import List, Dict
import logging
import io
from openpyxl import Workbook

from .models import CustomTagCreate, CustomTag, CustomEventCreate, CustomEvent
from .service import MedicalDynamicService
from .excel_import_service import excel_import_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/medical/dynamic", tags=["Medical Dynamic"])

# ==================== TAG ENDPOINTS ====================

@router.post("/tags", response_model=CustomTag, status_code=201)
async def create_tag(tag: CustomTagCreate):
    """
    Crea una nueva etiqueta personalizada y su tabla dinámica
    
    Body ejemplo:
    ```json
    {
      "name": "Fisioterapia",
      "color": "#3B82F6",
      "fields": [
        {"id": "tipo", "name": "Tipo", "type": "text", "required": true},
        {"id": "zona", "name": "Zona", "type": "text", "required": false}
      ]
    }
    ```
    """
    try:
        result = MedicalDynamicService.create_tag(tag)
        logger.info(f"✅ Etiqueta creada: {result.name} (tabla: {result.table_name})")
        return result
    except Exception as e:
        logger.error(f"Error creando etiqueta: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tags", response_model=List[CustomTag])
async def get_tags():
    """
    Obtiene todas las etiquetas personalizadas
    """
    try:
        tags = MedicalDynamicService.get_tags()
        return tags
    except Exception as e:
        logger.error(f"Error obteniendo etiquetas: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/tags/{tag_id}")
async def delete_tag(tag_id: str):
    """
    Elimina una etiqueta y su tabla dinámica
    """
    try:
        success = MedicalDynamicService.delete_tag(tag_id)
        if not success:
            raise HTTPException(status_code=404, detail="Etiqueta no encontrada")
        
        logger.info(f"✅ Etiqueta eliminada: {tag_id}")
        return {"success": True, "message": f"Etiqueta {tag_id} eliminada"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando etiqueta: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/tags/{tag_id}", response_model=CustomTag)
async def update_tag(tag_id: str, tag: CustomTagCreate):
    """
    Actualiza una etiqueta existente (nombre, color, campos)
    
    Permite agregar o quitar campos personalizados.
    Los eventos existentes mantienen sus datos en JSONB,
    por lo que no se pierden al modificar los campos.
    
    Body ejemplo:
    ```json
    {
      "name": "Fisioterapia Actualizada",
      "color": "#8B5CF6",
      "fields": [
        {"id": "tipo", "name": "Tipo", "type": "text", "required": true},
        {"id": "zona", "name": "Zona Afectada", "type": "text", "required": false},
        {"id": "intensidad", "name": "Intensidad", "type": "select", "options": ["Baja", "Media", "Alta"]}
      ]
    }
    ```
    """
    try:
        result = MedicalDynamicService.update_tag(tag_id, tag)
        logger.info(f"✅ Etiqueta actualizada: {tag_id}")
        return result
    except Exception as e:
        logger.error(f"Error actualizando etiqueta: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tags/{tag_id}/template")
async def download_template(tag_id: str):
    """
    Descarga una plantilla Excel con las columnas de la etiqueta
    
    Genera un archivo .xlsx con:
    - Columnas estándar: fecha, hora, duracion
    - Columnas personalizadas basadas en los campos de la etiqueta
    """
    try:
        # Obtener la etiqueta para conocer sus campos
        tags = MedicalDynamicService.get_tags()
        tag = next((t for t in tags if t.id == tag_id), None)
        
        if not tag:
            raise HTTPException(status_code=404, detail=f"Etiqueta {tag_id} no encontrada")
        
        # Crear libro de Excel
        wb = Workbook()
        ws = wb.active
        ws.title = "Plantilla"
        
        # Definir cabeceras
        headers = ['fecha', 'hora', 'duracion']
        
        # Agregar campos personalizados
        for field in tag.fields:
            headers.append(field.id)
        
        # Escribir cabeceras en la primera fila
        ws.append(headers)
        
        # Agregar fila de ejemplo
        example_row = ['2025-11-25', '09:00', 30] + ['' for _ in tag.fields]
        ws.append(example_row)
        
        # Guardar en memoria
        excel_file = io.BytesIO()
        wb.save(excel_file)
        excel_file.seek(0)
        
        # Nombre del archivo
        filename = f"plantilla_{tag.name.lower().replace(' ', '_')}.xlsx"
        
        logger.info(f"✅ Plantilla Excel generada para etiqueta: {tag.name}")
        
        # Retornar como descarga con headers explícitos
        from fastapi.responses import Response
        
        return Response(
            content=excel_file.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "Cache-Control": "no-cache"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generando plantilla Excel: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/tags/{tag_id}/import-smart")
async def smart_import(tag_id: str, data: List[Dict]):
    """
    Importación inteligente de datos Excel con LLM
    
    Intenta parseo tradicional primero, usa Claude Haiku 3 como fallback
    
    Body ejemplo:
    ```json
    [
      {"fecha": "25/11/2025", "hora": "9:00 AM", "paciente": "Juan"},
      {"fecha": "2025-11-26", "hora": "14:30", "paciente": "María"},
      ...
    ]
    ```
    
    Response:
    ```json
    {
      "success": true,
      "method": "llm",
      "imported": 45,
      "failed": 2,
      "errors": [...]
    }
    ```
    """
    try:
        # Obtener la etiqueta para conocer el schema
        tags = MedicalDynamicService.get_tags()
        tag = next((t for t in tags if t.id == tag_id), None)
        
        if not tag:
            raise HTTPException(status_code=404, detail=f"Etiqueta {tag_id} no encontrada")
        
        # Procesar importación con el servicio
        result = await excel_import_service.import_data(data, tag)
        
        # Si hubo datos exitosos, crearlos en la DB
        if result["success"] and result["data"]:
            created_events = []
            for event_data in result["data"]:
                try:
                    created = MedicalDynamicService.create_event(tag_id, CustomEventCreate(**event_data))
                    created_events.append(created)
                except Exception as e:
                    logger.error(f"Error creando evento: {e}")
                    result["errors"].append({"message": f"Error al guardar: {str(e)}"})
                    result["failed"] += 1
                    result["imported"] -= 1
            
            logger.info(f"✅ Importación completada: {result['imported']} eventos creados usando método '{result['method']}'")
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error en importación inteligente: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== EVENT ENDPOINTS ====================

@router.post("/tags/{tag_id}/events", status_code=201)
async def create_event(tag_id: str, event: CustomEventCreate):
    """
    Crea un nuevo evento para una etiqueta específica
    
    Body ejemplo:
    ```json
    {
      "fecha": "2025-11-25",
      "hora": "10:00:00",
      "duracion": 60,
      "data": {
        "tipo": "Rehabilitación",
        "zona": "Rodilla"
      }
    }
    ```
    """
    try:
        result = MedicalDynamicService.create_event(tag_id, event)
        logger.info(f"✅ Evento creado para etiqueta {tag_id}: ID={result.id}")
        
        # si es Pydantic model, convertir y renombrar
        try:
            d = result.dict()
        except Exception:
            d = dict(result)
        if 'tag_id' in d:
            d['tagId'] = d.pop('tag_id')
        if 'created_at' in d:
            d['createdAt'] = d.pop('created_at')
        return d
    except Exception as e:
        logger.error(f"Error creando evento: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tags/{tag_id}/events")
async def get_events(tag_id: str):
    """
    Retorna lista de eventos en JSON con keys en camelCase
    para facilitar uso en frontend JS (tagId, createdAt, etc.)
    """
    try:
        events = MedicalDynamicService.get_events(tag_id)
        # Transformar cada Pydantic model (o dict) a dict y renombrar keys
        out = []
        for e in events:
            # Si es Pydantic model
            try:
                d = e.dict()
            except Exception:
                # si ya es dict
                d = dict(e)
            # Normalizar keys a camelCase esperadas por frontend
            if 'tag_id' in d:
                d['tagId'] = d.pop('tag_id')
            if 'created_at' in d:
                d['createdAt'] = d.pop('created_at')
            # fecha/hora ya strings; mantenerlos
            out.append(d)
        return out
    except Exception as e:
        logger.error(f"Error obteniendo eventos: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/tags/{tag_id}/events/{event_id}")
async def update_event(tag_id: str, event_id: int, event: CustomEventCreate):
    """
    Actualiza un evento existente
    """
    try:
        result = MedicalDynamicService.update_event(tag_id, event_id, event)
        logger.info(f"✅ Evento actualizado: {event_id}")
        
        # si es Pydantic model, convertir y renombrar
        try:
            d = result.dict()
        except Exception:
            d = dict(result)
        if 'tag_id' in d:
            d['tagId'] = d.pop('tag_id')
        if 'created_at' in d:
            d['createdAt'] = d.pop('created_at')
        return d
    except Exception as e:
        logger.error(f"Error actualizando evento: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/tags/{tag_id}/events/{event_id}")
async def delete_event(tag_id: str, event_id: int):
    """
    Elimina un evento
    """
    try:
        success = MedicalDynamicService.delete_event(tag_id, event_id)
        if not success:
            raise HTTPException(status_code=404, detail="Evento no encontrado")
        
        logger.info(f"✅ Evento eliminado: {event_id}")
        return {"success": True, "message": f"Evento {event_id} eliminado"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando evento: {e}")
        raise HTTPException(status_code=500, detail=str(e))
