import os
import sys
from sqlalchemy import create_engine, text

# Configure encoding for Windows console
sys.stdout.reconfigure(encoding='utf-8')

# Add backend to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from cognita.config.settings import settings

import os
import sys
from sqlalchemy import create_engine, text

# Configure encoding for Windows console
sys.stdout.reconfigure(encoding='utf-8')

# Add backend to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from cognita.config.settings import settings

def list_tables():
    print("Conectando a la base de datos...")
    SQLALCHEMY_DATABASE_URL = f"postgresql://{settings.POSTGRES_USER}:{settings.POSTGRES_PASSWORD}@{settings.POSTGRES_HOST}:{settings.POSTGRES_PORT}/{settings.POSTGRES_DB}"
    engine = create_engine(SQLALCHEMY_DATABASE_URL)
    
    with engine.connect() as connection:
        print("\n--- Auditoría Completa de Tablas ---")
        result = connection.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;"))
        tables = [row[0] for row in result]
        
        for table in tables:
            try:
                count = connection.execute(text(f"SELECT COUNT(*) FROM {table}")).scalar()
                print(f"- {table}: {count} registros")
            except Exception as e:
                print(f"- {table}: Error al leer ({e})")

if __name__ == "__main__":
    try:
        list_tables()
    except Exception as e:
        print(f"Error: {e}")
