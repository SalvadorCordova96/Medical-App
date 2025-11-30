import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

import psycopg2
from cognita.config.settings import get_settings
from pathlib import Path

def init_db():
    settings = get_settings()
    print(f"🔌 Conectando a {settings.POSTGRES_HOST}/{settings.POSTGRES_DB}...")
    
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
        
        sql_path = Path(__file__).resolve().parent.parent / "bd/init_postgres.sql"
        print(f"📜 Leyendo {sql_path}...")
        with open(sql_path, "r", encoding="utf-8") as f:
            sql_content = f.read()
            
        print("🚀 Ejecutando SQL...")
        cursor.execute(sql_content)
        print("✅ Base de datos inicializada correctamente.")
        
        conn.close()
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    init_db()
