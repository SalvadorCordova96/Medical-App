/**
 * Servicio de API para datos médicos
 * Cliente para endpoints de citas médicas
 */

import {
    Appointment,
    AppointmentFilters,
    AppointmentListResponse,
    MedicalStats,
    Paciente,
    PacienteCreate,
    Servicio,
    Sesion,
    Pago,
    PagoCreate,
    AutocompleteOption
} from '../types/medical';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const MEDICAL_BASE = `${API_BASE_URL}/api/v1/medical`;

class MedicalService {
    /**
     * Obtiene lista de citas con filtros opcionales
     */
    async getAppointments(filters?: AppointmentFilters): Promise<AppointmentListResponse> {
        const params = new URLSearchParams();

        if (filters) {
            if (filters.fecha_inicio) params.append('fecha_inicio', filters.fecha_inicio);
            if (filters.fecha_fin) params.append('fecha_fin', filters.fecha_fin);
            if (filters.profesional) params.append('profesional', filters.profesional);
            if (filters.estado) params.append('estado', filters.estado);
            if (filters.paciente) params.append('paciente', filters.paciente);
            if (filters.limit) params.append('limit', filters.limit.toString());
            if (filters.offset) params.append('offset', filters.offset.toString());
        }

        const url = `${MEDICAL_BASE}/appointments${params.toString() ? '?' + params.toString() : ''}`;

        const response = await fetch(url);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    /**
     * Crea una nueva cita
     */
    async createAppointment(appointment: Omit<Appointment, 'id' | 'created_at'>): Promise<Appointment> {
        const response = await fetch(`${MEDICAL_BASE}/appointments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(appointment),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    /**
     * Actualiza una cita existente
     */
    async updateAppointment(
        id: number,
        data: Partial<Omit<Appointment, 'id' | 'created_at'>>
    ): Promise<Appointment> {
        const response = await fetch(`${MEDICAL_BASE}/appointments/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    /**
     * Elimina una cita
     */
    async deleteAppointment(id: number): Promise<void> {
        const response = await fetch(`${MEDICAL_BASE}/appointments/${id}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }
    }

    /**
     * Obtiene estadísticas agregadas
     */
    async getStats(filters?: {
        fecha_inicio?: string;
        fecha_fin?: string;
    }): Promise<MedicalStats> {
        const params = new URLSearchParams();

        if (filters) {
            if (filters.fecha_inicio) params.append('fecha_inicio', filters.fecha_inicio);
            if (filters.fecha_fin) params.append('fecha_fin', filters.fecha_fin);
        }

        const url = `${MEDICAL_BASE}/stats${params.toString() ? '?' + params.toString() : ''}`;

        const response = await fetch(url);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    // ============================================================================
    // PACIENTES
    // ============================================================================

    /**
     * Crea un nuevo paciente (genera ID automáticamente)
     */
    async createPaciente(paciente: PacienteCreate): Promise<Paciente> {
        const response = await fetch(`${MEDICAL_BASE}/pacientes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(paciente),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    // ============================================================================
    // SERVICIOS/TRATAMIENTOS
    // ============================================================================

    /**
     * Obtiene lista de servicios disponibles
     */
    async getServicios(): Promise<Servicio[]> {
        const response = await fetch(`${MEDICAL_BASE}/servicios`);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    // ============================================================================
    // PROFESIONALES (AUTOCOMPLETE)
    // ============================================================================

    /**
     * Obtiene lista de profesionales para autocomplete
     */
    async getProfesionalesAutocomplete(query?: string): Promise<AutocompleteOption[]> {
        const params = new URLSearchParams();
        if (query) params.append('query', query);

        const url = `${MEDICAL_BASE}/profesionales/autocomplete${params.toString() ? '?' + params.toString() : ''}`;

        const response = await fetch(url);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    /**
     * Obtiene configuración de servicios (para dropdowns)
     */
    async getServicesConfig(): Promise<any[]> {
        const response = await fetch(`${API_BASE_URL}/api/v1/medical/config/services`);
        if (!response.ok) throw new Error('Error fetching services config');
        return response.json();
    }

    /**
     * Obtiene configuración de profesionales (para dropdowns)
     */
    async getProfessionalsConfig(): Promise<any[]> {
        const response = await fetch(`${API_BASE_URL}/api/v1/medical/config/professionals`);
        if (!response.ok) throw new Error('Error fetching professionals config');
        return response.json();
    }

    // ============================================================================
    // SESIONES
    // ============================================================================

    /**
     * Obtiene sesiones de una cita
     */
    async getSesionesByAppointment(appointmentId: number): Promise<Sesion[]> {
        const response = await fetch(`${MEDICAL_BASE}/sesiones/${appointmentId}`);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    /**
     * Actualiza una sesión
     */
    async updateSesion(id: number, data: Partial<Sesion>): Promise<Sesion> {
        const response = await fetch(`${MEDICAL_BASE}/sesiones/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    // ============================================================================
    // PAGOS
    // ============================================================================

    /**
     * Registra un nuevo pago
     */
    async createPago(pago: PagoCreate): Promise<Pago> {
        const response = await fetch(`${MEDICAL_BASE}/pagos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(pago),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    /**
     * Exporta datos a Excel
     */
    async exportToExcel(appointments: Appointment[]): Promise<void> {
        const XLSX = await import('xlsx');
        const FileSaver = await import('file-saver');

        // Preparar datos para Excel
        const data = appointments.map(apt => ({
            'ID': apt.id,
            'Fecha': apt.fecha,
            'Hora': apt.hora || '',
            'Día': apt.dia_semana || '',
            'Paciente': apt.paciente,
            'Profesional': apt.profesional,
            'Motivo': apt.motivo,
            'Teléfono': apt.telefono || '',
            'Monto': apt.monto,
            'Estado': apt.estado,
            'Notas': apt.notas || ''
        }));

        // Crear workbook
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Citas');

        // Generar archivo
        const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

        // Descargar
        const fileName = `citas_${new Date().toISOString().split('T')[0]}.xlsx`;
        FileSaver.saveAs(blob, fileName);
    }

    /**
     * Importa datos desde Excel
     */
    async importFromExcel(file: File): Promise<Appointment[]> {
        const XLSX = await import('xlsx');

        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const data = e.target?.result;
                    const workbook = XLSX.read(data, { type: 'binary' });
                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet);

                    // Mapear datos de Excel a formato Appointment
                    const appointments: Appointment[] = jsonData.map((row: any) => ({
                        fecha: row['Fecha'] || row['fecha'],
                        hora: row['Hora'] || row['hora'],
                        dia_semana: row['Día'] || row['dia_semana'],
                        paciente: row['Paciente'] || row['paciente'],
                        profesional: row['Profesional'] || row['profesional'],
                        motivo: row['Motivo'] || row['motivo'],
                        telefono: row['Teléfono'] || row['telefono'],
                        monto: parseFloat(row['Monto'] || row['monto'] || 0),
                        estado: row['Estado'] || row['estado'] || 'Programada',
                        notas: row['Notas'] || row['notas']
                    }));

                    resolve(appointments);
                } catch (error) {
                    reject(new Error('Error procesando archivo Excel'));
                }
            };

            reader.onerror = () => reject(new Error('Error leyendo archivo'));
            reader.readAsBinaryString(file);
        });
    }
}

export const medicalService = new MedicalService();
