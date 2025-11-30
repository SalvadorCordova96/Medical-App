import psycopg2
from psycopg2.extras import RealDictCursor, Json
import uuid
import logging
import json
from datetime import datetime
from cognita.config.settings import get_settings
from .models import CustomTagCreate, CustomTag, CustomEventCreate, CustomEvent

logger = logging.getLogger(__name__)
settings = get_settings()

def get_db_connection():
    """Obtiene conexión a PostgreSQL"""
    try:
        conn = psycopg2.connect(
            host=settings.POSTGRES_HOST,
            port=settings.POSTGRES_PORT,
            user=settings.POSTGRES_USER,
            password=settings.POSTGRES_PASSWORD,
            dbname=settings.POSTGRES_DB
        )
        return conn
    except Exception as e:
        logger.error(f"Error conectando a PostgreSQL: {e}")
        raise

class MedicalDynamicService:
    
    @staticmethod
    def create_tag(tag: CustomTagCreate) -> CustomTag:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        try:
            tag_id = str(uuid.uuid4())
            # Nombre de tabla sanitizado y único
            table_name = f"medical_events_{tag_id.replace('-', '_')}"
            
            # 1. Insertar en medical_tags
            cursor.execute("""
                INSERT INTO medical_tags (id, name, color, fields, table_name)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id, name, color, fields, table_name, created_at
            """, (tag_id, tag.name, tag.color, Json([f.dict() for f in tag.fields]), table_name))
            
            row = cursor.fetchone()
            
            # 2. Crear tabla dinámica
            # Usamos JSONB para 'data' para máxima flexibilidad
            create_table_sql = f"""
                CREATE TABLE {table_name} (
                    id SERIAL PRIMARY KEY,
                    fecha DATE NOT NULL,
                    hora TIME NOT NULL,
                    duracion INTEGER NOT NULL,
                    data JSONB NOT NULL DEFAULT '{{}}'::jsonb,
                    created_at TIMESTAMP DEFAULT NOW()
                )
            """
            cursor.execute(create_table_sql)
            
            conn.commit()
            
            # Convertir fields de vuelta a lista de objetos
            fields_data = row['fields']
            if isinstance(fields_data, str):
                fields_data = json.loads(fields_data)
                
            return CustomTag(
                id=row['id'],
                name=row['name'],
                color=row['color'],
                fields=fields_data,
                table_name=row['table_name'],
                created_at=row['created_at'].isoformat() if row['created_at'] else None
            )
            
        except Exception as e:
            conn.rollback()
            logger.error(f"Error creando etiqueta dinámica: {e}")
            raise e
        finally:
            conn.close()

    @staticmethod
    def get_tags() -> list[CustomTag]:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            cursor.execute("SELECT * FROM medical_tags ORDER BY created_at DESC")
            rows = cursor.fetchall()
            
            tags = []
            for row in rows:
                fields_data = row['fields']
                if isinstance(fields_data, str):
                    fields_data = json.loads(fields_data)
                    
                tags.append(CustomTag(
                    id=row['id'],
                    name=row['name'],
                    color=row['color'],
                    fields=fields_data,
                    table_name=row['table_name'],
                    created_at=row['created_at'].isoformat() if row['created_at'] else None
                ))
            return tags
        finally:
            conn.close()

    @staticmethod
    def delete_tag(tag_id: str):
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            # Obtener nombre de tabla
            cursor.execute("SELECT table_name FROM medical_tags WHERE id = %s", (tag_id,))
            row = cursor.fetchone()
            if not row:
                return False
            
            table_name = row[0]
            
            # 1. Eliminar tabla dinámica
            cursor.execute(f"DROP TABLE IF EXISTS {table_name}")
            
            # 2. Eliminar de medical_tags
            cursor.execute("DELETE FROM medical_tags WHERE id = %s", (tag_id,))
            
            conn.commit()
            return True
        except Exception as e:
            conn.rollback()
            logger.error(f"Error eliminando etiqueta: {e}")
            raise e
        finally:
            conn.close()

    @staticmethod
    def update_tag(tag_id: str, tag: CustomTagCreate) -> CustomTag:
        """
        Actualiza una etiqueta existente (nombre, color, campos)
        NOTA: Los eventos existentes mantienen sus datos en JSONB,
        por lo que agregar/quitar campos no afecta los datos ya guardados
        """
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            # Actualizar medical_tags
            cursor.execute("""
                UPDATE medical_tags
                SET name = %s, color = %s, fields = %s
                WHERE id = %s
                RETURNING id, name, color, fields, table_name, created_at
            """, (tag.name, tag.color, Json([f.dict() for f in tag.fields]), tag_id))
            
            row = cursor.fetchone()
            if not row:
                raise Exception(f"Tag {tag_id} no encontrado")
            
            conn.commit()
            
            # Convertir fields
            fields_data = row['fields']
            if isinstance(fields_data, str):
                fields_data = json.loads(fields_data)
            
            return CustomTag(
                id=row['id'],
                name=row['name'],
                color=row['color'],
                fields=fields_data,
                table_name=row['table_name'],
                created_at=row['created_at'].isoformat() if row['created_at'] else None
            )
        except Exception as e:
            conn.rollback()
            logger.error(f"Error actualizando etiqueta: {e}")
            raise e
        finally:
            conn.close()

    @staticmethod
    def create_event(tag_id: str, event: CustomEventCreate) -> CustomEvent:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            # Obtener nombre de tabla
            cursor.execute("SELECT table_name FROM medical_tags WHERE id = %s", (tag_id,))
            row = cursor.fetchone()
            if not row:
                raise Exception(f"Tag {tag_id} no encontrado")
            
            table_name = row['table_name']
            
            # Insertar evento
            sql = f"""
                INSERT INTO {table_name} (fecha, hora, duracion, data)
                VALUES (%s, %s, %s, %s)
                RETURNING id, fecha, hora, duracion, data, created_at
            """
            
            # Normaliza fecha
            fecha_val = event.fecha
            if isinstance(fecha_val, str):
                try:
                    fecha_obj = datetime.strptime(fecha_val, '%Y-%m-%d').date()
                except Exception:
                    # intentamos dateutil
                    from dateutil import parser as dateutil_parser
                    fecha_obj = dateutil_parser.parse(fecha_val, dayfirst=True).date()
            else:
                fecha_obj = fecha_val  # si ya es date

            # Normaliza hora
            hora_val = event.hora
            if isinstance(hora_val, str):
                try:
                    hora_obj = datetime.strptime(hora_val, '%H:%M').time()
                except Exception:
                    from dateutil import parser as dateutil_parser
                    hora_obj = dateutil_parser.parse(hora_val).time()
            else:
                hora_obj = hora_val

            cursor.execute(sql, (
                fecha_obj,
                hora_obj,
                event.duracion,
                Json(event.data)
            ))
            
            new_row = cursor.fetchone()
            conn.commit()
            
            return CustomEvent(
                id=new_row['id'],
                tag_id=tag_id,
                fecha=str(new_row['fecha']),
                hora=str(new_row['hora']),
                duracion=new_row['duracion'],
                data=new_row['data'],
                created_at=new_row['created_at'].isoformat() if new_row['created_at'] else None
            )
        except Exception as e:
            conn.rollback()
            logger.error(f"Error creando evento dinámico: {e}")
            raise e
        finally:
            conn.close()

    @staticmethod
    def get_events(tag_id: str) -> list[CustomEvent]:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            # Obtener nombre de tabla
            cursor.execute("SELECT table_name FROM medical_tags WHERE id = %s", (tag_id,))
            row = cursor.fetchone()
            if not row:
                return [] # O lanzar error
            
            table_name = row['table_name']
            
            # Seleccionar eventos
            cursor.execute(f"SELECT * FROM {table_name} ORDER BY fecha DESC, hora DESC")
            rows = cursor.fetchall()
            
            events = []
            for r in rows:
                events.append(CustomEvent(
                    id=r['id'],
                    tag_id=tag_id,
                    fecha=str(r['fecha']),
                    hora=str(r['hora']),
                    duracion=r['duracion'],
                    data=r['data'],
                    created_at=r['created_at'].isoformat() if r['created_at'] else None
                ))
            return events
        finally:
            conn.close()

    @staticmethod
    def update_event(tag_id: str, event_id: int, event: CustomEventCreate) -> CustomEvent:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            cursor.execute("SELECT table_name FROM medical_tags WHERE id = %s", (tag_id,))
            row = cursor.fetchone()
            if not row:
                raise Exception("Tag no encontrado")
            table_name = row['table_name']

            sql = f"""
                UPDATE {table_name}
                SET fecha = %s, hora = %s, duracion = %s, data = %s
                WHERE id = %s
                RETURNING id, fecha, hora, duracion, data, created_at
            """
            
            # Normaliza fecha
            fecha_val = event.fecha
            if isinstance(fecha_val, str):
                try:
                    fecha_obj = datetime.strptime(fecha_val, '%Y-%m-%d').date()
                except Exception:
                    # intentamos dateutil
                    from dateutil import parser as dateutil_parser
                    fecha_obj = dateutil_parser.parse(fecha_val, dayfirst=True).date()
            else:
                fecha_obj = fecha_val

            # Normaliza hora
            hora_val = event.hora
            if isinstance(hora_val, str):
                try:
                    hora_obj = datetime.strptime(hora_val, '%H:%M').time()
                except Exception:
                    from dateutil import parser as dateutil_parser
                    hora_obj = dateutil_parser.parse(hora_val).time()
            else:
                hora_obj = hora_val
            
            cursor.execute(sql, (fecha_obj, hora_obj, event.duracion, Json(event.data), event_id))
            updated_row = cursor.fetchone()
            if not updated_row:
                raise Exception("Evento no encontrado")
            
            conn.commit()
            
            return CustomEvent(
                id=updated_row['id'],
                tag_id=tag_id,
                fecha=str(updated_row['fecha']),
                hora=str(updated_row['hora']),
                duracion=updated_row['duracion'],
                data=updated_row['data'],
                created_at=updated_row['created_at'].isoformat()
            )
        finally:
            conn.close()

    @staticmethod
    def delete_event(tag_id: str, event_id: int):
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("SELECT table_name FROM medical_tags WHERE id = %s", (tag_id,))
            row = cursor.fetchone()
            if not row:
                return False
            table_name = row[0]

            cursor.execute(f"DELETE FROM {table_name} WHERE id = %s", (event_id,))
            conn.commit()
            return True
        finally:
            conn.close()
