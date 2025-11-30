import { Conversation, Message, SystemStats, Agent } from './api';

// Tipos específicos para el chat y la aplicación

export interface ChatState {
  conversations: Conversation[];
  currentConversationId: string | null;
  isLoading: boolean;
  isTyping: boolean;
  error: string | null;
  systemStats: SystemStats | null;
  agents: Agent[];
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  notifications: boolean;
  soundEnabled: boolean;
  autoSave: boolean;
  exportFormat: 'json' | 'txt' | 'csv';
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  duration?: number;
  timestamp: number;
}

export interface DatabaseItem {
  id: string;
  title: string;
  content: any;
  category: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  metadata?: any;
}

export interface FilterOptions {
  search: string;
  category: string;
  tags: string[];
  dateRange?: {
    start: string;
    end: string;
  };
}

export interface DBOperationRequest {
  operation: 'save' | 'retrieve' | 'update' | 'delete';
  user_id?: string;  // Optional en frontend, requerido en backend
  data?: any;
  query?: string;
  collection?: string;
}

export interface Theme {
  colors: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    accent: string;
    success: string;
    warning: string;
    error: string;
  };
  effects: {
    glow: string;
    glass: string;
    shadow: string;
  };
}

// Re-exportar tipos de api para conveniencia
export type { Conversation, Message, SystemStats, Agent } from './api';