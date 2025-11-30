"""
Script de seed para crear la etiqueta "Nueva Cita" por defecto
Esta etiqueta reemplaza el sistema anterior de appointments
"""

import psycopg2
from psycopg2.extras import Json
import logging
import sys
from pathlib import Path

# Añadir directorio cognita al path
sys.path.append(str(Path(__file__).resolve().parent.parent))

from cognita.config.settings import get_settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

settings = get_settings()

DEFAULT_TAG_ID = "default-appointment"
DEFAULT_TAG_NAME = "Nueva Cita"
DEFAULT_TAG_COLOR = "#10B981"  # Emerald-500
DEFAULT_TAG_FIELDS = [
    {"id": "paciente", "name": "Paciente", "type": "text", "required": True},
    {"id": "profesional", "name": "Profesional", "type": "text", "required": True},
    {"id": "motivo", "name": "Motivo", "type": "text", "required": True},
    {"id": "telefono", "name": "Teléfono", "type": "text", "required": False},
    {"id": "monto", "name": "Monto", "type": "number", "required": False}
]

def seed_default_tag():
    """Crea la etiqueta 'Nueva Cita' si no existe"""
    try:
        conn = psycopg2.connect(
            host=settings.POSTGRES_HOST,
            port=settings.POSTGRES_PORT,
            user=settings.POSTGRES_USER,
            password=settings.POSTGRES_PASSWORD,
            dbname=settings.POSTGRES_DB
        )
        cursor = conn.cursor()
        
        # Verificar si ya existe
        cursor.execute("SELECT id FROM medical_tags WHERE id = %s", (DEFAULT_TAG_ID,))
        if cursor.fetchone():
            logger.info(f"✓ Etiqueta '{DEFAULT_TAG_NAME}' ya existe, omitiendo...")
            conn.close()
            return
        
        logger.info(f"Creando etiqueta por defecto: '{DEFAULT_TAG_NAME}'...")
        
        table_name = f"medical_events_{DEFAULT_TAG_ID.replace('-', '_')}"
        
        # 1. Insertar en medical_tags
        cursor.execute("""
            INSERT INTO medical_tags (id, name, color, fields, table_name)
            VALUES (%s, %s, %s, %s, %s)
        """, (DEFAULT_TAG_ID, DEFAULT_TAG_NAME, DEFAULT_TAG_COLOR, Json(DEFAULT_TAG_FIELDS), table_name))
        
        # 2. Crear tabla dinámica
        create_table_sql = f"""
            CREATE TABLE {table_name} (
                id SERIAL PRIMARY KEY,
                fecha DATE NOT NULL,
                hora TIME NOT NULL,
                duracion INTEGER NOT NULL,
                data JSONB NOT NULL DEFAULT '{{}}'::jsonb,
                created_at TIMESTAMP DEFAULT NOW()
            )
        """
        cursor.execute(create_table_sql)
        
        conn.commit()
        logger.info(f"✅ Etiqueta '{DEFAULT_TAG_NAME}' creada exitosamente")
        logger.info(f"   Tabla: {table_name}")
        
        conn.close()
        
    except Exception as e:
        logger.error(f"❌ Error creando etiqueta por defecto: {e}")
        raise

if __name__ == "__main__":
    seed_default_tag()
