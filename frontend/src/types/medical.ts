/**
 * Tipos TypeScript para el módulo médico
 */

export interface Appointment {
    id?: number;
    fecha: string; // YYYY-MM-DD
    hora?: string; // HH:MM:SS
    dia_semana?: string;
    paciente: string;
    profesional: string;
    motivo: string;
    telefono?: string;
    email?: string; // NEW - Email opcional
    codigo_pais?: string; // NEW - Código de país para teléfono
    monto: number;
    adelanto?: number; // NEW - Adelanto pagado
    adeudo?: number; // NEW - Adeudo calculado automáticamente
    estado: string;
    notas?: string;
    servicio_id?: number; // NEW - ID del servicio/tratamiento
    servicio_nombre?: string; // NEW - Nombre del servicio (readonly)
    paciente_id?: string; // NEW - ID del paciente (custom format)
    created_at?: string;
    duracion?: number; // minutos
}

export interface AppointmentFilters {
    fecha_inicio?: string;
    fecha_fin?: string;
    profesional?: string;
    estado?: string;
    paciente?: string;
    limit?: number;
    offset?: number;
}

export interface AppointmentListResponse {
    total: number;
    appointments: Appointment[];
    limit: number;
    offset: number;
}

export interface ProfessionalStats {
    profesional: string;
    total_citas: number;
    total_ingresos: number;
    promedio_ingreso: number;
}

export interface StatusStats {
    estado: string;
    cantidad: number;
    porcentaje: number;
}

export interface TrendDataPoint {
    periodo: string; // "2025-11"
    total_citas: number;
    total_ingresos: number;
    promedio_ingreso: number;
}

export interface MedicalStats {
    total_appointments: number;
    total_revenue: number;
    avg_revenue: number;
    by_professional: ProfessionalStats[];
    by_status: StatusStats[];
    trend_data: TrendDataPoint[];
}

export const ESTADOS_VALIDOS = [
    'Programada',
    'Confirmada',
    'En proceso',
    'Completada',
    'Cancelada',
    'No Asistió',
    'Reagendar'
] as const;

export type EstadoCita = typeof ESTADOS_VALIDOS[number];

// --- Custom Tags & Events System ---

export interface CustomTagField {
    id: string;
    name: string;
    type: 'text' | 'select' | 'date' | 'number' | 'email' | 'textarea' | 'currency';
    options?: string[]; // For 'select' type
    required?: boolean;
    showInDashboard?: boolean;
}

export interface CustomTag {
    id: string;
    name: string;
    color: string;
    fields: CustomTagField[];
    countInDashboard?: boolean;
}

export interface CustomEvent {
    id: number | string;
    type: 'custom';
    tagId: string;
    fecha: string;
    hora: string;
    duracion: number;
    data: Record<string, any>; // Stores the values for the custom fields
}

export type AgendaItem = Appointment | CustomEvent;

// --- Pacientes ---

export interface Paciente {
    id: string; // Custom format: YY-DDXXX-NNN
    nombre_completo: string;
    telefono: string;
    codigo_pais: string;
    email?: string;
    fecha_nacimiento?: string;
    sexo?: 'M' | 'F';
    direccion?: string;
    notas?: string;
    created_at?: string;
}

export interface PacienteCreate extends Omit<Paciente, 'id' | 'created_at'> {}

// --- Servicios/Tratamientos ---

export interface Servicio {
    id: number;
    nombre: string;
    descripcion?: string;
    precio_base: number;
    duracion_minutos: number;
    num_sesiones: number;
    created_at?: string;
}

// --- Sesiones ---

export interface Sesion {
    id: number;
    appointment_id: number;
    num_sesion: number;
    fecha?: string;
    completada: boolean;
    notas?: string;
    created_at?: string;
}

// --- Pagos ---

export interface Pago {
    id?: number;
    appointment_id?: number;
    paciente_id?: string;
    monto: number;
    metodo_pago: 'efectivo' | 'tarjeta' | 'transferencia' | 'otro';
    concepto: string;
    fecha: string;
    notas?: string;
    created_at?: string;
}

export interface PagoCreate extends Omit<Pago, 'id' | 'created_at'> {}

// --- Autocomplete ---

export interface AutocompleteOption {
    value: string | number;
    label: string;
    extra?: any;
}
