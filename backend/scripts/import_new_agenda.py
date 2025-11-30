#!/usr/bin/env python3
"""
Importador Maestro para Agenda Podosky Mejorada
Convierte Excel -> JSON -> SQLite + PostgreSQL (Vector)
"""

import pandas as pd
import json
import sqlite3
import os
import sys
from pathlib import Path
from datetime import datetime
import re
import time

# Agregar directorio padre al path para importar cognita
sys.path.append(str(Path(__file__).resolve().parent.parent))

try:
    from cognita.config import settings
    import psycopg2
    from psycopg2.extras import execute_values
    from pgvector.psycopg2 import register_vector
except ImportError as e:
    print(f"⚠️  Faltan dependencias: {e}")
    print("Instalar: pip install psycopg2-binary sentence-transformers pgvector")
    settings = None

# Configuración
BASE_DIR = Path(__file__).resolve().parent.parent
EXCEL_PATH = BASE_DIR / "bd" / "AGENDA Podosky Mejorada.xlsx"
JSON_OUTPUT_PATH = BASE_DIR / "bd" / "agenda_procesada.json"
DB_PATH = BASE_DIR / "data" / "medical_agenda.db"

# Hojas a procesar
TARGET_SHEETS = ['AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE']

def clean_text(text):
    """Limpia texto básico"""
    if pd.isna(text):
        return ""
    return str(text).strip()

def clean_phone(phone):
    """Normaliza números telefónicos"""
    if pd.isna(phone):
        return ""
    s = str(phone).strip()
    s = re.sub(r'[^\d+]', '', s)
    return s

def parse_date(date_val):
    """Intenta parsear fecha de Excel o string"""
    if pd.isna(date_val):
        return None
    try:
        if isinstance(date_val, datetime):
            return date_val.strftime("%Y-%m-%d")
        s = str(date_val).strip()
        for fmt in ["%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y"]:
            try:
                return datetime.strptime(s, fmt).strftime("%Y-%m-%d")
            except ValueError:
                continue
        return s
    except Exception:
        return str(date_val)

def normalize_status(status_raw, pago_raw):
    """Normaliza el estado de la cita"""
    s = clean_text(status_raw).lower()
    p = clean_text(pago_raw).lower()
    if "no asist" in s or "no asist" in p: return "No Asistió"
    if "reagend" in s or "reagend" in p: return "Reagendada"
    if "cancel" in s or "cancel" in p: return "Cancelada"
    if "completada" in s: return "Completada"
    if "confirm" in s or "confirm" in p: return "Confirmada"
    return "Programada"

# ==================== MODELO DE EMBEDDINGS GLOBAL ====================
# Cargar modelo UNA SOLA VEZ al inicio (no por cada registro)
_embedding_model = None

def get_embedding_model():
    """Obtiene o inicializa el modelo de embeddings (singleton)"""
    global _embedding_model
    if _embedding_model is None:
        try:
            from sentence_transformers import SentenceTransformer
            model_name = getattr(settings, 'EMBEDDING_MODEL', 'all-MiniLM-L6-v2') if settings else 'all-MiniLM-L6-v2'
            print(f"🧠 Cargando modelo de embeddings: {model_name}...")
            _embedding_model = SentenceTransformer(model_name)
            print(f"✅ Modelo cargado")
        except Exception as e:
            print(f"❌ Error cargando modelo: {e}")
            _embedding_model = False  # Marcar como fallido
    return _embedding_model if _embedding_model is not False else None

def get_embedding(text):
    """Genera embedding usando modelo local sentence-transformers"""
    model = get_embedding_model()
    if not model:
        return None
    try:
        # Generar embedding
        embedding = model.encode(text, normalize_embeddings=True)
        return embedding.tolist()
    except Exception as e:
        print(f"⚠️  Error generando embedding: {e}")
        return None

def process_excel():
    """Lee el Excel y genera una lista de diccionarios"""
    print(f"📖 Leyendo Excel: {EXCEL_PATH}")
    if not EXCEL_PATH.exists():
        print(f"❌ Error: No se encuentra {EXCEL_PATH}")
        return []

    all_appointments = []
    try:
        xls = pd.ExcelFile(EXCEL_PATH)
        for sheet in TARGET_SHEETS:
            if sheet not in xls.sheet_names: continue
            print(f"🔄 Procesando hoja: {sheet}")
            df = pd.read_excel(xls, sheet_name=sheet)
            df.columns = [str(c).strip() for c in df.columns]
            
            for _, row in df.iterrows():
                if pd.isna(row.get('Nombre_Paciente')) and pd.isna(row.get('Fecha')): continue
                
                cita = {
                    "fecha": parse_date(row.get('Fecha')),
                    "hora": clean_text(row.get('Hora')),
                    "dia_semana": clean_text(row.get('Dia_Semana')),
                    "profesional": clean_text(row.get('Podologo')),
                    "paciente": clean_text(row.get('Nombre_Paciente')),
                    "motivo": clean_text(row.get('Motivo_Consulta')),
                    "telefono": clean_phone(row.get('Telefono')),
                    "monto": str(row.get('Monto_Pago', 0)),
                    "estado": normalize_status(row.get('Estado_Cita'), row.get('Monto_Pago')),
                    "notas": clean_text(row.get('Notas')),
                    "origen": sheet
                }
                if cita['paciente'] and cita['fecha']:
                    all_appointments.append(cita)
    except Exception as e:
        print(f"❌ Error procesando Excel: {e}")
        return []
    return all_appointments

def save_json(data):
    print(f"💾 Guardando JSON en: {JSON_OUTPUT_PATH}")
    try:
        with open(JSON_OUTPUT_PATH, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        return True
    except Exception as e:
        print(f"❌ Error guardando JSON: {e}")
        return False

def init_sqlite():
    print(f"🗄️  Inicializando SQLite en: {DB_PATH}")
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        fecha DATE, hora TEXT, dia_semana TEXT, profesional TEXT,
        paciente TEXT, motivo TEXT, telefono TEXT, monto REAL,
        estado TEXT, notas TEXT, origen TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    cursor.execute("DELETE FROM appointments")
    conn.commit()
    return conn

def populate_sqlite(conn, data):
    print("📥 Insertando datos en SQLite...")
    cursor = conn.cursor()
    count = 0
    for item in data:
        try:
            monto_val = 0.0
            try:
                monto_str = str(item['monto']).replace('$','').replace(',','').strip()
                if monto_str: monto_val = float(monto_str)
            except: pass
            
            cursor.execute("""
                INSERT INTO appointments 
                (fecha, hora, dia_semana, profesional, paciente, motivo, telefono, monto, estado, notas, origen)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                item['fecha'], item['hora'], item['dia_semana'], item['profesional'],
                item['paciente'], item['motivo'], item['telefono'], monto_val,
                item['estado'], item['notas'], item['origen']
            ))
            count += 1
        except Exception as e:
            print(f"⚠️  Error insertando fila SQLite: {e}")
    conn.commit()
    print(f"✅ Insertados {count} registros en SQLite")

def populate_postgres(data):
    """Inserta datos en PostgreSQL con embeddings"""
    if not settings:
        print("⚠️  Saltando PostgreSQL (no settings)")
        return

    print(f"🐘 Conectando a PostgreSQL ({settings.POSTGRES_HOST})...")
    try:
        conn = psycopg2.connect(
            host=settings.POSTGRES_HOST,
            port=settings.POSTGRES_PORT,
            user=settings.POSTGRES_USER,
            password=settings.POSTGRES_PASSWORD,
            dbname=settings.POSTGRES_DB
        )
        
        # Registrar tipo vector de pgvector
        register_vector(conn)
        
        cursor = conn.cursor()
        
        # Limpiar tabla
        cursor.execute("TRUNCATE TABLE appointments RESTART IDENTITY")
        
        print("🧠 Generando embeddings e insertando en Postgres...")
        count = 0
        batch_size = 50
        batch = []
        
        for item in data:
            # Preparar texto para embedding (Semántica)
            # "Paciente [Nombre] motivo [Motivo] notas [Notas]"
            text_for_embedding = f"Paciente {item['paciente']}. Motivo: {item['motivo']}. Notas: {item['notas']}."
            
            # Generar embedding
            embedding = get_embedding(text_for_embedding)
            
            # DEBUG: Verificar si se generó el embedding
            if count == 0:  # Solo para el primer registro
                if embedding:
                    print(f"✅ Embedding generado: {len(embedding)} dimensiones")
                else:
                    print(f"❌ Embedding NO generado para: {text_for_embedding[:50]}")
            
            monto_val = 0.0
            try:
                monto_str = str(item['monto']).replace('$','').replace(',','').strip()
                if monto_str: monto_val = float(monto_str)
            except: pass

            # Limpieza adicional de datos para evitar errores de formato
            paciente_clean = item['paciente'].replace('\n', ' ').replace('\r', '').strip()
            motivo_clean = item['motivo'].replace('\n', ' ').replace('\r', '').strip()
            profesional_clean = item['profesional'].replace('\n', ' ').replace('\r', '').strip()

            batch.append((
                item['fecha'], item['hora'], item['dia_semana'], profesional_clean,
                paciente_clean, motivo_clean, item['telefono'], monto_val,
                item['estado'], item['notas'], item['origen'],
                embedding  # pgvector maneja la conversión automáticamente
            ))
            
            if len(batch) >= batch_size:
                try:
                    execute_values(cursor, """
                        INSERT INTO appointments 
                        (fecha, hora, dia_semana, profesional, paciente, motivo, telefono, monto, estado, notas, origen, embedding)
                        VALUES %s
                    """, batch)
                    conn.commit()
                    count += len(batch)
                    print(f"   ... {count} procesados")
                except Exception as e:
                    conn.rollback()
                    print(f"⚠️  Error en batch (intentando insertar uno por uno): {e}")
                    # Fallback: Insertar uno por uno para salvar los válidos
                    for row in batch:
                        try:
                            cursor.execute("""
                                INSERT INTO appointments 
                                (fecha, hora, dia_semana, profesional, paciente, motivo, telefono, monto, estado, notas, origen, embedding)
                                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                            """, row)
                            conn.commit()
                            count += 1
                        except Exception as row_error:
                            conn.rollback()
                            print(f"❌ Error saltando registro corrupto ({row[4]}): {row_error}")
                finally:
                    batch = []
        
        if batch:
            try:
                execute_values(cursor, """
                    INSERT INTO appointments 
                    (fecha, hora, dia_semana, profesional, paciente, motivo, telefono, monto, estado, notas, origen, embedding)
                    VALUES %s
                """, batch)
                conn.commit()
                count += len(batch)
            except Exception as e:
                conn.rollback()
                print(f"⚠️  Error en último batch (intentando insertar uno por uno): {e}")
                for row in batch:
                    try:
                        cursor.execute("""
                            INSERT INTO appointments 
                            (fecha, hora, dia_semana, profesional, paciente, motivo, telefono, monto, estado, notas, origen, embedding)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        """, row)
                        conn.commit()
                        count += 1
                    except Exception as row_error:
                        conn.rollback()
                        print(f"❌ Error saltando registro corrupto ({row[4]}): {row_error}")
            
        print(f"✅ Insertados {count} registros en PostgreSQL")
        conn.close()
        
    except Exception as e:
        print(f"❌ Error PostgreSQL: {e}")

def main():
    print("🚀 Iniciando Migración Híbrida (SQLite + Postgres)")
    print("="*50)
    
    data = process_excel()
    if not data: return
    
    save_json(data)
    
    try:
        conn = init_sqlite()
        populate_sqlite(conn, data)
        conn.close()
    except Exception as e:
        print(f"❌ Error SQLite: {e}")
        
    populate_postgres(data)
    
    print("="*50)
    print("✨ Migración completada")

if __name__ == "__main__":
    main()
