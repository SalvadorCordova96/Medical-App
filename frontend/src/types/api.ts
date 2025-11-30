// Tipos para las APIs de Cognita AI

export interface QueryRequest {
  query: string;
  thread_id: string;
  context?: any;
}

export interface QueryResponse {
  success: boolean;
  data: {
    response: string;
    thread_id: string;
    execution_nodes: ExecutedNode[];
    emotion_detected: EmotionData;
    processing_time: number;
    timestamp: string;
  };
  error?: string;
}

export interface ExecutedNode {
  id: string;
  name: string;
  type: string;
  status: 'completed' | 'running' | 'failed';
  execution_time: number;
  output?: any;
}

export interface EmotionData {
  primary_emotion: string;
  confidence: number;
  emotions: {
    [key: string]: number;
  };
  sentiment: 'positive' | 'negative' | 'neutral';
}

export interface DBOperationRequest {
  operation: 'save' | 'retrieve' | 'update' | 'delete';
  data?: any;
  query?: string;
  collection?: string;
}

export interface DBOperationResponse {
  success: boolean;
  data: any;
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  timestamp: string;
  last_message: string;
  message_count: number;
  messages: Message[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  conversation_id?: string;
  execution_nodes?: ExecutedNode[];
  emotion_detected?: EmotionData;
  processing_time?: number;
}

export interface SystemStats {
  total_conversations: number;
  total_messages: number;
  avg_response_time: number;
  success_rate: number;
  system_health: 'healthy' | 'warning' | 'error';
  uptime: string;
  version: string;
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'inactive';
  capabilities: string[];
}