import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

import psycopg2
from cognita.config.settings import get_settings

def reset_table():
    settings = get_settings()
    print(f"🔄 Recreando tabla appointments con vector(384)...")
    
    try:
        conn = psycopg2.connect(
            host=settings.POSTGRES_HOST,
            port=settings.POSTGRES_PORT,
            user=settings.POSTGRES_USER,
            password=settings.POSTGRES_PASSWORD,
            dbname=settings.POSTGRES_DB
        )
        conn.autocommit = True
        cursor = conn.cursor()
        
        # Eliminar tabla existente
        print("🗑️  Eliminando tabla antigua...")
        cursor.execute("DROP TABLE IF EXISTS appointments CASCADE")
        
        # Recrear con dimensión correcta
        print("🆕 Creando tabla con vector(384)...")
        cursor.execute("""
            CREATE TABLE appointments (
                id SERIAL PRIMARY KEY,
                fecha DATE NOT NULL,
                hora TIME,
                dia_semana VARCHAR(20),
                profesional VARCHAR(100),
                paciente VARCHAR(200),
                motivo TEXT,
                telefono VARCHAR(50),
                monto DECIMAL(10, 2),
                estado VARCHAR(50),
                notas TEXT,
                origen VARCHAR(50),
                embedding vector(384),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        print("✅ Tabla recreada exitosamente")
        conn.close()
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    reset_table()
