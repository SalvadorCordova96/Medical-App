import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

import psycopg2
from cognita.config.settings import get_settings

def check_data():
    settings = get_settings()
    print(f"🐘 Verificando datos en {settings.POSTGRES_DB}...")
    
    try:
        conn = psycopg2.connect(
            host=settings.POSTGRES_HOST,
            port=settings.POSTGRES_PORT,
            user=settings.POSTGRES_USER,
            password=settings.POSTGRES_PASSWORD,
            dbname=settings.POSTGRES_DB
        )
        cursor = conn.cursor()
        
        # Contar filas
        cursor.execute("SELECT COUNT(*) FROM appointments")
        count = cursor.fetchone()[0]
        print(f"📊 Total de citas: {count}")
        
        # Verificar embedding
        cursor.execute("SELECT id, paciente, embedding FROM appointments LIMIT 1")
        row = cursor.fetchone()
        if row:
            has_embedding = row[2] is not None
            emb_len = len(row[2].replace('[','').replace(']','').split(',')) if has_embedding else 0
            print(f"✅ Ejemplo ID {row[0]}: Paciente '{row[1]}'")
            print(f"🧠 Tiene embedding: {'SÍ' if has_embedding else 'NO'} (Dimensión aprox: {emb_len})")
        
        conn.close()
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    check_data()
