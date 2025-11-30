import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

import psycopg2
from cognita.config.settings import get_settings

def check_data_detailed():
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
        
        # Verificar embedding con más detalle
        cursor.execute("""
            SELECT id, paciente, motivo, 
                   CASE WHEN embedding IS NULL THEN 'NULL' ELSE 'EXISTS' END as emb_status
            FROM appointments 
            LIMIT 5
        """)
        rows = cursor.fetchall()
        
        print("\n🔍 Muestra de registros:")
        for row in rows:
            print(f"  ID {row[0]}: {row[1][:30]}")
            print(f"    Motivo: {row[2][:50] if row[2] else 'N/A'}")
            print(f"    Embedding: {row[3]}")
        
        # Contar cuántos tienen embedding
        cursor.execute("SELECT COUNT(*) FROM appointments WHERE embedding IS NOT NULL")
        with_emb = cursor.fetchone()[0]
        print(f"\n✅ Registros con embedding: {with_emb}/{count}")
        
        conn.close()
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    check_data_detailed()
