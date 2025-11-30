import os
import sys
from sqlalchemy import text

# Agregar el directorio backend al path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from cognita.database.database import SessionLocal

def verify_content():
    print("Verificando contenido de la base de datos...")
    
    db = SessionLocal()
    try:
        # Verificar Servicios
        print("\nServicios:")
        result = db.execute(text("SELECT id, nombre, precio_default, duracion_default FROM servicios")).fetchall()
        if not result:
            print("No se encontraron servicios.")
        else:
            for row in result:
                print(f"  - {row.nombre}: ${row.precio_default} ({row.duracion_default} min)")
                
        # Verificar Profesionales
        print("\nProfesionales:")
        result = db.execute(text("SELECT id, nombre, especialidad FROM profesionales")).fetchall()
        if not result:
            print("No se encontraron profesionales.")
        else:
            for row in result:
                print(f"  - {row.nombre} ({row.especialidad})")
                
        # Verificar Pacientes (solo conteo)
        print("\nPacientes:")
        result = db.execute(text("SELECT COUNT(*) FROM patients")).scalar()
        print(f"  Total: {result}")

    except Exception as e:
        print(f"Error verificando BD: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    verify_content()
