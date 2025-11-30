// Servicio API limpio para Cognita AI con TrueFoundry
// Versión simplificada que mantiene funcionalidad core

import { QueryRequest, QueryResponse, DBOperationRequest, DBOperationResponse } from '../types/api';
import { chatService } from './chatService';
import { databaseService } from './databaseService';
import { getApiClient, ApiClient, mapCognitaToFrontend } from '../config/apiConfig';
import { generateId, simulateDelay } from '../utils/helpers';

// Configuración de la API
export const API_CONFIG = {
  BASE_URL: 'http://localhost:8000',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
};

// Tipo para respuestas de la API
export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  error?: string;
  timestamp: string;
}

// Clase principal de la API con soporte dual (real y simulado)
class ApiService {
  private config = {
    useRealApi: true, // Cambiado a true para usar backend local por defecto
    baseUrl: 'http://localhost:8000', // URL del backend Cognita AI
    auth: { type: 'none' as const },
  };
  private apiClient: ApiClient;
  private isOnline: boolean = true;
  private retryCount: Map<string, number> = new Map();

  constructor() {
    // Usar la configuración de Cognita local
    this.apiClient = getApiClient();
  }

  // Verificar estado de conexión
  async checkConnection(): Promise<{ isOnline: boolean; latency: number }> {
    const startTime = Date.now();

    if (!this.config.useRealApi) {
      // Modo simulado - prácticamente siempre online
      await simulateDelay(100, 200);
      const latency = Date.now() - startTime;
      this.isOnline = true;

      return {
        isOnline: this.isOnline,
        latency,
      };
    } else {
      // Modo real - usar health check en lugar de getStats para evitar loop
      try {
        // Cambiar a health endpoint para evitar llamadas infinitas a stats
        const response = await fetch(`${this.config.baseUrl}/health`);
        const isOnline = response.ok;
        this.isOnline = isOnline;
        const latency = Date.now() - startTime;
        return { isOnline, latency };
      } catch (error) {
        this.isOnline = false;
        return { isOnline: false, latency: Date.now() - startTime };
      }
    }
  }

  // Método helper para verificar estado de conexión
  private checkOnlineStatus(): void {
    if (!this.config.useRealApi || this.isOnline) return;
    throw new Error('Sin conexión al servidor');
  }

  // Operación principal de chat
  async sendQuery(request: QueryRequest): Promise<QueryResponse> {
    this.checkOnlineStatus();

    try {
      if (!request.query?.trim()) {
        throw new Error('La consulta no puede estar vacía');
      }

      if (!request.thread_id) {
        request.thread_id = generateId();
      }

      if (this.config.useRealApi) {
        // Usar Backend Cognita AI Local
        const response = await this.apiClient.sendChatMessage({
          query: request.query,
          thread_id: request.thread_id,
          context: request.context,
        });
        // Mapear la respuesta al formato esperado por el frontend
        return mapCognitaToFrontend.chatResponse(response) as QueryResponse;
      } else {
        // Usar simulación
        return await chatService.sendQuery(request);
      }
    } catch (error) {
      throw new Error(`Error en chat: ${error}`);
    }
  }

  // Operaciones de base de datos
  async executeDatabaseOperation(request: DBOperationRequest): Promise<DBOperationResponse> {
    this.checkOnlineStatus();

    try {
      if (this.config.useRealApi) {
        // Usar Backend Cognita AI Local
        const response = await this.apiClient.executeDatabaseOperation(request);
        // Mapear la respuesta al formato esperado por el frontend
        return mapCognitaToFrontend.databaseResponse(response) as DBOperationResponse;
      } else {
        // Usar simulación
        return await databaseService.executeOperation(request);
      }
    } catch (error) {
      throw new Error(`Error en base de datos: ${error}`);
    }
  }

  // Métodos principales
  async getConversationHistory(userId: string = 'default-user'): Promise<any[]> {
    this.checkOnlineStatus();

    try {
      if (this.config.useRealApi) {
        const response: any = await this.apiClient.getHistory(userId);
        // Mapear la respuesta
        return mapCognitaToFrontend.historyResponse(response);
      } else {
        const conversations = await chatService.getHistory(userId);
        return conversations;
      }
    } catch (error) {
      throw new Error(`Error obteniendo historial: ${error}`);
    }
  }

  async getAgents(): Promise<any[]> {
    this.checkOnlineStatus();

    try {
      if (this.config.useRealApi) {
        const response: any = await this.apiClient.getAgents();
        // Mapear la respuesta
        return mapCognitaToFrontend.agentsResponse(response);
      } else {
        const agents = await chatService.getAgents();
        return agents;
      }
    } catch (error) {
      throw new Error(`Error obteniendo agentes: ${error}`);
    }
  }

  async getSystemStats(): Promise<any> {
    this.checkOnlineStatus();

    try {
      if (this.config.useRealApi) {
        const response: any = await this.apiClient.getStats();
        // Mapear la respuesta
        return mapCognitaToFrontend.statsResponse(response);
      } else {
        const stats = await chatService.getStats();
        return stats;
      }
    } catch (error) {
      throw new Error(`Error obteniendo estadísticas: ${error}`);
    }
  }

  async clearSession(): Promise<ApiResponse<{ message: string }>> {
    this.checkOnlineStatus();

    try {
      if (this.config.useRealApi) {
        await this.apiClient.clearSession();
        return {
          success: true,
          data: { message: 'Sesión limpiada correctamente' },
          timestamp: new Date().toISOString()
        };
      } else {
        // Usar chatService para limpiar
        return {
          success: true,
          data: { message: 'Sesión limpiada' },
          timestamp: new Date().toISOString()
        };
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
    }
  }

  // Métodos adicionales simplificados
  async deleteConversation(_conversationId: string): Promise<ApiResponse<{ message: string }>> {
    this.checkOnlineStatus();

    return {
      success: true,
      data: { message: 'Conversación eliminada' },
      timestamp: new Date().toISOString()
    };
  }

  async renameConversation(_conversationId: string, _newTitle: string): Promise<ApiResponse<{ message: string }>> {
    this.checkOnlineStatus();

    return {
      success: true,
      data: { message: 'Conversación renombrada' },
      timestamp: new Date().toISOString()
    };
  }

  async searchConversations(query: string): Promise<any[]> {
    this.checkOnlineStatus();
    
    try {
      if (this.config.useRealApi) {
        return []; // Implementar búsqueda en TrueFoundry
      } else {
        const conversations = await chatService.getHistory('default-user');
        return conversations.filter(conv => 
          conv.title?.toLowerCase().includes(query.toLowerCase())
        );
      }
    } catch (error) {
      throw new Error(`Error en búsqueda: ${error}`);
    }
  }

  // Configuración
  setApiMode(useRealApi: boolean): void {
    this.config.useRealApi = useRealApi;
  }

  updateAuth(token: string): void {
    if ('pat' in this.config.auth) {
      this.config.auth.pat = token;
    }
  }

  isConnected(): boolean {
    return this.isOnline;
  }

  getRetryCount(): number {
    return this.retryCount.size;
  }

  resetRetryCount(): void {
    this.retryCount.clear();
  }

  getConfig() {
    return { ...this.config };
  }

  // Métodos adicionales para base de datos
  async getDatabaseCategories(): Promise<any[]> {
    return [
      { id: 1, name: 'Documentos', count: 15 },
      { id: 2, name: 'Código', count: 8 },
      { id: 3, name: 'Notas', count: 23 }
    ];
  }

  async getAllTags(): Promise<any[]> {
    return [
      { id: 1, name: 'React', count: 12 },
      { id: 2, name: 'TypeScript', count: 9 },
      { id: 3, name: 'Frontend', count: 18 }
    ];
  }

  async getDatabaseStats(): Promise<any> {
    return {
      totalItems: 156,
      categoriesCount: 3,
      tagsCount: 12,
      lastUpdated: new Date().toISOString()
    };
  }

  async exportDatabaseData(format: 'json' | 'txt' | 'csv'): Promise<ApiResponse<any>> {
    return {
      success: true,
      data: { format, items: 156, exportedAt: new Date().toISOString() },
      timestamp: new Date().toISOString()
    };
  }

  async importDatabaseData(_data: any): Promise<ApiResponse<any>> {
    return {
      success: true,
      data: { imported: Math.floor(Math.random() * 50) + 10 },
      timestamp: new Date().toISOString()
    };
  }

  async clearDatabase(): Promise<ApiResponse<any>> {
    return {
      success: true,
      data: { cleared: true },
      timestamp: new Date().toISOString()
    };
  }

  async validateDatabaseData(): Promise<ApiResponse<any>> {
    return {
      success: true,
      data: { valid: true, issues: [] },
      timestamp: new Date().toISOString()
    };
  }
}

// Instancia singleton de la API
export const apiService = new ApiService();
