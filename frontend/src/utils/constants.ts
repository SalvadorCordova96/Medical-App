// Constantes y configuraciones de la aplicación

import { Conversation, Message, SystemStats, Agent, DatabaseItem } from '../types/chat';

// API Configuration
export const API_CONFIG = {
  BASE_URL: 'http://localhost:8000',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
};

// Mock Data
export const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-1',
    title: 'Consulta sobre base de datos',
    timestamp: '2025-11-09T18:30:00Z',
    last_message: '¿Puedes explicarme cómo funciona el sistema de gestión de datos?',
    message_count: 5,
    messages: [
      {
        id: 'msg-1',
        role: 'user',
        content: 'Hola, necesito información sobre el sistema de base de datos',
        timestamp: '2025-11-09T18:25:00Z',
      },
      {
        id: 'msg-2',
        role: 'assistant',
        content: '¡Hola! Te ayudo con información sobre el sistema de base de datos. ¿Qué aspecto específico te interesa más?',
        timestamp: '2025-11-09T18:25:15Z',
        execution_nodes: [
          {
            id: 'node-1',
            name: 'QueryProcessor',
            type: 'processor',
            status: 'completed',
            execution_time: 150,
          },
          {
            id: 'node-2',
            name: 'DatabaseConnector',
            type: 'connector',
            status: 'completed',
            execution_time: 200,
          },
        ],
        emotion_detected: {
          primary_emotion: 'curiosity',
          confidence: 0.85,
          emotions: { curiosity: 0.85, neutral: 0.15 },
          sentiment: 'neutral',
        },
        processing_time: 350,
      },
    ],
  },
  {
    id: 'conv-2',
    title: 'Configuración de sistema',
    timestamp: '2025-11-09T17:15:00Z',
    last_message: '¿Cómo configuro los parámetros del sistema?',
    message_count: 3,
    messages: [
      {
        id: 'msg-3',
        role: 'user',
        content: '¿Cómo configuro los parámetros del sistema?',
        timestamp: '2025-11-09T17:10:00Z',
      },
      {
        id: 'msg-4',
        role: 'assistant',
        content: 'Para configurar los parámetros del sistema, necesitas acceder al panel de administración. ¿Qué parámetro específico deseas configurar?',
        timestamp: '2025-11-09T17:10:20Z',
        execution_nodes: [
          {
            id: 'node-3',
            name: 'ConfigParser',
            type: 'parser',
            status: 'completed',
            execution_time: 120,
          },
        ],
        emotion_detected: {
          primary_emotion: 'neutral',
          confidence: 0.9,
          emotions: { neutral: 0.9 },
          sentiment: 'neutral',
        },
        processing_time: 120,
      },
    ],
  },
];

export const MOCK_SYSTEM_STATS: SystemStats = {
  total_conversations: 42,
  total_messages: 156,
  avg_response_time: 1.2,
  success_rate: 98.5,
  system_health: 'healthy',
  uptime: '15d 8h 32m',
  version: '2.1.0',
};

export const MOCK_AGENTS: Agent[] = [
  {
    id: 'agent-1',
    name: 'Consultor Principal',
    description: 'Agente especializado en consultas generales y asistencia técnica',
    status: 'active',
    capabilities: ['chat', 'database', 'analytics'],
  },
  {
    id: 'agent-2',
    name: 'Analista de Datos',
    description: 'Especializado en análisis de información y reportes',
    status: 'active',
    capabilities: ['analytics', 'visualization', 'reporting'],
  },
  {
    id: 'agent-3',
    name: 'Configurador del Sistema',
    description: 'Gestiona configuraciones y ajustes del sistema',
    status: 'active',
    capabilities: ['configuration', 'admin', 'maintenance'],
  },
];

export const MOCK_DATABASE_ITEMS: DatabaseItem[] = [
  {
    id: 'db-1',
    title: 'Configuración Principal',
    content: {
      database: 'PostgreSQL',
      host: 'localhost',
      port: 5432,
      ssl: true,
    },
    category: 'configuración',
    tags: ['database', 'config', 'principal'],
    created_at: '2025-11-09T10:00:00Z',
    updated_at: '2025-11-09T15:30:00Z',
    metadata: { priority: 'high' },
  },
  {
    id: 'db-2',
    title: 'Usuarios Activos',
    content: {
      total: 156,
      active_today: 42,
      new_this_week: 12,
    },
    category: 'estadísticas',
    tags: ['usuarios', 'estadísticas', 'actividad'],
    created_at: '2025-11-09T09:00:00Z',
    updated_at: '2025-11-09T18:00:00Z',
    metadata: { last_update: '2025-11-09T18:00:00Z' },
  },
  {
    id: 'db-3',
    title: 'Logs del Sistema',
    content: {
      total_entries: 1047,
      errors_today: 3,
      warnings_today: 8,
      info_today: 156,
    },
    category: 'logs',
    tags: ['logs', 'sistema', 'monitoreo'],
    created_at: '2025-11-09T00:00:00Z',
    updated_at: '2025-11-09T18:45:00Z',
    metadata: { level: 'info' },
  },
];

// Theme Configuration
export const THEME_CONFIG = {
  colors: {
    primary: {
      light: '#3b82f6',
      dark: '#60a5fa',
    },
    background: {
      light: '#ffffff',
      dark: '#0a0a0a',
    },
    surface: {
      light: 'rgba(255, 255, 255, 0.95)',
      dark: 'rgba(0, 0, 0, 0.95)',
    },
    text: {
      primary: {
        light: '#1a1a1a',
        dark: '#ffffff',
      },
      secondary: {
        light: '#666666',
        dark: '#cccccc',
      },
    },
    border: {
      light: 'rgba(0, 0, 0, 0.1)',
      dark: 'rgba(255, 255, 255, 0.1)',
    },
  },
  effects: {
    glow: '0 0 20px rgba(59, 130, 246, 0.3)',
    glass: 'backdrop-blur-lg bg-white/10 border border-white/20',
    shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
  },
};

// Animation Durations
export const ANIMATION_DURATIONS = {
  fast: 150,
  normal: 300,
  slow: 500,
  verySlow: 800,
};

// Local Storage Keys
export const STORAGE_KEYS = {
  CONVERSATIONS: 'chat_conversations',
  SETTINGS: 'app_settings',
  THEME: 'app_theme',
  CURRENT_CONVERSATION: 'current_conversation_id',
  LAST_ACTIVITY: 'last_activity_timestamp', // Para detectar sesiones antiguas
};