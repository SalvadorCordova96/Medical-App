import sys
import os
import asyncio
from sqlalchemy import create_engine, text
# Configure encoding for Windows console
sys.stdout.reconfigure(encoding='utf-8')

# Add backend to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from cognita.config.settings import settings
from cognita.api.medical_routes import get_patients_list, get_services_config

# Mock DB Session
class MockSession:
    def __init__(self, engine):
        self.engine = engine
    
    def execute(self, query):
        with self.engine.connect() as connection:
            return connection.execute(query)

async def verify_endpoints():
    print("--- Verificando Endpoints ---")
    
    SQLALCHEMY_DATABASE_URL = f"postgresql://{settings.POSTGRES_USER}:{settings.POSTGRES_PASSWORD}@{settings.POSTGRES_HOST}:{settings.POSTGRES_PORT}/{settings.POSTGRES_DB}"
    engine = create_engine(SQLALCHEMY_DATABASE_URL)
    db = MockSession(engine)
    
    print("\n1. Verificando /patients/list (Esperando 5 pacientes)...")
    try:
        patients = await get_patients_list(db)
        print(f"✅ Éxito: Se encontraron {len(patients)} pacientes.")
        if len(patients) > 0:
            print(f"   Ejemplo: {patients[0]['nombre']} {patients[0]['apellido_paterno']}")
    except Exception as e:
        print(f"❌ Error: {e}")

    print("\n2. Verificando /config/services (Esperando 19 servicios)...")
    try:
        services = await get_services_config(db)
        print(f"✅ Éxito: Se encontraron {len(services)} servicios.")
        if len(services) > 0:
            print(f"   Ejemplo: {services[0]['label']} (${services[0]['precio']})")
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    asyncio.run(verify_endpoints())
