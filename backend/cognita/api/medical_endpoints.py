"""
Medical API Endpoints - Sistema Completo de Citas Médicas
Endpoints REST para gestión de: Citas, Pacientes, Servicios, Pagos, Sesiones
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List, Dict, Any
import psycopg2
from psycopg2.extras import RealDictCursor
from pgvector.psycopg2 import register_vector
from datetime import date, datetime
from decimal import Decimal
import logging
import json
from pydantic import BaseModel

from cognita.api.models import (
    # Appointments
    AppointmentCreate,
    AppointmentUpdate,
    AppointmentResponse,
    AppointmentListResponse,
    # Pacientes
    PacienteCreate,
    PacienteResponse,
    # Servicios
    ServicioCreate,
    ServicioUpdate,
    ServicioResponse,
    # Sesiones
    SesionCreate,
    SesionUpdate,
    SesionResponse,
    # Pagos
    PagoCreate,
    PagoResponse,
    # Autocomplete
    AutocompleteOption,
    # Estadísticas
    MedicalStats,
    ProfessionalStats,
    StatusStats,
    TrendDataPoint,
    # Respuestas
    DeleteResponse,
    SuccessResponse
)
from cognita.config.settings import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Estados válidos para citas
ESTADOS_VALIDOS = ["Programada", "Realizada", "Cancelada", "No Asistió"]

def validate_estado(estado: str):
    """Valida que el estado sea uno permitido"""
    if estado not in ESTADOS_VALIDOS:
        raise HTTPException(
            status_code=400,
            detail=f"Estado inválido. Permitidos: {', '.join(ESTADOS_VALIDOS)}"
        )

router = APIRouter(prefix="/api/v1/medical", tags=["Medical"])


# ==================== HELPER FUNCTIONS ====================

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
        register_vector(conn)
        return conn
    except Exception as e:
        logger.error(f"Error conectando a PostgreSQL: {e}")
        raise HTTPException(status_code=500, detail="Error de conexión a base de datos")


def generate_patient_id(nombre: str, apellido_paterno: str, apellido_materno: Optional[str], fecha_nacimiento: date, cursor) -> str:
    """
    Genera ID de paciente con formato: YY-DDXXX-NNN
    YY: Últimos 2 dígitos del año de nacimiento
    DD: Día del mes de nacimiento
    XXX: Últimas 2 letras del apellido paterno + última letra del nombre
    NNN: Número secuencial (001, 002, etc.)
    
    Ejemplo: Abraham Cordova nacido 05-04-1996 → 96-05VAM-001
    """
    # YY: Últimos 2 dígitos del año
    yy = str(fecha_nacimiento.year)[-2:]
    
    # DD: Día del mes (con padding de 0)
    dd = str(fecha_nacimiento.day).zfill(2)
    
    # XXX: Últimas 2 letras apellido paterno + última letra nombre
    apellido_clean = apellido_paterno.strip().upper().replace(' ', '')
    nombre_clean = nombre.strip().upper().replace(' ', '')
    
    # Tomar últimas 2 letras del apellido
    apellido_part = apellido_clean[-2:] if len(apellido_clean) >= 2 else apellido_clean.ljust(2, 'X')
    
    # Tomar última letra del nombre
    nombre_part = nombre_clean[-1] if nombre_clean else 'X'
    
    xxx = f"{apellido_part}{nombre_part}"
    
    # Construir prefijo
    prefix = f"{yy}-{dd}{xxx}"
    
    # Buscar el siguiente número secuencial
    cursor.execute(
        "SELECT id FROM pacientes WHERE id LIKE %s ORDER BY id DESC LIMIT 1",
        (f"{prefix}-%",)
    )
    result = cursor.fetchone()
    
    if result:
        # Extraer número y sumar 1
        last_id = result['id']
        last_num = int(last_id.split('-')[-1])
        next_num = last_num + 1
    else:
        next_num = 1
    
    # NNN: Número con padding de 3 dígitos
    nnn = str(next_num).zfill(3)
    
    return f"{prefix}-{nnn}"


def row_to_appointment(row: dict) -> AppointmentResponse:
    """Convierte un row de PostgreSQL a AppointmentResponse"""
    return AppointmentResponse(
        id=row['id'],
        fecha=row['fecha'],
        hora=row.get('hora'),
        duracion=row.get('duracion', 30),
        dia_semana=row.get('dia_semana'),
        paciente=row['paciente'],
        profesional=row['profesional'],
        motivo=row['motivo'],
        telefono=row.get('telefono'),
        email=row.get('email'),
        codigo_pais=row.get('codigo_pais', '+52'),
        monto=Decimal(str(row['monto'])),
        adelanto=Decimal(str(row.get('adelanto', 0))),
        adeudo=Decimal(str(row.get('adeudo', 0))),
        estado=row['estado'],
        notas=row.get('notas'),
        servicio_id=row.get('servicio_id'),
        servicio_nombre=row.get('servicio_nombre'),
        paciente_id=row.get('paciente_id'),
        created_at=row['created_at'].isoformat() if row.get('created_at') else datetime.now().isoformat()
    )


# ==================== APPOINTMENTS ENDPOINTS ====================

@router.get("/appointments", response_model=AppointmentListResponse)
async def get_appointments(
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    fecha_inicio: Optional[str] = Query(None),
    fecha_fin: Optional[str] = Query(None),
    profesional: Optional[str] = Query(None),
    estado: Optional[str] = Query(None),
    paciente: Optional[str] = Query(None)
):
    """Obtiene lista de citas con filtros opcionales"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        where_clauses = []
        params = []
        
        if fecha_inicio:
            where_clauses.append("a.fecha >= %s")
            params.append(fecha_inicio)
        
        if fecha_fin:
            where_clauses.append("a.fecha <= %s")
            params.append(fecha_fin)
        
        if profesional:
            where_clauses.append("a.profesional ILIKE %s")
            params.append(f"%{profesional}%")
        
        if estado:
            where_clauses.append("a.estado ILIKE %s")
            params.append(estado)
        
        if paciente:
            where_clauses.append("a.paciente ILIKE %s")
            params.append(f"%{paciente}%")
        
        where_sql = ""
        if where_clauses:
            where_sql = "WHERE " + " AND ".join(where_clauses)
        
        # Contar total
        count_sql = f"SELECT COUNT(*) as total FROM appointments a {where_sql}"
        cursor.execute(count_sql, params)
        total = cursor.fetchone()['total']
        
        # Obtener datos con JOIN a servicios
        sql = f"""
            SELECT 
                a.id, a.fecha, a.hora, a.duracion_minutos as duracion, a.dia_semana, a.paciente, a.profesional,
                a.motivo, a.telefono, a.email, a.codigo_pais, a.monto, a.adelanto, a.adeudo,
                a.estado, a.notas, a.servicio_id, a.paciente_id, a.created_at,
                s.nombre as servicio_nombre
            FROM appointments a
            LEFT JOIN servicios_tratamientos s ON a.servicio_id = s.id
            {where_sql}
            ORDER BY a.fecha DESC, a.hora DESC
            LIMIT %s OFFSET %s
        """
        params.extend([limit, offset])
        
        cursor.execute(sql, params)
        rows = cursor.fetchall()
        
        appointments = [row_to_appointment(dict(row)) for row in rows]
        
        conn.close()
        
        return AppointmentListResponse(
            total=total,
            items=appointments,
            limit=limit,
            offset=offset
        )
        
    except Exception as e:
        logger.error(f"Error obteniendo citas: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
async def create_appointment(appointment: AppointmentCreate):
    """Crea una nueva cita médica"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        # Calcular día de la semana
        dia_semana = appointment.dia_semana
        if not dia_semana:
            dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
            dia_semana = dias[appointment.fecha.weekday()]
        
        # Calcular adeudo si no se proporciona
        adeudo = appointment.adeudo
        if adeudo is None:
            adeudo = max(Decimal(0), appointment.monto - (appointment.adelanto or Decimal(0)))
        
        # Validar estado
        validate_estado(appointment.estado)
        
        sql = """
            INSERT INTO appointments 
            (fecha, hora, duracion_minutos, dia_semana, paciente, profesional, motivo, telefono, email, 
             codigo_pais, monto, adelanto, adeudo, estado, notas, servicio_id, paciente_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING *
        """
        
        cursor.execute(sql, (
            appointment.fecha,
            appointment.hora,
            appointment.duracion or 30,
            dia_semana,
            appointment.paciente,
            appointment.profesional,
            appointment.motivo,
            appointment.telefono,
            appointment.email,
            appointment.codigo_pais or '+52',
            float(appointment.monto),
            float(appointment.adelanto or 0),
            float(adeudo),
            appointment.estado,
            appointment.notas,
            appointment.servicio_id,
            appointment.paciente_id
        ))
        
        row = cursor.fetchone()
        conn.commit()
        conn.close()
        
        logger.info(f"✅ Cita creada: ID={row['id']}, Paciente={row['paciente']}")
        
        return row_to_appointment(dict(row))
        
    except Exception as e:
        logger.error(f"Error creando cita: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/appointments/{appointment_id}", response_model=AppointmentResponse)
async def update_appointment(appointment_id: int, appointment: AppointmentUpdate):
    """Actualiza una cita existente"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        # ========== VALIDACIONES CRÍTICAS (NUEVO) ==========
        
        # 1. Validar que citas "Realizadas" no sean futuras
        if appointment.estado == "Realizada":
            # Obtener fecha actual de la cita si no se está actualizando
            if appointment.fecha is None:
                cursor.execute("SELECT fecha FROM appointments WHERE id = %s", (appointment_id,))
                current_row = cursor.fetchone()
                if current_row:
                    fecha_cita = current_row['fecha']
                else:
                    raise HTTPException(status_code=404, detail=f"Cita {appointment_id} no encontrada")
            else:
                fecha_cita = appointment.fecha
            
            # Validar que no sea futura
            if fecha_cita > date.today():
                raise HTTPException(
                    status_code=400,
                    detail="No se puede marcar como 'Realizada' una cita con fecha futura"
                )
        
        # 2. Validar que el monto no sea negativo
        if appointment.monto is not None and appointment.monto < 0:
            raise HTTPException(
                status_code=400,
                detail="El monto no puede ser negativo"
            )
        
        # 3. Validar que adelanto no sea mayor que monto
        if appointment.adelanto is not None and appointment.monto is not None:
            if appointment.adelanto > appointment.monto:
                raise HTTPException(
                    status_code=400,
                    detail="El adelanto no puede ser mayor que el monto total"
                )
        
        # 4. Validar que profesional no esté vacío
        if appointment.profesional is not None and not appointment.profesional.strip():
            raise HTTPException(
                status_code=400,
                detail="El nombre del profesional no puede estar vacío"
            )
        
        # 5. Validar que paciente no esté vacío
        if appointment.paciente is not None and not appointment.paciente.strip():
            raise HTTPException(
                status_code=400,
                detail="El nombre del paciente no puede estar vacío"
            )
        
        # ========== FIN VALIDACIONES ==========
        
        update_fields = []
        params = []
        
        # Mapeo de campos
        field_mapping = {
            'fecha': appointment.fecha,
            'hora': appointment.hora,
            'duracion_minutos': appointment.duracion,
            'dia_semana': appointment.dia_semana,
            'paciente': appointment.paciente,
            'profesional': appointment.profesional,
            'motivo': appointment.motivo,
            'telefono': appointment.telefono,
            'email': appointment.email,
            'codigo_pais': appointment.codigo_pais,
            'monto': appointment.monto,
            'adelanto': appointment.adelanto,
            'adeudo': appointment.adeudo,
            'estado': appointment.estado,
            'notas': appointment.notas,
            'servicio_id': appointment.servicio_id,
            'paciente_id': appointment.paciente_id
        }
        
        # Validar estado si se está actualizando
        if appointment.estado is not None:
            validate_estado(appointment.estado)
        
        for field_name, field_value in field_mapping.items():
            if field_value is not None:
                update_fields.append(f"{field_name} = %s")
                if isinstance(field_value, Decimal):
                    params.append(float(field_value))
                else:
                    params.append(field_value)
        
        if not update_fields:
            raise HTTPException(status_code=400, detail="No hay campos para actualizar")
        
        params.append(appointment_id)
        
        sql = f"""
            UPDATE appointments 
            SET {', '.join(update_fields)}
            WHERE id = %s
            RETURNING *
        """
        
        cursor.execute(sql, params)
        row = cursor.fetchone()
        
        if not row:
            conn.close()
            raise HTTPException(status_code=404, detail=f"Cita {appointment_id} no encontrada")
        
        conn.commit()
        conn.close()
        
        logger.info(f"✅ Cita actualizada: ID={appointment_id}")
        
        return row_to_appointment(dict(row))
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error actualizando cita: {e}")
        raise HTTPException(status_code=500, detail=str(e))



@router.delete("/appointments/{appointment_id}", response_model=DeleteResponse)
async def delete_appointment(appointment_id: int):
    """Elimina una cita"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute("DELETE FROM appointments WHERE id = %s RETURNING id", (appointment_id,))
        row = cursor.fetchone()
        
        if not row:
            conn.close()
            raise HTTPException(status_code=404, detail=f"Cita {appointment_id} no encontrada")
        
        conn.commit()
        conn.close()
        
        logger.info(f"✅ Cita eliminada: ID={appointment_id}")
        
        return DeleteResponse(
            success=True,
            message=f"Cita {appointment_id} eliminada correctamente",
            deleted_id=appointment_id
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando cita: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== ESTADÍSTICAS ENDPOINT (NUEVO) ====================

@router.get("/stats", response_model=MedicalStats)
async def get_medical_stats(
    fecha_inicio: Optional[str] = Query(None, description="Fecha de inicio para filtrar"),
    fecha_fin: Optional[str] = Query(None, description="Fecha de fin para filtrar")
):
    """
    🆕 Obtiene estadísticas agregadas del sistema médico
    
    Retorna:
        - Total de citas por estado
        - Ingresos totales y promedio
        - Estadísticas por profesional
        - Tendencias temporales
        - Distribución de servicios
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        # Construir filtro de fechas
        where_clause = ""
        params = []
        
        if fecha_inicio:
            where_clause += " WHERE fecha >= %s"
            params.append(fecha_inicio)
        
        if fecha_fin:
            if where_clause:
                where_clause += " AND fecha <= %s"
            else:
                where_clause += " WHERE fecha <= %s"
            params.append(fecha_fin)
        
        # 1. Estadísticas generales por estado
        cursor.execute(f"""
            SELECT 
                estado,
                COUNT(*) as total,
                SUM(monto) as ingresos,
                AVG(monto) as ingreso_promedio
            FROM appointments
            {where_clause}
            GROUP BY estado
        """, params)
        
        status_stats = {}
        total_appointments = 0
        total_revenue = 0
        
        for row in cursor.fetchall():
            estado = row['estado']
            total = row['total']
            ingresos = float(row['ingresos'] or 0)
            
            status_stats[estado] = {
                "total": total,
                "ingresos": ingresos,
                "ingreso_promedio": float(row['ingreso_promedio'] or 0)
            }
            total_appointments += total
            total_revenue += ingresos
        
        # 2. Estadísticas por profesional
        cursor.execute(f"""
            SELECT 
                profesional,
                COUNT(*) as total_citas,
                SUM(monto) as ingresos_totales,
                AVG(monto) as ingreso_promedio,
                COUNT(CASE WHEN estado = 'Realizada' THEN 1 END) as completadas,
                COUNT(CASE WHEN estado = 'Cancelada' THEN 1 END) as canceladas
            FROM appointments
            {where_clause}
            GROUP BY profesional
            ORDER BY total_citas DESC
            LIMIT 10
        """, params)
        
        professional_stats = []
        for row in cursor.fetchall():
            professional_stats.append({
                "profesional": row['profesional'],
                "total_citas": row['total_citas'],
                "ingresos_totales": float(row['ingresos_totales'] or 0),
                "ingreso_promedio": float(row['ingreso_promedio'] or 0),
                "completadas": row['completadas'],
                "canceladas": row['canceladas'],
                "tasa_completado": round((row['completadas'] / row['total_citas'] * 100) if row['total_citas'] > 0 else 0, 2)
            })
        
        # 3. Tendencias temporales (últimos 30 días)
        cursor.execute(f"""
            SELECT 
                fecha,
                COUNT(*) as total_citas,
                SUM(monto) as ingresos
            FROM appointments
            WHERE fecha >= CURRENT_DATE - INTERVAL '30 days'
            {' AND ' + where_clause.replace('WHERE ', '') if where_clause else ''}
            GROUP BY fecha
            ORDER BY fecha
        """, params if where_clause else [])
        
        trends = []
        for row in cursor.fetchall():
            trends.append({
                "fecha": row['fecha'].isoformat(),
                "total_citas": row['total_citas'],
                "ingresos": float(row['ingresos'] or 0)
            })
        
        # 4. Distribución de servicios
        cursor.execute(f"""
            SELECT 
                s.nombre as servicio,
                COUNT(a.id) as total_citas,
                SUM(a.monto) as ingresos_totales
            FROM appointments a
            LEFT JOIN servicios_tratamientos s ON a.servicio_id = s.id
            {where_clause}
            GROUP BY s.nombre
            ORDER BY total_citas DESC
            LIMIT 10
        """, params)
        
        service_distribution = []
        for row in cursor.fetchall():
            service_distribution.append({
                "servicio": row['servicio'] or "Sin especificar",
                "total_citas": row['total_citas'],
                "ingresos_totales": float(row['ingresos_totales'] or 0)
            })
        
        conn.close()
        
        logger.info(f"✅ Estadísticas médicas calculadas: {total_appointments} citas, ${total_revenue:.2f} ingresos")
        
        return {
            "total_citas": total_appointments,
            "ingresos_totales": total_revenue,
            "ingreso_promedio": round(total_revenue / total_appointments, 2) if total_appointments > 0 else 0,
            "por_estado": status_stats,
            "por_profesional": professional_stats,
            "tendencias": trends,
            "distribucion_servicios": service_distribution,
            "periodo": {
                "fecha_inicio": fecha_inicio,
                "fecha_fin": fecha_fin
            }
        }
        
    except Exception as e:
        logger.error(f"❌ Error obteniendo estadísticas médicas: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== PACIENTES ENDPOINTS ====================

@router.post("/pacientes", response_model=PacienteResponse, status_code=201)
async def create_paciente(paciente: PacienteCreate):
    """
    Crea un nuevo paciente con ID auto-generado
    Formato ID: YY-DDXXX-NNN
    Ejemplo: 96-05VAM-001 (Abraham Cordova, nacido 05-04-1996)
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        # Generar ID custom
        paciente_id = generate_patient_id(
            paciente.nombre,
            paciente.apellido_paterno,
            paciente.apellido_materno,
            paciente.fecha_nacimiento,
            cursor
        )
        
        # Concatenar nombre completo
        nombre_completo = f"{paciente.nombre} {paciente.apellido_paterno}"
        if paciente.apellido_materno:
            nombre_completo += f" {paciente.apellido_materno}"
        
        sql = """
            INSERT INTO pacientes 
            (id, nombre_completo, fecha_nacimiento, telefono, email)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING id, nombre_completo, fecha_nacimiento, telefono, email, created_at
        """
        
        cursor.execute(sql, (
            paciente_id,
            nombre_completo,
            paciente.fecha_nacimiento,
            paciente.telefono,
            paciente.email
        ))
        
        row = cursor.fetchone()
        conn.commit()
        conn.close()
        
        logger.info(f"✅ Paciente creado: ID={paciente_id}, Nombre={nombre_completo}")
        
        # Separar nombre_completo para la respuesta
        partes_nombre = row['nombre_completo'].split()
        nombre = partes_nombre[0] if len(partes_nombre) > 0 else ""
        apellido_paterno = partes_nombre[1] if len(partes_nombre) > 1 else ""
        apellido_materno = " ".join(partes_nombre[2:]) if len(partes_nombre) > 2 else None
        
        return PacienteResponse(
            id=row['id'],
            nombre=nombre,
            apellido_paterno=apellido_paterno,
            apellido_materno=apellido_materno,
            fecha_nacimiento=row['fecha_nacimiento'],
            telefono=row['telefono'],
            email=row['email'],
            created_at=row['created_at'].isoformat()
        )
        
    except Exception as e:
        logger.error(f"Error creando paciente: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pacientes", response_model=List[PacienteResponse])
async def get_pacientes(
    search: Optional[str] = Query(None, description="Buscar por nombre o teléfono"),
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0)
):
    """Obtiene lista de pacientes con búsqueda"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        sql = "SELECT * FROM pacientes"
        params = []
        
        if search:
            sql += " WHERE nombre_completo ILIKE %s OR telefono ILIKE %s"
            params.extend([f"%{search}%", f"%{search}%"])
            
        sql += " ORDER BY nombre_completo LIMIT %s OFFSET %s"
        params.extend([limit, offset])
        
        cursor.execute(sql, params)
        rows = cursor.fetchall()
        
        conn.close()
        
        results = []
        for row in rows:
            # Separar nombre_completo
            partes_nombre = row['nombre_completo'].split()
            nombre = partes_nombre[0] if len(partes_nombre) > 0 else ""
            apellido_paterno = partes_nombre[1] if len(partes_nombre) > 1 else ""
            apellido_materno = " ".join(partes_nombre[2:]) if len(partes_nombre) > 2 else None
            
            results.append(PacienteResponse(
                id=row['id'],
                nombre=nombre,
                apellido_paterno=apellido_paterno,
                apellido_materno=apellido_materno,
                fecha_nacimiento=row['fecha_nacimiento'],
                telefono=row['telefono'],
                email=row['email'],
                created_at=row['created_at'].isoformat()
            ))
            
        return results
        
    except Exception as e:
        logger.error(f"Error obteniendo pacientes: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pacientes/{paciente_id}", response_model=PacienteResponse)
async def get_paciente(paciente_id: str):
    """Obtiene un paciente por ID"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        cursor.execute("SELECT * FROM pacientes WHERE id = %s", (paciente_id,))
        row = cursor.fetchone()
        
        conn.close()
        
        if not row:
            raise HTTPException(status_code=404, detail=f"Paciente {paciente_id} no encontrado")
        
        return PacienteResponse(
            id=row['id'],
            nombre=row['nombre'],
            apellido_paterno=row['apellido_paterno'],
            apellido_materno=row['apellido_materno'],
            fecha_nacimiento=row['fecha_nacimiento'],
            telefono=row['telefono'],
            email=row['email'],
            created_at=row['created_at'].isoformat()
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error obteniendo paciente: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== SERVICIOS ENDPOINTS ====================

@router.get("/servicios", response_model=List[ServicioResponse])
async def get_servicios(
    activo: Optional[bool] = Query(None, description="Filtrar por servicios activos/inactivos")
):
    """Obtiene lista de servicios/tratamientos"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        sql = "SELECT id, nombre, descripcion, precio_base as precio, duracion_minutos as duracion_estimada, activo, created_at FROM servicios_tratamientos"
        params = []
        
        if activo is not None:
            sql += " WHERE activo = %s"
            params.append(activo)
        
        sql += " ORDER BY nombre"
        
        cursor.execute(sql, params)
        rows = cursor.fetchall()
        
        conn.close()
        
        return [
            ServicioResponse(
                id=row['id'],
                nombre=row['nombre'],
                descripcion=row['descripcion'],
                precio=Decimal(str(row['precio'])),
                duracion_estimada=row['duracion_estimada'],
                activo=row['activo'],
                created_at=row['created_at'].isoformat()
            )
            for row in rows
        ]
        
    except Exception as e:
        logger.error(f"Error obteniendo servicios: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/servicios", response_model=ServicioResponse, status_code=201)
async def create_servicio(servicio: ServicioCreate):
    """Crea un nuevo servicio/tratamiento"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        sql = """
            INSERT INTO servicios_tratamientos (nombre, descripcion, precio_base, duracion_minutos, activo)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING id, nombre, descripcion, precio_base as precio, duracion_minutos as duracion_estimada, activo, created_at
        """
        
        cursor.execute(sql, (
            servicio.nombre,
            servicio.descripcion,
            float(servicio.precio),
            servicio.duracion_estimada,
            servicio.activo
        ))
        
        row = cursor.fetchone()
        conn.commit()
        conn.close()
        
        logger.info(f"✅ Servicio creado: ID={row['id']}, Nombre={row['nombre']}")
        
        return ServicioResponse(
            id=row['id'],
            nombre=row['nombre'],
            descripcion=row['descripcion'],
            precio=Decimal(str(row['precio'])),
            duracion_estimada=row['duracion_estimada'],
            activo=row['activo'],
            created_at=row['created_at'].isoformat()
        )
        
    except Exception as e:
        logger.error(f"Error creando servicio: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/servicios/{id}", response_model=ServicioResponse)
async def update_servicio(id: int, servicio: ServicioUpdate):
    """
    Actualiza un servicio/tratamiento existente
    """
    try:
        conn = psycopg2.connect(
            host=settings.DB_HOST,
            port=settings.DB_PORT,
            database=settings.DB_NAME,
            user=settings.DB_USER,
            password=settings.DB_PASSWORD
        )
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        # Construir query dinámica solo con campos enviados
        updates = []
        params = []
        
        if servicio.nombre is not None:
            updates.append("nombre = %s")
            params.append(servicio.nombre)
        if servicio.descripcion is not None:
            updates.append("descripcion = %s")
            params.append(servicio.descripcion)
        if servicio.precio is not None:
            updates.append("precio = %s")
            params.append(servicio.precio)
        if servicio.activo is not None:
            updates.append("activo = %s")
            params.append(servicio.activo)
        
        if not updates:
            raise HTTPException(status_code=400, detail="No se proporcionaron campos para actualizar")
        
        updates.append("updated_at = CURRENT_TIMESTAMP")
        params.append(id)
        
        query = f"UPDATE servicios SET {', '.join(updates)} WHERE id = %s RETURNING *"
        
        cursor.execute(query, params)
        updated = cursor.fetchone()
        
        if not updated:
            raise HTTPException(status_code=404, detail="Servicio no encontrado")
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return updated
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error actualizando servicio: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/servicios/{id}")
async def delete_servicio(id: int):
    """
    Marca un servicio como inactivo (soft delete)
    No se eliminan físicamente para mantener integridad de datos históricos
    """
    try:
        conn = psycopg2.connect(
            host=settings.DB_HOST,
            port=settings.DB_PORT,
            database=settings.DB_NAME,
            user=settings.DB_USER,
            password=settings.DB_PASSWORD
        )
        cursor = conn.cursor()
        
        cursor.execute(
            "UPDATE servicios SET activo = FALSE WHERE id = %s RETURNING id",
            (id,)
        )
        
        deleted = cursor.fetchone()
        if not deleted:
            raise HTTPException(status_code=404, detail="Servicio no encontrado")
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return {"success": True, "message": f"Servicio {id} marcado como inactivo"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando servicio: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/servicios/autocomplete")
async def get_servicios_autocomplete(
    search: Optional[str] = Query(None, description="Buscar por nombre de servicio")
):
    """
    Autocomplete para servicios (solo activos)
    Retorna: [{ id: int, label: string, precio: decimal }]
    """
    try:
        conn = psycopg2.connect(
            host=settings.DB_HOST,
            port=settings.DB_PORT,
            database=settings.DB_NAME,
            user=settings.DB_USER,
            password=settings.DB_PASSWORD
        )
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        query = """
            SELECT id, nombre as label, precio
            FROM servicios
            WHERE activo = TRUE
        """
        params = []
        
        if search:
            query += " AND nombre ILIKE %s"
            params.append(f"%{search}%")
        
        query += " ORDER BY nombre LIMIT 20"
        
        cursor.execute(query, params)
        results = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return results
        
    except Exception as e:
        logger.error(f"Error en autocomplete servicios: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== DYNAMIC ENDPOINTS (CUSTOM EVENTS) ====================

class CustomEventCreate(BaseModel):
    fecha: date
    hora: str  # "HH:MM"
    duracion: int = 30
    data: Dict[str, Any] = {}

class CustomEventUpdate(BaseModel):
    fecha: Optional[date] = None
    hora: Optional[str] = None
    duracion: Optional[int] = None
    data: Optional[Dict[str, Any]] = None

@router.get("/dynamic/tags", response_model=List[str])
async def get_dynamic_tags():
    """
    Obtiene lista de etiquetas dinámicas para autocompletado
    """
    return [
        "Consulta General", "Urgencia", "Seguimiento", 
        "Primera Vez", "Control", "Cirugía", 
        "Laboratorio", "Rayos X", "Dental"
    ]


@router.get("/dynamic/tags/{tag_id}/template")
async def get_tag_template(tag_id: str):
    """
    Obtiene plantilla para una etiqueta específica
    """
    # Placeholder - implementar según necesidades
    return {
        "tag_id": tag_id,
        "template": {
            "fields": [],
            "defaults": {}
        }
    }


@router.post("/dynamic/tags/{tag_id}/events")
async def create_custom_event(tag_id: str, event: CustomEventCreate):
    """
    Crea un nuevo evento personalizado en la BD
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        sql = """
            INSERT INTO custom_events (tag_id, fecha, hora, duracion, data)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING id, tag_id, fecha, hora, duracion, data
        """
        
        cursor.execute(sql, (
            tag_id, 
            event.fecha, 
            event.hora, 
            event.duracion, 
            json.dumps(event.data)
        ))
        
        new_event = cursor.fetchone()
        conn.commit()
        conn.close()
        
        # Convertir objetos date/time a string para JSON response
        if new_event:
            new_event['fecha'] = str(new_event['fecha'])
            new_event['hora'] = str(new_event['hora'])
            
        return new_event
        
    except Exception as e:
        logger.error(f"Error creando evento personalizado: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dynamic/tags/{tag_id}/events")
async def get_tag_events(tag_id: str):
    """
    Obtiene eventos/citas asociados a una etiqueta específica
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        sql = """
            SELECT id, tag_id, fecha, hora, duracion, data
            FROM custom_events
            WHERE tag_id = %s
            ORDER BY fecha DESC, hora ASC
        """
        
        cursor.execute(sql, (tag_id,))
        events = cursor.fetchall()
        
        conn.close()
        
        # Formatear para respuesta
        formatted_events = []
        for evt in events:
            formatted_events.append({
                "id": evt['id'],
                "tag_id": evt['tag_id'],
                "fecha": str(evt['fecha']),
                "hora": str(evt['hora']),
                "duracion": evt['duracion'],
                "data": evt['data']
            })
            
        return {
            "tag_id": tag_id,
            "events": formatted_events
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo eventos personalizados: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/dynamic/tags/{tag_id}/events/{event_id}")
async def update_custom_event(tag_id: str, event_id: int, event: CustomEventUpdate):
    """
    Actualiza un evento personalizado existente
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        # Construir query dinámica
        update_fields = []
        params = []
        
        if event.fecha:
            update_fields.append("fecha = %s")
            params.append(event.fecha)
        if event.hora:
            update_fields.append("hora = %s")
            params.append(event.hora)
        if event.duracion:
            update_fields.append("duracion = %s")
            params.append(event.duracion)
        if event.data:
            update_fields.append("data = %s")
            params.append(json.dumps(event.data))
            
        if not update_fields:
            return {"message": "No changes provided"}
            
        update_fields.append("updated_at = CURRENT_TIMESTAMP")
        
        sql = f"""
            UPDATE custom_events
            SET {', '.join(update_fields)}
            WHERE id = %s AND tag_id = %s
            RETURNING id
        """
        params.extend([event_id, tag_id])
        
        cursor.execute(sql, tuple(params))
        updated = cursor.fetchone()
        
        conn.commit()
        conn.close()
        
        if not updated:
            raise HTTPException(status_code=404, detail="Evento no encontrado")
            
        return {"success": True, "id": event_id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error actualizando evento: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/dynamic/tags/{tag_id}/events/{event_id}")
async def delete_custom_event(tag_id: str, event_id: int):
    """
    Elimina un evento personalizado
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        sql = "DELETE FROM custom_events WHERE id = %s AND tag_id = %s RETURNING id"
        cursor.execute(sql, (event_id, tag_id))
        deleted = cursor.fetchone()
        
        conn.commit()
        conn.close()
        
        if not deleted:
            raise HTTPException(status_code=404, detail="Evento no encontrado")
            
        return {"success": True, "id": event_id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando evento: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== AUTOCOMPLETE ENDPOINTS ====================

@router.get("/profesionales/autocomplete", response_model=List[AutocompleteOption])
async def get_profesionales_autocomplete(
    search: Optional[str] = Query(None, description="Término de búsqueda")
):
    """
    Autocomplete para profesionales
    Busca en el campo profesional de appointments
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        sql = """
            SELECT DISTINCT profesional 
            FROM appointments 
        """
        params = []
        
        if search:
            sql += " WHERE profesional ILIKE %s"
            params.append(f"%{search}%")
            
        sql += """
            ORDER BY profesional
            LIMIT 10
        """
        
        cursor.execute(sql, tuple(params))
        rows = cursor.fetchall()
        
        conn.close()
        
        return [
            AutocompleteOption(
                value=row['profesional'],
                label=row['profesional']
            )
            for row in rows
        ]
        
    except Exception as e:
        logger.error(f"Error en autocomplete de profesionales: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== SESIONES ENDPOINTS ====================

@router.get("/sesiones/{appointment_id}", response_model=List[SesionResponse])
async def get_sesiones_by_appointment(appointment_id: int):
    """Obtiene todas las sesiones de una cita"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        cursor.execute(
            "SELECT * FROM sesiones WHERE appointment_id = %s ORDER BY numero_sesion",
            (appointment_id,)
        )
        rows = cursor.fetchall()
        
        conn.close()
        
        return [
            SesionResponse(
                id=row['id'],
                appointment_id=row['appointment_id'],
                numero_sesion=row['numero_sesion'],
                fecha_programada=row['fecha_programada'],
                completada=row['completada'],
                notas=row['notas'],
                created_at=row['created_at'].isoformat()
            )
            for row in rows
        ]
        
    except Exception as e:
        logger.error(f"Error obteniendo sesiones: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/sesiones/{sesion_id}", response_model=SesionResponse)
async def update_sesion(sesion_id: int, sesion: SesionUpdate):
    """Actualiza una sesión"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        update_fields = []
        params = []
        
        if sesion.numero_sesion is not None:
            update_fields.append("numero_sesion = %s")
            params.append(sesion.numero_sesion)
        
        if sesion.fecha_programada is not None:
            update_fields.append("fecha_programada = %s")
            params.append(sesion.fecha_programada)
        
        if sesion.completada is not None:
            update_fields.append("completada = %s")
            params.append(sesion.completada)
        
        if sesion.notas is not None:
            update_fields.append("notas = %s")
            params.append(sesion.notas)
        
        if not update_fields:
            raise HTTPException(status_code=400, detail="No hay campos para actualizar")
        
        params.append(sesion_id)
        
        sql = f"""
            UPDATE sesiones 
            SET {', '.join(update_fields)}
            WHERE id = %s
            RETURNING *
        """
        
        cursor.execute(sql, params)
        row = cursor.fetchone()
        
        if not row:
            conn.close()
            raise HTTPException(status_code=404, detail=f"Sesión {sesion_id} no encontrada")
        
        conn.commit()
        conn.close()
        
        return SesionResponse(
            id=row['id'],
            appointment_id=row['appointment_id'],
            numero_sesion=row['numero_sesion'],
            fecha_programada=row['fecha_programada'],
            completada=row['completada'],
            notas=row['notas'],
            created_at=row['created_at'].isoformat()
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error actualizando sesión: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== PAGOS ENDPOINTS ====================

@router.post("/pagos", response_model=PagoResponse, status_code=201)
async def create_pago(pago: PagoCreate):
    """
    Registra un nuevo pago
    Puede estar asociado a una cita o ser un pago independiente
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        sql = """
            INSERT INTO pagos 
            (appointment_id, paciente_id, monto, metodo_pago, fecha_pago, concepto, notas)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING *
        """
        
        cursor.execute(sql, (
            pago.appointment_id,
            pago.paciente_id,
            float(pago.monto),
            pago.metodo_pago,
            pago.fecha_pago,
            pago.concepto,
            pago.notas
        ))
        
        row = cursor.fetchone()
        
        # Si el pago está asociado a una cita, actualizar el adeudo
        if pago.appointment_id:
            cursor.execute(
                "UPDATE appointments SET adeudo = GREATEST(0, adeudo - %s) WHERE id = %s",
                (float(pago.monto), pago.appointment_id)
            )
        
        conn.commit()
        conn.close()
        
        logger.info(f"✅ Pago registrado: ID={row['id']}, Monto={pago.monto}")
        
        return PagoResponse(
            id=row['id'],
            appointment_id=row['appointment_id'],
            paciente_id=row['paciente_id'],
            monto=Decimal(str(row['monto'])),
            metodo_pago=row['metodo_pago'],
            fecha_pago=row['fecha_pago'],
            concepto=row['concepto'],
            notas=row['notas'],
            created_at=row['created_at'].isoformat()
        )
        
    except Exception as e:
        logger.error(f"Error registrando pago: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pagos/appointment/{appointment_id}", response_model=List[PagoResponse])
async def get_pagos_by_appointment(appointment_id: int):
    """Obtiene todos los pagos de una cita"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        cursor.execute(
            "SELECT * FROM pagos WHERE appointment_id = %s ORDER BY fecha_pago DESC",
            (appointment_id,)
        )
        rows = cursor.fetchall()
        
        conn.close()
        
        return [
            PagoResponse(
                id=row['id'],
                appointment_id=row['appointment_id'],
                paciente_id=row['paciente_id'],
                monto=Decimal(str(row['monto'])),
                metodo_pago=row['metodo_pago'],
                fecha_pago=row['fecha_pago'],
                concepto=row['concepto'],
                notas=row['notas'],
                created_at=row['created_at'].isoformat()
            )
            for row in rows
        ]
        
    except Exception as e:
        logger.error(f"Error obteniendo pagos: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== STATISTICS ENDPOINT ====================

@router.get("/stats", response_model=MedicalStats)
async def get_medical_stats(
    fecha_inicio: Optional[str] = Query(None),
    fecha_fin: Optional[str] = Query(None)
):
    """
    Obtiene estadísticas agregadas de citas médicas
    Incluye: Total de citas e ingresos, por profesional, por estado, tendencia mensual
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        where_clause = ""
        params = []
        
        if fecha_inicio and fecha_fin:
            where_clause = "WHERE fecha BETWEEN %s AND %s"
            params = [fecha_inicio, fecha_fin]
        elif fecha_inicio:
            where_clause = "WHERE fecha >= %s"
            params = [fecha_inicio]
        elif fecha_fin:
            where_clause = "WHERE fecha <= %s"
            params = [fecha_fin]
        
        # Total de citas e ingresos
        cursor.execute(f"""
            SELECT 
                COUNT(*) as total_appointments,
                COALESCE(SUM(monto), 0) as total_revenue,
                COALESCE(AVG(monto), 0) as avg_revenue
            FROM appointments
            {where_clause}
        """, params)
        
        totals = cursor.fetchone()
        
        # Por profesional
        cursor.execute(f"""
            SELECT 
                profesional,
                COUNT(*) as total_citas,
                SUM(monto) as total_ingresos,
                AVG(monto) as promedio_ingreso
            FROM appointments
            {where_clause}
            GROUP BY profesional
            ORDER BY total_ingresos DESC
        """, params)
        
        by_professional = [
            ProfessionalStats(
                profesional=row['profesional'],
                total_citas=row['total_citas'],
                total_ingresos=Decimal(str(row['total_ingresos'])),
                promedio_ingreso=Decimal(str(row['promedio_ingreso']))
            )
            for row in cursor.fetchall()
        ]
        
        # Por estado
        cursor.execute(f"""
            SELECT 
                estado,
                COUNT(*) as cantidad
            FROM appointments
            {where_clause}
            GROUP BY estado
            ORDER BY cantidad DESC
        """, params)
        
        total_for_percentage = totals['total_appointments']
        by_status = [
            StatusStats(
                estado=row['estado'],
                cantidad=row['cantidad'],
                porcentaje=round((row['cantidad'] / total_for_percentage * 100), 2) if total_for_percentage > 0 else 0
            )
            for row in cursor.fetchall()
        ]
        
        # Tendencia mensual
        cursor.execute(f"""
            SELECT 
                TO_CHAR(fecha, 'YYYY-MM') as periodo,
                COUNT(*) as total_citas,
                SUM(monto) as total_ingresos,
                AVG(monto) as promedio_ingreso
            FROM appointments
            {where_clause}
            GROUP BY TO_CHAR(fecha, 'YYYY-MM')
            ORDER BY periodo DESC
            LIMIT 12
        """, params)
        
        trend_data = [
            TrendDataPoint(
                periodo=row['periodo'],
                total_citas=row['total_citas'],
                total_ingresos=Decimal(str(row['total_ingresos'])),
                promedio_ingreso=Decimal(str(row['promedio_ingreso']))
            )
            for row in cursor.fetchall()
        ]
        
        conn.close()
        
        return MedicalStats(
            total_appointments=totals['total_appointments'],
            total_revenue=Decimal(str(totals['total_revenue'])),
            avg_revenue=Decimal(str(totals['avg_revenue'])),
            by_professional=by_professional,
            by_status=by_status,
            trend_data=trend_data
        )
        
    except Exception as e:
        logger.error(f"Error obteniendo estadísticas: {e}")
        raise HTTPException(status_code=500, detail=str(e))
