"""
Modelos Pydantic para API de Datos Médicos
Validación y serialización de datos de citas médicas
Sistema completo: Citas, Pacientes, Servicios, Pagos, Sesiones
"""

from pydantic import BaseModel, Field, validator
from typing import Optional, Dict, Any, List
from datetime import date, time, datetime
from decimal import Decimal


# ==================== MODELOS BASE DE CITAS ====================

class AppointmentBase(BaseModel):
    """
    Modelo base para citas médicas
    Campos comunes entre creación y actualización
    """
    fecha: date = Field(..., description="Fecha de la cita")
    hora: Optional[time] = Field(None, description="Hora de la cita")
    duracion: Optional[int] = Field(30, description="Duración en minutos")
    dia_semana: Optional[str] = Field(None, max_length=20, description="Día de la semana")
    paciente: str = Field(..., min_length=1, max_length=200, description="Nombre del paciente")
    profesional: str = Field(..., min_length=1, max_length=100, description="Nombre del profesional")
    motivo: str = Field(..., description="Motivo de la consulta")
    telefono: Optional[str] = Field(None, max_length=50, description="Teléfono del paciente")
    email: Optional[str] = Field(None, max_length=100, description="Email del paciente")
    codigo_pais: Optional[str] = Field("+52", max_length=5, description="Código de país para teléfono")
    monto: Decimal = Field(..., ge=0, description="Monto total del servicio")
    adelanto: Optional[Decimal] = Field(0, ge=0, description="Adelanto/pago inicial")
    adeudo: Optional[Decimal] = Field(0, ge=0, description="Adeudo restante")
    estado: str = Field(..., max_length=50, description="Estado de la cita")
    notas: Optional[str] = Field(None, description="Notas adicionales")
    servicio_id: Optional[int] = Field(None, description="ID del servicio/tratamiento")
    paciente_id: Optional[str] = Field(None, max_length=50, description="ID del paciente (formato custom)")

    @validator('estado')
    def validate_estado(cls, v):
        """Valida que el estado sea uno de los permitidos"""
        estados_validos = [
            'Programada', 'Confirmada', 'En proceso', 'Completada', 
            'Cancelada', 'No Asistió', 'Reagendar'
        ]
        if v not in estados_validos:
            raise ValueError(f'Estado debe ser uno de: {", ".join(estados_validos)}')
        return v

    @validator('adeudo', always=True)
    def calculate_adeudo(cls, v, values):
        """Calcula automáticamente el adeudo si no se proporciona"""
        if v is None and 'monto' in values and 'adelanto' in values:
            monto = values.get('monto', Decimal(0))
            adelanto = values.get('adelanto', Decimal(0))
            return max(Decimal(0), monto - adelanto)
        return v

    class Config:
        json_schema_extra = {
            "example": {
                "fecha": "2025-11-27",
                "hora": "10:00:00",
                "duracion": 60,
                "dia_semana": "Miércoles",
                "paciente": "Juan Pérez",
                "profesional": "Dr. García",
                "motivo": "Consulta general",
                "telefono": "5551234567",
                "email": "juan@example.com",
                "codigo_pais": "+52",
                "monto": 1000.00,
                "adelanto": 500.00,
                "adeudo": 500.00,
                "estado": "Programada",
                "notas": "Primera consulta",
                "servicio_id": 1,
                "paciente_id": "96-05VAM-001"
            }
        }


class AppointmentCreate(AppointmentBase):
    """Modelo para crear una nueva cita"""
    pass


class AppointmentUpdate(BaseModel):
    """Modelo para actualizar una cita existente - Todos los campos opcionales"""
    fecha: Optional[date] = None
    hora: Optional[time] = None
    duracion: Optional[int] = None
    dia_semana: Optional[str] = None
    paciente: Optional[str] = None
    profesional: Optional[str] = None
    motivo: Optional[str] = None
    telefono: Optional[str] = None
    email: Optional[str] = None
    codigo_pais: Optional[str] = None
    monto: Optional[Decimal] = None
    adelanto: Optional[Decimal] = None
    adeudo: Optional[Decimal] = None
    estado: Optional[str] = None
    notas: Optional[str] = None
    servicio_id: Optional[int] = None
    paciente_id: Optional[str] = None

    @validator('estado')
    def validate_estado(cls, v):
        if v is None:
            return v
        estados_validos = [
            'Programada', 'Confirmada', 'En proceso', 'Completada',
            'Cancelada', 'No Asistió', 'Reagendar'
        ]
        if v not in estados_validos:
            raise ValueError(f'Estado debe ser uno de: {", ".join(estados_validos)}')
        return v


class AppointmentResponse(AppointmentBase):
    """Modelo de respuesta para una cita con datos completos"""
    id: int = Field(..., description="ID único de la cita")
    servicio_nombre: Optional[str] = Field(None, description="Nombre del servicio (solo lectura)")
    created_at: str = Field(..., description="Fecha de creación")

    class Config:
        from_attributes = True


class AppointmentListResponse(BaseModel):
    """Respuesta para lista de citas"""
    total: int = Field(..., description="Total de citas")
    items: List[AppointmentResponse] = Field(..., description="Lista de citas")
    limit: int
    offset: int


# ==================== MODELOS DE PACIENTES ====================

class PacienteBase(BaseModel):
    """Modelo base para pacientes"""
    nombre: str = Field(..., min_length=1, max_length=200)
    apellido_paterno: str = Field(..., min_length=1, max_length=100)
    apellido_materno: Optional[str] = Field(None, max_length=100)
    fecha_nacimiento: date = Field(..., description="Fecha de nacimiento")
    telefono: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)


class PacienteCreate(PacienteBase):
    """Modelo para crear paciente - ID se genera automáticamente"""
    pass


class PacienteResponse(PacienteBase):
    """Respuesta de paciente con ID generado"""
    id: str = Field(..., description="ID custom formato YY-DDXXX-NNN")
    created_at: str


# ==================== MODELOS DE SERVICIOS ====================

class ServicioBase(BaseModel):
    """Modelo base para servicios/tratamientos"""
    nombre: str = Field(..., min_length=1, max_length=200)
    descripcion: Optional[str] = None
    precio: Decimal = Field(..., ge=0)
    duracion_estimada: Optional[int] = Field(30, description="Duración en minutos")
    activo: bool = Field(True)


class ServicioCreate(ServicioBase):
    """Crear servicio"""
    pass


class ServicioUpdate(BaseModel):
    """Actualizar servicio - campos opcionales"""
    nombre: Optional[str] = None
    descripcion: Optional[str] = None
    precio: Optional[Decimal] = None
    duracion_estimada: Optional[int] = None
    activo: Optional[bool] = None


class ServicioResponse(ServicioBase):
    """Respuesta de servicio"""
    id: int
    created_at: str

    class Config:
        from_attributes = True


# ==================== MODELOS DE SESIONES ====================

class SesionBase(BaseModel):
    """Modelo base para sesiones de tratamiento"""
    appointment_id: int = Field(..., description="ID de la cita asociada")
    numero_sesion: int = Field(..., ge=1)
    fecha_programada: date
    completada: bool = Field(False)
    notas: Optional[str] = None


class SesionCreate(SesionBase):
    """Crear sesión"""
    pass


class SesionUpdate(BaseModel):
    """Actualizar sesión"""
    numero_sesion: Optional[int] = None
    fecha_programada: Optional[date] = None
    completada: Optional[bool] = None
    notas: Optional[str] = None


class SesionResponse(SesionBase):
    """Respuesta de sesión"""
    id: int
    created_at: str

    class Config:
        from_attributes = True


# ==================== MODELOS DE PAGOS ====================

class PagoBase(BaseModel):
    """Modelo base para pagos"""
    monto: Decimal = Field(..., gt=0, description="Monto del pago")
    metodo_pago: str = Field(..., description="Método de pago: efectivo, tarjeta, transferencia, otro")
    fecha_pago: date = Field(..., description="Fecha del pago")
    concepto: str = Field(..., description="Concepto del pago")
    notas: Optional[str] = None

    @validator('metodo_pago')
    def validate_metodo_pago(cls, v):
        metodos_validos = ['efectivo', 'tarjeta', 'transferencia', 'otro']
        if v.lower() not in metodos_validos:
            raise ValueError(f'Método de pago debe ser uno de: {", ".join(metodos_validos)}')
        return v.lower()


class PagoCreate(PagoBase):
    """Crear pago"""
    appointment_id: Optional[int] = Field(None, description="ID de cita si el pago está asociado")
    paciente_id: Optional[str] = Field(None, description="ID del paciente si no está asociado a cita")


class PagoResponse(PagoBase):
    """Respuesta de pago"""
    id: int
    appointment_id: Optional[int]
    paciente_id: Optional[str]
    created_at: str

    class Config:
        from_attributes = True


# ==================== MODELOS DE AUTOCOMPLETE ====================

class AutocompleteOption(BaseModel):
    """Opción para autocomplete"""
    value: str = Field(..., description="Valor a usar")
    label: str = Field(..., description="Etiqueta a mostrar")
    extra: Optional[Dict[str, Any]] = Field(None, description="Datos adicionales")


# ==================== MODELOS DE ESTADÍSTICAS ====================

class ProfessionalStats(BaseModel):
    """Estadísticas por profesional"""
    profesional: str
    total_citas: int
    total_ingresos: Decimal
    promedio_ingreso: Decimal


class StatusStats(BaseModel):
    """Estadísticas por estado"""
    estado: str
    cantidad: int
    porcentaje: float


class TrendDataPoint(BaseModel):
    """Punto de datos para tendencias"""
    periodo: str
    total_citas: int
    total_ingresos: Decimal
    promedio_ingreso: Decimal


class MedicalStats(BaseModel):
    """Estadísticas agregadas de citas médicas"""
    total_appointments: int
    total_revenue: Decimal
    avg_revenue: Decimal
    by_professional: List[ProfessionalStats] = Field(default_factory=list)
    by_status: List[StatusStats] = Field(default_factory=list)
    trend_data: List[TrendDataPoint] = Field(default_factory=list)


# ==================== MODELOS DE RESPUESTAS GENÉRICAS ====================

class DeleteResponse(BaseModel):
    """Respuesta para eliminación"""
    success: bool
    message: str
    deleted_id: Any


class SuccessResponse(BaseModel):
    """Respuesta genérica de éxito"""
    success: bool
    message: str
    data: Optional[Dict[str, Any]] = None


# ==================== EXPORTACIONES ====================

__all__ = [
    # Appointments
    "AppointmentCreate",
    "AppointmentUpdate",
    "AppointmentResponse",
    "AppointmentListResponse",
    # Pacientes
    "PacienteCreate",
    "PacienteResponse",
    # Servicios
    "ServicioCreate",
    "ServicioUpdate",
    "ServicioResponse",
    # Sesiones
    "SesionCreate",
    "SesionUpdate",
    "SesionResponse",
    # Pagos
    "PagoCreate",
    "PagoResponse",
    # Autocomplete
    "AutocompleteOption",
    # Estadísticas
    "MedicalStats",
    "ProfessionalStats",
    "StatusStats",
    "TrendDataPoint",
    # Respuestas genéricas
    "DeleteResponse",
    "SuccessResponse",
]
