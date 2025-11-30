/**
 * Servicio para Ventana de Listas
 * Maneja la comunicación con el endpoint /medical/patients/list
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface PatientListItem {
  paciente_nombre: string;
  paciente_id?: string;
  historial_id?: number;
  telefono?: string;
  ultima_cita_fecha?: string;
  proxima_cita_fecha?: string;
  proxima_sesion_fecha?: string;
  total_citas: number;
  total_sesiones: number;
  profesional?: string;
  tiene_historial: boolean;
  estado_cita?: string;
}

export interface ListFilters {
  search?: string;
  order_by?: 'nombre' | 'ultima_cita' | 'proxima_cita' | 'tiene_historial';
  order_dir?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

class MedicalListsService {
  /**
   * Obtiene lista de pacientes con búsqueda en tiempo real
   * @param filters Filtros de búsqueda y ordenamiento
   * @returns Lista de pacientes con datos unificados
   */
  async getPatientsList(filters?: ListFilters): Promise<PatientListItem[]> {
    const params = new URLSearchParams();

    if (filters) {
      if (filters.search) params.append('search', filters.search);
      if (filters.order_by) params.append('order_by', filters.order_by);
      if (filters.order_dir) params.append('order_dir', filters.order_dir);
      if (filters.limit) params.append('limit', filters.limit.toString());
      if (filters.offset) params.append('offset', filters.offset.toString());
    }

    const url = `${API_BASE_URL}/api/v1/medical/patients/list${params.toString() ? '?' + params : ''}`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        const error = await response.json().catch(() => ({
          detail: 'Error desconocido al cargar la lista de pacientes'
        }));
        throw new Error(error.detail || `Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      // Mapear respuesta del backend (PacienteResponse) a frontend (PatientListItem)
      return data.map((p: any) => ({
        paciente_nombre: `${p.nombre} ${p.apellido_paterno} ${p.apellido_materno || ''}`.trim(),
        paciente_id: p.id,
        telefono: p.telefono,
        // Datos simulados por ahora ya que el endpoint simple no devuelve stats
        total_citas: 0,
        total_sesiones: 0,
        tiene_historial: false,
        estado_cita: 'sin_cita'
      }));
    } catch (error) {
      console.error('Error fetching patients list:', error);
      throw error instanceof Error ? error : new Error('Error de conexión al cargar pacientes');
    }
  }

  /**
   * Búsqueda rápida de pacientes (usar con debounce)
   * @param searchTerm Término de búsqueda
   * @returns Lista de pacientes filtrados
   */
  async searchPatients(searchTerm: string): Promise<PatientListItem[]> {
    return this.getPatientsList({
      search: searchTerm,
      order_by: 'nombre',
      order_dir: 'asc',
      limit: 100
    });
  }

  /**
   * Obtener estadísticas rápidas de la lista de pacientes
   * @returns Estadísticas básicas
   */
  async getPatientsStats(): Promise<{
    total_pacientes: number;
    con_historial: number;
    solo_citas: number;
    citas_pendientes: number;
    proximas_citas: number;
  }> {
    try {
      const allPatients = await this.getPatientsList({ limit: 1000 });

      const stats = {
        total_pacientes: allPatients.length,
        con_historial: allPatients.filter(p => p.tiene_historial).length,
        solo_citas: allPatients.filter(p => !p.tiene_historial).length,
        citas_pendientes: allPatients.filter(p => p.estado_cita === 'pendiente').length,
        proximas_citas: allPatients.filter(p => p.proxima_cita_fecha).length
      };

      return stats;
    } catch (error) {
      console.error('Error calculating stats:', error);
      // Retornar stats por defecto en caso de error
      return {
        total_pacientes: 0,
        con_historial: 0,
        solo_citas: 0,
        citas_pendientes: 0,
        proximas_citas: 0
      };
    }
  }

  /**
   * Agrupar pacientes por categoría (con/sin historial)
   * @param patients Lista de pacientes
   * @returns Pacientes agrupados por categoría
   */
  groupPatientsByCategory(patients: PatientListItem[]): {
    withHistory: PatientListItem[];
    withoutHistory: PatientListItem[];
  } {
    return {
      withHistory: patients.filter(p => p.tiene_historial),
      withoutHistory: patients.filter(p => !p.tiene_historial)
    };
  }

  /**
   * Formatear fecha para mostrar en la UI
   * @param dateString Fecha en formato ISO
   * @returns Fecha formateada para mostrar
   */
  formatDate(dateString?: string): string {
    if (!dateString) return 'No programada';

    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  }

  /**
   * Obtener el color del estado de la cita
   * @param estado Estado de la cita
   * @returns Clase CSS para el color del estado
   */
  getEstadoColor(estado?: string): string {
    switch (estado?.toLowerCase()) {
      case 'completada':
        return 'text-green-600 bg-green-50';
      case 'confirmada':
        return 'text-blue-600 bg-blue-50';
      case 'pendiente':
        return 'text-yellow-600 bg-yellow-50';
      case 'cancelada':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  }

  /**
   * Obtener el texto del estado de la cita
   * @param estado Estado de la cita
   * @returns Texto del estado en español
   */
  getEstadoText(estado?: string): string {
    switch (estado?.toLowerCase()) {
      case 'completada':
        return 'Completada';
      case 'confirmada':
        return 'Confirmada';
      case 'pendiente':
        return 'Pendiente';
      case 'cancelada':
        return 'Cancelada';
      default:
        return 'Sin estado';
    }
  }
}

// Instancia singleton del servicio
export const medicalListsService = new MedicalListsService();