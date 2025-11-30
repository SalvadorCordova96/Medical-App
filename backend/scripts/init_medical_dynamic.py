"""
Script de inicialización para el módulo de Medical Dynamic
Crea la tabla maestra medical_tags
"""

import psycopg2
import logging
import sys
from pathlib import Path

# Añadir directorio cognita al path
sys.path.append(str(Path(__file__).resolve().parent.parent))

from cognita.config.settings import get_settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

settings = get_settings()

def init_medical_dynamic_db():
    """Inicializa la tabla medical_tags"""
    try:
        conn = psycopg2.connect(
            host=settings.POSTGRES_HOST,
            port=settings.POSTGRES_PORT,
            user=settings.POSTGRES_USER,
            password=settings.POSTGRES_PASSWORD,
            dbname=settings.POSTGRES_DB
        )
        cursor = conn.cursor()
        
        logger.info("Creando tabla medical_tags...")
        
        # Crear tabla medical_tags
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS medical_tags (
                id VARCHAR(255) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                color VARCHAR(50) NOT NULL,
                fields JSONB NOT NULL,
                table_name VARCHAR(255) NOT NULL UNIQUE,
                created_at TIMESTAMP DEFAULT NOW()
            )
        """)
        
        conn.commit()
        logger.info("✅ Tabla medical_tags creada exitosamente")
        
        # Verificar
        cursor.execute("SELECT COUNT(*) FROM medical_tags")
        count = cursor.fetchone()[0]
        logger.info(f"📊 Etiquetas existentes: {count}")
        
        conn.close()
        logger.info("✅ Inicialización completada")
        
    except Exception as e:
        logger.error(f"❌ Error inicializando base de datos: {e}")
        raise

if __name__ == "__main__":
    init_medical_dynamic_db()
