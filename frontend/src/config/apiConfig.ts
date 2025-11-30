// Configuración de APIs para CognitaAI
// Permite alternar entre modo simulado y APIs reales de TrueFoundry

export interface ApiConfig {
  // Modo de operación
  useRealApi: boolean;
  
  // URL base de TrueFoundry
  baseUrl: string;
  
  // Configuración de autenticación TrueFoundry
  auth: {
    type: 'bearer' | 'api-key' | 'pat' | 'vat' | 'none';
    token?: string;
    apiKey?: string;
    pat?: string; // Personal Access Token
    vat?: string; // Virtual Access Token
    username?: string;
    password?: string;
  };
  
  // Configuración de tiempo de espera y reintentos
  timeout: number;
  retryAttempts: number;
  retryDelay: number;
  
  // Configuración de CORS
  cors: {
    enabled: boolean;
    allowedOrigins: string[];
  };
  
  // Configuración de modelos LLM
  modelConfig: {
    defaultModel: string;
    temperature: number;
    maxTokens: number;
    topP: number;
  };
}

// Configuración por defecto (modo simulado)
export const defaultApiConfig: ApiConfig = {
  useRealApi: false, // Cambiar a true para usar APIs reales de TrueFoundry

  // URL base de TrueFoundry (ejemplo: https://truefoundry-abc1234.truefoundry.com)
  baseUrl: 'https://cognita.truefoundry.com',

  auth: {
    type: 'pat', // Personal Access Token para TrueFoundry
    pat: '', // Las variables de entorno se configuran en el .env file
  },
  
  timeout: 30000,
  retryAttempts: 3,
  retryDelay: 1000,
  
  cors: {
    enabled: true,
    allowedOrigins: [
      'https://cognita.truefoundry.com', 
      'https://*.truefoundry.com', 
      'http://localhost:3000',
      'http://localhost:5173'
    ],
  },
  
  modelConfig: {
    defaultModel: 'gpt-4o-mini', // Modelo por defecto en TrueFoundry
    temperature: 0.7,
    maxTokens: 1000,
    topP: 1.0,
  },
};

// Configuración para desarrollo local con APIs reales de TrueFoundry
export const devConfigWithRealApi: ApiConfig = {
  ...defaultApiConfig,
  useRealApi: true,

  // URL local de TrueFoundry development
  baseUrl: 'http://localhost:8080',

  auth: {
    type: 'pat',
    pat: 'tf_dev_token_12345', // Token de desarrollo local
  },

  timeout: 10000,
  cors: {
    enabled: false, // Permitir CORS en desarrollo local
    allowedOrigins: ['http://localhost:3000', 'http://localhost:5173'],
  },
};

// Configuración para backend local de Cognita AI
export const cognitaLocalConfig: ApiConfig = {
  useRealApi: true,
  baseUrl: 'http://localhost:8000', // URL de tu backend Cognita AI
  auth: {
    type: 'none', // No requiere autenticación
  },
  timeout: 30000,
  retryAttempts: 3,
  retryDelay: 1000,
  cors: {
    enabled: true,
    allowedOrigins: [
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5173'
    ],
  },
  modelConfig: {
    defaultModel: 'gpt-4o-mini',
    temperature: 0.7,
    maxTokens: 1000,
    topP: 1.0,
  },
};

// Obtener configuración actual
export const getApiConfig = (): ApiConfig => {
  const mode = import.meta.env.VITE_API_MODE || 'simulated';

  switch (mode) {
    case 'cognita-local':
      return cognitaLocalConfig;
    case 'real':
      return devConfigWithRealApi;
    case 'simulated':
    default:
      return defaultApiConfig;
  }
};

// Configuración para diferentes entornos
export const getEnvironmentConfig = () => {
  const env = import.meta.env.MODE || 'development';

  switch (env) {
    case 'production':
      return {
        ...defaultApiConfig,
        useRealApi: import.meta.env.VITE_USE_REAL_API === 'true',
        auth: {
          ...defaultApiConfig.auth,
          token: import.meta.env.VITE_API_TOKEN || '',
        },
      };
    case 'development':
      return cognitaLocalConfig; // Usar backend local por defecto en desarrollo
    default:
      return defaultApiConfig;
  }
};

// Utilidades para APIs de TrueFoundry
export class ApiClient {
  private config: ApiConfig;
  
  constructor(config: ApiConfig) {
    this.config = config;
  }
  
  private getEndpointUrl(endpoint: string): string {
    // Mapear endpoints de Cognita AI
    const endpointMap: Record<string, string> = {
      'chat': `${this.config.baseUrl}/api/v1/query`, // Chat endpoint en backend
      'database': `${this.config.baseUrl}/api/v1/database`, // Database endpoint en backend
      'history': `${this.config.baseUrl}/api/v1/history`, // History endpoint (sin user_id)
      'agents': `${this.config.baseUrl}/api/v1/stats`, // Usar stats como proxy para agentes
      'stats': `${this.config.baseUrl}/api/v1/stats`, // Stats endpoint en backend
      'session': `${this.config.baseUrl}/api/session/clear`,
      'health': `${this.config.baseUrl}/health`,
      'root': `${this.config.baseUrl}/`,
    };

    return endpointMap[endpoint] || `${this.config.baseUrl}/api/${endpoint}`;
  }
  
  private async makeRequest<T>(
    endpoint: string, 
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
    data?: any,
    retries = this.config.retryAttempts,
    conversationId?: string
  ): Promise<T> {
    const url = this.getEndpointUrl(endpoint);
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    // Agregar autenticación específica de TrueFoundry (solo si es necesaria)
    if (this.config.auth.type === 'pat' && this.config.auth.pat) {
      headers['Authorization'] = `Bearer ${this.config.auth.pat}`;
      headers['X-PAT'] = this.config.auth.pat;
    } else if (this.config.auth.type === 'vat' && this.config.auth.vat) {
      headers['Authorization'] = `Bearer ${this.config.auth.vat}`;
      headers['X-VAT'] = this.config.auth.vat;
    } else if (this.config.auth.type === 'bearer' && this.config.auth.token) {
      headers['Authorization'] = `Bearer ${this.config.auth.token}`;
    } else if (this.config.auth.type === 'api-key' && this.config.auth.apiKey) {
      headers['X-API-Key'] = this.config.auth.apiKey;
    }
    // No agregar headers si auth.type es 'none' (para backend local de Cognita)
    
    // Agregar header de conversación para TrueFoundry
    if (conversationId) {
      headers['X-TFY-CONVERSATION-ID'] = conversationId;
    }
    
    // Headers específicos para datos científicos/ML
    headers['X-TFY-SOURCE'] = 'cognita-frontend';
    headers['X-TFY-CLIENT'] = 'cognita-ai-chat';
    headers['X-TFY-VERSION'] = '1.0.0';
    
    try {
      const response = await fetch(url, {
        method,
        headers,
        body: data ? JSON.stringify(data) : undefined,
        signal: AbortSignal.timeout(this.config.timeout),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`TrueFoundry API ${response.status}: ${response.statusText} - ${errorText}`);
      }
      
      return await response.json();
    } catch (error) {
      if (retries > 0 && this.config.retryAttempts > 0) {
        await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        return this.makeRequest(endpoint, method, data, retries - 1, conversationId);
      }
      
      throw error;
    }
  }
  
  // Métodos específicos para cada endpoint
  async sendChatMessage(data: { query: string; thread_id?: string; context?: any }) {
    // Formatear datos para Cognita AI Backend
    const cognitaData = {
      query: data.query,
      user_id: data.thread_id || 'anonymous', // Usar thread_id como user_id si no hay user_id específico
      context: data.context || {},
      new_session: false
    };

    return this.makeRequest('chat', 'POST', cognitaData, 3);
  }
  
  async executeDatabaseOperation(data: any) {
    return this.makeRequest('database', 'POST', data);
  }
  
  async getHistory(userId: string) {
    return this.makeRequest('history', 'GET', undefined, 3, userId);
  }
  
  async getAgents() {
    return this.makeRequest('agents', 'GET');
  }
  
  async getStats() {
    return this.makeRequest('stats', 'GET');
  }
  
  async clearSession(params?: { user_id?: string; thread_id?: string }) {
    const data = {
      user_id: params?.user_id || 'anonymous',
      thread_id: params?.thread_id
    };
    return this.makeRequest('session', 'POST', data);
  }
  
  // Métodos adicionales específicos de TrueFoundry
  async getArtifacts(conversationId?: string) {
    return this.makeRequest('artifacts', 'GET', undefined, 3, conversationId);
  }
  
  async uploadData(data: FormData, conversationId?: string) {
    return this.makeRequest('artifacts', 'POST', data, 3, conversationId);
  }
  
  async getUserProfile() {
    return this.makeRequest('users', 'GET');
  }
}

// Exportar instancia configurada
export const getApiClient = (): ApiClient => {
  return new ApiClient(getEnvironmentConfig());
};

// Tipos de respuesta esperados de APIs reales
export interface RealApiResponse<T = any> {
  success: boolean;
  data: T;
  error?: string;
  timestamp: string;
  metadata?: {
    processing_time?: number;
    request_id?: string;
    version?: string;
  };
}

// Mapeo de datos del backend de Cognita AI al formato esperado por el frontend
export const mapCognitaToFrontend = {
  // Mapear respuesta del backend a formato frontend
  chatResponse: (backendResponse: any) => {
    // El backend retorna: { query, response, thread_id, nodes_executed, db_results }
    // NO incluye "success" o "agents_used" directamente
    const success = backendResponse.success !== false; // Asumir éxito a menos que explícitamente sea false
    const agentsUsed = backendResponse.agents_used || backendResponse.nodes_executed || [];

    return {
      success,
      data: {
        response: backendResponse.response,
        thread_id: backendResponse.thread_id,
        execution_nodes: agentsUsed.map((name: string) => ({
          id: name,
          name: name,
          type: name,
          status: 'completed',
          execution_time: 0,
        })),
        emotion_detected: {
          primary_emotion: 'neutral',
          confidence: 0.5,
          emotions: {},
          sentiment: 'neutral' as const,
        },
        processing_time: 1000,
        timestamp: backendResponse.timestamp || new Date().toISOString(),
      },
      error: success ? undefined : 'Error en la respuesta',
    };
  },

  // Mapear solicitud frontend a formato backend
  chatRequest: (frontendRequest: any) => {
    return {
      query: frontendRequest.query,
      user_id: frontendRequest.thread_id || 'anonymous',
      context: frontendRequest.context || {},
      new_session: false,
    };
  },

  // Mapear respuesta de base de datos
  databaseResponse: (backendResponse: any) => ({
    success: backendResponse.success,
    data: backendResponse.results || backendResponse,
    error: backendResponse.success ? undefined : backendResponse.message,
  }),

  // Mapear historial
  historyResponse: (backendResponse: any) => {
    // El backend retorna { user_id: string, history: any[] }
    return backendResponse.history || [];
  },

  // Mapear agentes
  agentsResponse: (backendResponse: any) => {
    // El backend retorna un objeto con los agentes
    return Object.entries(backendResponse).map(([key, agent]: [string, any]) => ({
      id: key,
      name: agent.name || key,
      description: agent.description || '',
      status: agent.status || 'active',
      capabilities: [agent.type || 'conversational'],
    }));
  },

  // Mapear estadísticas
  statsResponse: (backendResponse: any) => ({
    total_conversations: 0,
    total_messages: 0,
    avg_response_time: 0,
    success_rate: 100,
    system_health: 'healthy' as const,
    uptime: '0',
    version: backendResponse.version || '2.1.0',
  }),
};

// Mapeo de datos simulados a formato de API real (mantener para compatibilidad)
export const mapSimulationToReal = {
  chatResponse: (mockData: any) => ({
    success: true,
    data: {
      response: mockData.response,
      thread_id: mockData.thread_id,
      execution_nodes: mockData.execution_nodes || [],
      emotion_detected: mockData.emotion_detected || { primary_emotion: 'neutral', confidence: 0.5 },
      processing_time: mockData.processing_time || Math.floor(Math.random() * 2000) + 500,
      timestamp: new Date().toISOString(),
    },
    timestamp: new Date().toISOString(),
    metadata: {
      processing_time: mockData.processing_time || Math.floor(Math.random() * 2000) + 500,
      request_id: `req_${Date.now()}`,
      version: '1.0.0',
    },
  }),

  databaseResponse: (mockData: any) => ({
    success: true,
    data: mockData,
    timestamp: new Date().toISOString(),
    metadata: {
      request_id: `req_${Date.now()}`,
      version: '1.0.0',
    },
  }),
};