import os
import sys
sys.stdout.reconfigure(encoding='utf-8')
from sqlalchemy import text

# Agregar el directorio backend al path para poder importar cognita
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from cognita.database.database import SessionLocal

def apply_migration():
    print("Iniciando migración de base de datos...")
    
    migration_file = os.path.join(os.path.dirname(__file__), 'backend', 'bd', 'migrations', '008_normalize_schema.sql')
    
    try:
        with open(migration_file, 'r', encoding='utf-8') as f:
            sql_script = f.read()
            
        db = SessionLocal()
        try:
            # Ejecutar el script SQL
            # Nota: SQLAlchemy execute con text() puede no soportar múltiples sentencias en algunos drivers,
            # pero para scripts simples suele funcionar o se puede dividir.
            # Vamos a intentar ejecutarlo bloque por bloque si es necesario, pero primero todo junto.
            print(f"Leyendo script: {migration_file}")
            
            # Separar por ; para ejecutar sentencia por sentencia (más seguro en algunos drivers)
            statements = sql_script.split(';')
            
            for statement in statements:
                if statement.strip():
                    print(f"Ejecutando: {statement.strip()[:50]}...")
                    db.execute(text(statement))
            
            db.commit()
            print("Migración aplicada exitosamente.")
            
        except Exception as e:
            print(f"Error ejecutando SQL: {e}")
            db.rollback()
        finally:
            db.close()
            
    except FileNotFoundError:
        print(f"No se encontró el archivo de migración: {migration_file}")
    except Exception as e:
        print(f"Error inesperado: {e}")

if __name__ == "__main__":
    apply_migration()
