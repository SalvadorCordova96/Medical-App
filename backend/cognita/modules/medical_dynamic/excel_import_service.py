import json
import logging
from typing import List, Dict, Any, Tuple
from datetime import datetime, timedelta, time, date
import anthropic
from dateutil import parser as dateutil_parser

from .models import CustomTag, CustomEventCreate
from cognita.config.settings import settings

logger = logging.getLogger(__name__)


class ExcelImportService:
    """
    Servicio para importar datos de Excel con inteligencia LLM
    
    Estrategia:
    1. Intenta parseo tradicional (rápido, gratis)
    2. Si falla, usa Claude Haiku 3 (inteligente, flexible)
    3. Valida datos finales antes de retornar
    """
    
    def __init__(self):
        self.anthropic_client = None
        if settings.ANTHROPIC_API_KEY:
            self.anthropic_client = anthropic.Anthropic(
                api_key=settings.ANTHROPIC_API_KEY
            )
    
    def _excel_serial_to_date(self, serial: float) -> date:
        """
        Convierte número serial de Excel a date.
        Excel epoch: 1899-12-30 (Excel leap year bug handled by using 1899-12-30).
        """
        try:
            base = datetime(1899, 12, 30)
            dt = base + timedelta(days=float(serial))
            return dt.date()
        except Exception:
            raise ValueError(f"Serial Excel inválido: {serial}")

    def _normalize_date(self, value) -> str:
        """
        Normaliza diferentes representaciones de fecha a 'YYYY-MM-DD'
        Acepta:
          - objetos date/datetime
          - números seriales de Excel
          - strings en formatos comunes: 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD', etc.
        """
        if value is None:
            raise ValueError("Fecha vacía")

        # Si ya es date/datetime
        if isinstance(value, datetime):
            return value.date().isoformat()
        if isinstance(value, date):
            return value.isoformat()

        # Si es número (Excel serial)
        if isinstance(value, (int, float)):
            dt = self._excel_serial_to_date(value)
            return dt.isoformat()

        # Si es string: intentar parseos comunes y fallback a dateutil
        s = str(value).strip()
        # Intentar ISO primero
        try:
            dt = datetime.strptime(s, "%Y-%m-%d")
            return dt.date().isoformat()
        except:
            pass

        # Intentar DD/MM/YYYY y variantes:
        for fmt in ("%d/%m/%Y", "%d-%m-%Y", "%Y/%m/%d", "%m/%d/%Y", "%d.%m.%Y"):
            try:
                dt = datetime.strptime(s, fmt)
                return dt.date().isoformat()
            except:
                continue

        # Fallback robusto con dateutil
        try:
            dt = dateutil_parser.parse(s, dayfirst=True, yearfirst=False)
            return dt.date().isoformat()
        except Exception as e:
            raise ValueError(f"Formato de fecha no reconocido: '{s}' ({e})")

    def _normalize_time(self, value) -> str:
        """
        Normaliza tiempo a 'HH:MM' (24h).
        Acepta:
          - objetos time/datetime
          - strings 'HH:MM', 'HH:MM:SS', '9:00 AM', etc.
          - números (no recomendado)
        """
        if value is None:
            raise ValueError("Hora vacía")

        if isinstance(value, time):
            return value.strftime("%H:%M")
        if isinstance(value, datetime):
            return value.time().strftime("%H:%M")

        s = str(value).strip()

        # Si ya es HH:MM:SS o HH:MM
        for fmt in ("%H:%M:%S", "%H:%M"):
            try:
                dt = datetime.strptime(s, fmt)
                return dt.time().strftime("%H:%M")
            except:
                pass

        # Intentar AM/PM
        try:
            dt = dateutil_parser.parse(s)
            return dt.time().strftime("%H:%M")
        except Exception:
            raise ValueError(f"Formato de hora no reconocido: '{s}'")

    async def import_data(
        self, 
        raw_data: List[Dict[str, Any]], 
        tag: CustomTag
    ) -> Dict[str, Any]:
        """
        Importa datos de Excel, usando parseo tradicional o LLM según sea necesario
        """
        logger.info(f"📥 Iniciando importación de {len(raw_data)} filas para tag '{tag.name}'")
        
        # Paso 1: Intentar parseo tradicional
        try:
            parsed_data = self._parse_traditional(raw_data, tag)
            logger.info("✅ Parseo tradicional exitoso")
            
            return {
                "success": True,
                "method": "traditional",
                "data": parsed_data,
                "imported": len(parsed_data),
                "failed": 0,
                "errors": []
            }
        except Exception as e:
            logger.warning(f"⚠️ Parseo tradicional falló: {e}")
        
        # Paso 2: Fallback a LLM
        if not self.anthropic_client:
            return {
                "success": False,
                "method": "none",
                "data": [],
                "imported": 0,
                "failed": len(raw_data),
                "errors": [{"message": "LLM no disponible y parseo tradicional falló"}]
            }
        
        try:
            result = await self._parse_with_llm(raw_data, tag)
            logger.info(f"✅ Parseo LLM exitoso: {result['imported']} filas")
            return result
        except Exception as e:
            logger.error(f"❌ Error en parseo LLM: {e}")
            return {
                "success": False,
                "method": "llm",
                "data": [],
                "imported": 0,
                "failed": len(raw_data),
                "errors": [{"message": f"Error en LLM: {str(e)}"}]
            }
    
    def _parse_traditional(
        self, 
        raw_data: List[Dict[str, Any]], 
        tag: CustomTag
    ) -> List[Dict[str, Any]]:
        """
        Parseo tradicional: asume que los datos ya están en formato correcto
        
        Lanza excepción si encuentra algún problema
        """
        parsed = []
        
        for i, row in enumerate(raw_data):
            try:
                if 'fecha' not in row or 'hora' not in row:
                    raise ValueError(f"Fila {i+1}: Faltan campos requeridos 'fecha' o 'hora'")
                
                # Normalizar fecha y hora con funciones tolerantes
                fecha_norm = self._normalize_date(row['fecha'])
                hora_norm = self._normalize_time(row['hora'])
                
                # duración opcional
                duracion = int(row.get('duracion', 30))
                
                # Construir data con campos personalizados
                data = {}
                for field in tag.fields:
                    # Si el Excel vino con headers de nombre en lugar de 'id', podrías admitir lookup por name
                    value = None
                    if field.id in row:
                        value = row[field.id]
                    elif field.name in row:  # fallback por nombre de columna
                        value = row[field.name]

                    if value is None:
                        if field.required:
                            raise ValueError(f"Fila {i+1}: Falta campo requerido '{field.name}'")
                    else:
                        # Para campos tipo date dentro de data, si type == 'date' normalizar:
                        if field.type == 'date':
                            data[field.id] = self._normalize_date(value)
                        elif field.type == 'number':
                            data[field.id] = float(value)
                        else:
                            data[field.id] = value
                
                parsed.append({
                    "fecha": fecha_norm,
                    "hora": hora_norm,
                    "duracion": duracion,
                    "data": data
                })
                
            except Exception as e:
                # Acumular errores por fila en lugar de abortar todo
                raise ValueError(f"Error en fila {i+1}: {str(e)}")
        
        return parsed
    
    async def _parse_with_llm(
        self, 
        raw_data: List[Dict[str, Any]], 
        tag: CustomTag
    ) -> Dict[str, Any]:
        """
        Parseo inteligente usando Claude Haiku 3
        
        El LLM entiende formatos variados y los normaliza
        """
        # Construir schema para el LLM
        schema_description = self._build_schema_description(tag)
        
        # Limitar datos para no exceder tokens (máximo 50 filas por llamada)
        batch_size = 50
        all_parsed = []
        all_errors = []
        
        for batch_start in range(0, len(raw_data), batch_size):
            batch = raw_data[batch_start:batch_start + batch_size]
            
            prompt = self._build_llm_prompt(batch, schema_description, batch_start)
            
            try:
                response = self.anthropic_client.messages.create(
                    model="claude-3-haiku-20240307",
                    max_tokens=4096,
                    temperature=0,  # Determinístico para parseo
                    messages=[{
                        "role": "user",
                        "content": prompt
                    }]
                )
                
                # Extraer JSON de la respuesta
                content = response.content[0].text
                result = json.loads(content)
                
                all_parsed.extend(result.get("data", []))
                all_errors.extend(result.get("errors", []))
                
            except Exception as e:
                logger.error(f"Error procesando batch {batch_start}: {e}")
                all_errors.append({
                    "batch": batch_start,
                    "message": f"Error procesando lote: {str(e)}"
                })
        
        return {
            "success": len(all_parsed) > 0,
            "method": "llm",
            "data": all_parsed,
            "imported": len(all_parsed),
            "failed": len(all_errors),
            "errors": all_errors
        }
    
    def _build_schema_description(self, tag: CustomTag) -> str:
        """Construye descripción del schema para el LLM"""
        fields_desc = []
        for field in tag.fields:
            req = "REQUERIDO" if field.required else "opcional"
            fields_desc.append(f"  - {field.id} ({field.type}): {field.name} [{req}]")
        
        return f"""
Etiqueta: {tag.name}
Campos estándar:
  - fecha (date): Fecha del evento [REQUERIDO] - formato YYYY-MM-DD
  - hora (time): Hora del evento [REQUERIDO] - formato HH:MM (24h)
  - duracion (number): Duración en minutos [opcional, default: 30]

Campos personalizados:
{chr(10).join(fields_desc)}
"""
    
    def _build_llm_prompt(
        self, 
        data: List[Dict[str, Any]], 
        schema: str,
        batch_offset: int = 0
    ) -> str:
        """Construye el prompt para Claude"""
        return f"""Eres un asistente de formateo de datos médicos. Tu tarea es convertir datos de Excel a un formato específico.

DATOS CRUDOS (filas {batch_offset + 1} a {batch_offset + len(data)}):
```json
{json.dumps(data, indent=2, ensure_ascii=False)}
```

SCHEMA OBJETIVO:
{schema}

INSTRUCCIONES:
1. Convierte TODAS las fechas a formato YYYY-MM-DD
2. Convierte TODAS las horas a formato HH:MM (24 horas)
3. Duración debe ser número entero en minutos (default 30 si no existe)
4. IMPORTANTE: Estructura del JSON de salida:
   - Los campos 'fecha', 'hora', 'duracion' van en la raíz.
   - TODOS los demás campos del schema (paciente, profesional, motivo, monto, etc.) DEBEN ir dentro de un objeto anidado llamado "data".

EJEMPLO DE SALIDA CORRECTA:
{{
  "data": [
    {{
      "fecha": "2025-11-25",
      "hora": "09:00",
      "duracion": 30,
      "data": {{
        "paciente": "Juan Perez",
        "profesional": "Dr. House",
        "motivo": "Consulta general",
        "monto": 500
      }}
    }}
  ],
  "errors": []
}}

RETORNA ÚNICAMENTE JSON VÁLIDO con esta estructura exacta. Sin texto adicional."""


# Singleton instance
excel_import_service = ExcelImportService()
