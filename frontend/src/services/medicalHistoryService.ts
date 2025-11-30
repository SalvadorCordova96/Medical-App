/**
 * Medical History Service
 * Servicio para comunicarse con la API de historiales médicos
 */

import {
  MedicalHistory,
  MedicalHistoryCreate,
  MedicalHistoryUpdate,
  MedicalHistoryListResponse,
  MedicalHistoryStats,
  MedicalHistorySearchParams
} from '../types/medicalHistory';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class MedicalHistoryService {
  /**
   * Obtener listado de historiales con paginación y filtros
   */
  async getHistories(params?: MedicalHistorySearchParams): Promise<MedicalHistoryListResponse> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.page_size) queryParams.append('page_size', params.page_size.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.sexo) queryParams.append('sexo', params.sexo);
    if (params?.con_alergias !== undefined) queryParams.append('con_alergias', params.con_alergias.toString());
    
    const response = await fetch(
      `${API_BASE_URL}/api/v1/medical-history/histories?${queryParams.toString()}`
    );
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
      throw new Error(error.detail || `Error ${response.status}`);
    }
    
    return response.json();
  }

  /**
   * Obtener un historial específico por ID
   */
  async getHistory(id: number): Promise<MedicalHistory> {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/medical-history/histories/${id}`
    );
    
    if (!response.ok) {
      throw new Error(`Error al obtener historial: ${response.statusText}`);
    }
    
    return response.json();
  }

  /**
   * Crear un nuevo historial médico
   */
  async createHistory(history: MedicalHistoryCreate): Promise<MedicalHistory> {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/medical-history/histories`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(history),
      }
    );
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Error al crear historial');
    }
    
    return response.json();
  }

  /**
   * Actualizar un historial existente
   */
  async updateHistory(id: number, history: MedicalHistoryUpdate): Promise<MedicalHistory> {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/medical-history/histories/${id}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(history),
      }
    );
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Error al actualizar historial');
    }
    
    return response.json();
  }

  /**
   * Eliminar un historial
   */
  async deleteHistory(id: number): Promise<void> {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/medical-history/histories/${id}`,
      {
        method: 'DELETE',
      }
    );
    
    if (!response.ok) {
      throw new Error(`Error al eliminar historial: ${response.statusText}`);
    }
  }

  /**
   * Obtener estadísticas generales
   */
  async getStats(): Promise<MedicalHistoryStats> {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/medical-history/stats`
    );
    
    if (!response.ok) {
      throw new Error(`Error al obtener estadísticas: ${response.statusText}`);
    }
    
    return response.json();
  }

  /**
   * Buscar historiales por nombre de paciente
   */
  async searchByPatientName(name: string): Promise<MedicalHistory[]> {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/medical-history/search/${encodeURIComponent(name)}`
    );
    
    if (!response.ok) {
      throw new Error(`Error en búsqueda: ${response.statusText}`);
    }
    
    return response.json();
  }

  /**
   * Calcular IMC (Índice de Masa Corporal)
   */
  calculateIMC(peso: number, talla: number): number {
    // talla en cm, convertir a metros
    const tallaMetros = talla / 100;
    const imc = peso / (tallaMetros * tallaMetros);
    return Math.round(imc * 100) / 100; // 2 decimales
  }

  /**
   * Calcular edad a partir de fecha de nacimiento
   */
  calculateAge(birthDate: string): number {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  }
}

export const medicalHistoryService = new MedicalHistoryService();
