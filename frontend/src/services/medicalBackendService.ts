import { MedicalAssistantConfig } from './medicalAssistantLiveManager';

// =============================================================================
// TIPOS E INTERFACES
// =============================================================================

export interface MedicalData {
  patient_id: string;
  patient_name: string;
  medical_data: Record<string, any>;
  timestamp: Date;
  source: 'transcription' | 'form_auto_fill' | 'manual';
}

export interface MedicalSyncResult {
  success: boolean;
  data?: any;
  error?: string;
  sync_id: string;
}

export interface ConsultationData {
  id: string;
  patient_id: string;
  doctor_id: string;
  start_time: Date;
  end_time?: Date;
  transcript: string[];
  extracted_data: MedicalData[];
  status: 'active' | 'completed' | 'cancelled';
  medical_summary?: string;
}

// =============================================================================
// SERVICIO DE COMUNICACIÓN CON BACKEND MÉDICO
// =============================================================================

export class MedicalBackendService {
  private baseUrl: string;
  private apiKey: string;
  private listeners: { [event: string]: Function[] } = {};

  constructor(baseUrl: string = '/api', apiKey?: string) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey || '';
  }

  private async request(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const defaultHeaders = {
      'Content-Type': 'application/json',
      ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` })
    };

    const config = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers
      }
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`Error in medical request to ${endpoint}:`, error);
      throw error;
    }
  }

  // =============================================================================
  // GESTIÓN DE PACIENTES
  // =============================================================================

  /**
   * Obtener lista de pacientes
   */
  async getPatients(filters?: {
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<any[]> {
    const params = new URLSearchParams();
    if (filters?.search) params.append('search', filters.search);
    if (filters?.limit) params.append('limit', filters.limit.toString());
    if (filters?.offset) params.append('offset', filters.offset.toString());

    return this.request(`/patients?${params}`);
  }

  /**
   * Obtener datos de un paciente específico
   */
  async getPatient(patientId: string): Promise<any> {
    return this.request(`/patients/${patientId}`);
  }

  /**
   * Crear nuevo paciente
   */
  async createPatient(patientData: {
    name: string;
    phone?: string;
    email?: string;
    date_of_birth?: string;
    gender?: string;
    address?: string;
    emergency_contact?: string;
  }): Promise<any> {
    return this.request('/patients', {
      method: 'POST',
      body: JSON.stringify(patientData)
    });
  }

  /**
   * Actualizar datos de paciente
   */
  async updatePatient(patientId: string, updates: Record<string, any>): Promise<any> {
    return this.request(`/patients/${patientId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  // =============================================================================
  // GESTIÓN DE HISTORIALES MÉDICOS
  // =============================================================================

  /**
   * Obtener historial médico de un paciente
   */
  async getMedicalHistory(patientId: string): Promise<any> {
    return this.request(`/patients/${patientId}/medical-history`);
  }

  /**
   * Crear nuevo historial médico
   */
  async createMedicalHistory(historyData: {
    patient_id: string;
    chief_complaint: string;
    history_of_present_illness?: string;
    review_of_systems?: string;
    physical_exam_findings?: string;
    assessment?: string;
    treatment_plan?: string;
    allergies?: string[];
    current_medications?: any[];
    medical_conditions?: string[];
    family_history?: string;
    social_history?: string;
  }): Promise<any> {
    return this.request('/medical-histories', {
      method: 'POST',
      body: JSON.stringify(historyData)
    });
  }

  /**
   * Actualizar historial médico existente
   */
  async updateMedicalHistory(historyId: string, updates: Record<string, any>): Promise<any> {
    return this.request(`/medical-histories/${historyId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  // =============================================================================
  // GESTIÓN DE CITAS MÉDICAS
  // =============================================================================

  /**
   * Obtener citas de un paciente
   */
  async getAppointments(patientId?: string, dateRange?: {
    start_date: string;
    end_date: string;
  }): Promise<any[]> {
    let params = new URLSearchParams();
    if (patientId) params.append('patient_id', patientId);
    if (dateRange) {
      params.append('start_date', dateRange.start_date);
      params.append('end_date', dateRange.end_date);
    }

    return this.request(`/appointments?${params}`);
  }

  /**
   * Programar nueva cita médica
   */
  async scheduleAppointment(appointmentData: {
    patient_id: string;
    doctor_id: string;
    appointment_date: string;
    appointment_time: string;
    appointment_type: string;
    symptoms?: string;
    notes?: string;
    duration_minutes?: number;
  }): Promise<any> {
    return this.request('/appointments', {
      method: 'POST',
      body: JSON.stringify(appointmentData)
    });
  }

  /**
   * Actualizar estado de cita
   */
  async updateAppointmentStatus(appointmentId: string, status: string, notes?: string): Promise<any> {
    return this.request(`/appointments/${appointmentId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, notes })
    });
  }

  /**
   * Cancelar cita
   */
  async cancelAppointment(appointmentId: string, reason?: string): Promise<any> {
    return this.request(`/appointments/${appointmentId}/cancel`, {
      method: 'PUT',
      body: JSON.stringify({ reason })
    });
  }

  /**
   * Obtener horarios disponibles de un médico
   */
  async getAvailableSlots(doctorId: string, dateRange: {
    start_date: string;
    end_date: string;
  }): Promise<any[]> {
    const params = new URLSearchParams({
      doctor_id: doctorId,
      start_date: dateRange.start_date,
      end_date: dateRange.end_date
    });

    return this.request(`/appointments/available-slots?${params}`);
  }

  // =============================================================================
  // MÉTRICAS Y DASHBOARD MÉDICO
  // =============================================================================

  /**
   * Obtener métricas del dashboard médico
   */
  async getMedicalMetrics(metricType: string, timePeriod?: string): Promise<any> {
    const params = new URLSearchParams({
      metric_type: metricType,
      ...(timePeriod && { time_period: timePeriod })
    });

    return this.request(`/medical-metrics?${params}`);
  }

  /**
   * Obtener estadísticas de ocupación
   */
  async getOccupancyStats(dateRange?: {
    start_date: string;
    end_date: string;
  }): Promise<any> {
    const params = new URLSearchParams();
    if (dateRange) {
      params.append('start_date', dateRange.start_date);
      params.append('end_date', dateRange.end_date);
    }

    return medicalRequest(`/medical-metrics/occupancy?${params}`);
  }

  /**
   * Obtener alertas médicas
   */
  async getMedicalAlerts(): Promise<any[]> {
    return this.request('/medical-alerts');
  }

  /**
   * Marcar alerta como vista
   */
  async markAlertAsViewed(alertId: string): Promise<any> {
    return this.request(`/medical-alerts/${alertId}/viewed`, {
      method: 'PUT'
    });
  }

  // =============================================================================
  // CONSULTAS Y TRANSCRIPCIONES
  // =============================================================================

  /**
   * Guardar nueva consulta médica
   */
  async saveConsultation(consultationData: ConsultationData): Promise<any> {
    return this.request('/consultations', {
      method: 'POST',
      body: JSON.stringify(consultationData)
    });
  }

  /**
   * Obtener consultas de un paciente
   */
  async getPatientConsultations(patientId: string, limit?: number): Promise<any[]> {
    const params = new URLSearchParams({ patient_id: patientId });
    if (limit) params.append('limit', limit.toString());

    return this.request(`/consultations?${params}`);
  }

  /**
   * Actualizar transcripción de consulta
   */
  async updateConsultationTranscript(consultationId: string, transcript: string): Promise<any> {
    return this.request(`/consultations/${consultationId}/transcript`, {
      method: 'PUT',
      body: JSON.stringify({ transcript })
    });
  }

  /**
   * Sincronizar datos extraídos de transcripción
   */
  async syncExtractedData(data: MedicalData[]): Promise<MedicalSyncResult> {
    try {
      const response = await this.request('/medical-data/sync', {
        method: 'POST',
        body: JSON.stringify({ data })
      });

      return {
        success: true,
        data: response,
        sync_id: response.sync_id || `sync_${Date.now()}`
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        sync_id: `sync_${Date.now()}`
      };
    }
  }

  // =============================================================================
  // MEDICAMENTOS Y TRATAMIENTOS
  // =============================================================================

  /**
   * Obtener medicamentos de un paciente
   */
  async getPatientMedications(patientId: string): Promise<any[]> {
    return this.request(`/patients/${patientId}/medications`);
  }

  /**
   * Prescribir nuevo medicamento
   */
  async prescribeMedication(prescriptionData: {
    patient_id: string;
    medication_name: string;
    dosage: string;
    frequency: string;
    route: string;
    duration: string;
    instructions: string;
    prescriber: string;
  }): Promise<any> {
    return this.request('/medications/prescribe', {
      method: 'POST',
      body: JSON.stringify(prescriptionData)
    });
  }

  /**
   * Actualizar régimen de medicamentos
   */
  async updateMedicationRegime(patientId: string, updates: {
    medications_to_add?: any[];
    medications_to_remove?: string[];
    dosage_changes?: Record<string, any>;
  }): Promise<any> {
    return this.request(`/patients/${patientId}/medications/regime`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  // =============================================================================
  // REPORTES MÉDICOS
  // =============================================================================

  /**
   * Generar reporte médico
   */
  async generateMedicalReport(reportData: {
    report_type: string;
    patient_id?: string;
    date_range?: {
      start_date: string;
      end_date: string;
    };
    include_charts?: boolean;
    sections_to_include?: string[];
  }): Promise<any> {
    return this.request('/medical-reports/generate', {
      method: 'POST',
      body: JSON.stringify(reportData)
    });
  }

  /**
   * Obtener reportes existentes
   */
  async getMedicalReports(filters?: {
    patient_id?: string;
    report_type?: string;
    date_range?: {
      start_date: string;
      end_date: string;
    };
  }): Promise<any[]> {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.patient_id) params.append('patient_id', filters.patient_id);
      if (filters.report_type) params.append('report_type', filters.report_type);
      if (filters.date_range) {
        params.append('start_date', filters.date_range.start_date);
        params.append('end_date', filters.date_range.end_date);
      }
    }

    return this.request(`/medical-reports?${params}`);
  }

  // =============================================================================
  // EVENTOS Y LISTENERS
  // =============================================================================

  /**
   * Registrar listener para eventos
   */
  on(event: string, callback: Function) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  /**
   * Remover listener
   */
  off(event: string, callback: Function) {
    if (this.listeners[event]) {
      const index = this.listeners[event].indexOf(callback);
      if (index > -1) {
        this.listeners[event].splice(index, 1);
      }
    }
  }

  /**
   * Emitir evento
   */
  private emit(event: string, data: any) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
  }

  // =============================================================================
  // UTILIDADES
  // =============================================================================

  /**
   * Verificar conectividad con el backend
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.request('/health');
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Obtener configuración del sistema
   */
  async getSystemConfig(): Promise<any> {
    return this.request('/system/config');
  }

  /**
   * Actualizar configuración del asistente
   */
  async updateAssistantConfig(config: Partial<MedicalAssistantConfig>): Promise<any> {
    return this.request('/system/assistant-config', {
      method: 'PUT',
      body: JSON.stringify(config)
    });
  }
}

// Instancia singleton del servicio
export const medicalBackendService = new MedicalBackendService();