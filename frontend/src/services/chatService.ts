// Servicio de chat para Cognita AI
// Simula las APIs del backend con datos mock

import { 
  QueryRequest, 
  QueryResponse, 
  Conversation, 
  Message, 
  SystemStats,
  Agent 
} from '../types/api';
import { 
  generateBotResponse, 
  generateExecutionNodes, 
  generateEmotionData, 
  simulateDelay,
  createNewMessage
} from '../utils/helpers';
import { 
  MOCK_CONVERSATIONS, 
  MOCK_SYSTEM_STATS, 
  MOCK_AGENTS 
} from '../utils/constants';

class ChatService {
  private conversations: Conversation[] = [...MOCK_CONVERSATIONS];
  private systemStats: SystemStats = { ...MOCK_SYSTEM_STATS };
  private agents: Agent[] = [...MOCK_AGENTS];

  // Obtener todas las conversaciones
  async getConversations(): Promise<Conversation[]> {
    await simulateDelay(200, 500);
    return [...this.conversations];
  }

  // Obtener historial de conversaciones por usuario
  async getHistory(userId: string): Promise<Conversation[]> {
    await simulateDelay(300, 600);
    return [...this.conversations];
  }

  // Obtener agentes disponibles
  async getAgents(): Promise<Agent[]> {
    await simulateDelay(150, 300);
    return [...this.agents];
  }

  // Obtener estadísticas del sistema
  async getStats(): Promise<SystemStats> {
    await simulateDelay(200, 400);
    
    // Simular actualización de estadísticas
    this.systemStats = {
      ...this.systemStats,
      total_conversations: this.conversations.length,
      total_messages: this.conversations.reduce((sum, conv) => sum + conv.message_count, 0),
      avg_response_time: 1.0 + Math.random() * 0.5,
    };
    
    return { ...this.systemStats };
  }

  // Enviar consulta y obtener respuesta
  async sendQuery(request: QueryRequest): Promise<QueryResponse> {
    await simulateDelay(1000, 3000);

    // Simular respuestas del bot
    const botResponse = generateBotResponse(request.query);
    
    // Buscar o crear conversación
    let conversation = this.conversations.find(c => c.id === request.thread_id);
    
    if (!conversation) {
      conversation = this.createNewConversation(request.thread_id);
    }

    // Crear mensaje del usuario
    const userMessage: Message = {
      id: `msg-${Date.now()}-user`,
      role: 'user',
      content: request.query,
      timestamp: new Date().toISOString(),
      conversation_id: request.thread_id,
    };

    // Crear respuesta del bot
    const botMessage: Message = {
      id: `msg-${Date.now()}-bot`,
      role: 'assistant',
      content: botResponse,
      timestamp: new Date().toISOString(),
      conversation_id: request.thread_id,
      execution_nodes: generateExecutionNodes(),
      emotion_detected: generateEmotionData(),
      processing_time: Math.floor(Math.random() * 2000) + 500,
    };

    // Actualizar conversación
    conversation.messages.push(userMessage, botMessage);
    conversation.message_count += 2;
    conversation.last_message = request.query;
    conversation.timestamp = new Date().toISOString();

    // Actualizar título si es la primera interacción
    if (conversation.messages.length === 2) {
      conversation.title = this.generateConversationTitle(request.query);
    }

    return {
      success: true,
      data: {
        response: botResponse,
        thread_id: request.thread_id,
        execution_nodes: botMessage.execution_nodes || [],
        emotion_detected: botMessage.emotion_detected || {
          primary_emotion: 'neutral',
          confidence: 0.5,
          emotions: { neutral: 1.0 },
          sentiment: 'neutral',
        },
        processing_time: botMessage.processing_time || 0,
        timestamp: botMessage.timestamp,
      },
    };
  }

  // Limpiar sesión
  async clearSession(): Promise<{ success: boolean; message: string }> {
    await simulateDelay(500, 1000);
    
    // Crear una nueva conversación limpia
    const newConversation = this.createNewConversation();
    this.conversations.unshift(newConversation);
    
    return {
      success: true,
      message: 'Sesión limpiada correctamente',
    };
  }

  // Crear nueva conversación
  private createNewConversation(threadId?: string): Conversation {
    const conversation: Conversation = {
      id: threadId || `conv-${Date.now()}`,
      title: 'Nueva conversación',
      timestamp: new Date().toISOString(),
      last_message: '',
      message_count: 0,
      messages: [],
    };

    this.conversations.unshift(conversation);
    return conversation;
  }

  // Generar título de conversación
  private generateConversationTitle(query: string): string {
    const words = query.toLowerCase().split(' ').slice(0, 4);
    
    if (words.some(word => ['base', 'datos', 'database'].includes(word))) {
      return 'Consulta sobre base de datos';
    }
    
    if (words.some(word => ['configur', 'sistema', 'config'].includes(word))) {
      return 'Configuración del sistema';
    }
    
    if (words.some(word => ['análisis', 'analizar', 'analisis'].includes(word))) {
      return 'Análisis de datos';
    }
    
    if (words.some(word => ['error', 'problema', 'falla'].includes(word))) {
      return 'Resolución de problemas';
    }

    return 'Conversación general';
  }

  // Eliminar conversación
  async deleteConversation(conversationId: string): Promise<{ success: boolean; message: string }> {
    await simulateDelay(200, 400);
    
    const index = this.conversations.findIndex(c => c.id === conversationId);
    
    if (index === -1) {
      return {
        success: false,
        message: 'Conversación no encontrada',
      };
    }

    this.conversations.splice(index, 1);
    
    return {
      success: true,
      message: 'Conversación eliminada correctamente',
    };
  }

  // Renombrar conversación
  async renameConversation(conversationId: string, newTitle: string): Promise<{ success: boolean; message: string }> {
    await simulateDelay(200, 400);
    
    const conversation = this.conversations.find(c => c.id === conversationId);
    
    if (!conversation) {
      return {
        success: false,
        message: 'Conversación no encontrada',
      };
    }

    conversation.title = newTitle;
    
    return {
      success: true,
      message: 'Conversación renombrada correctamente',
    };
  }

  // Exportar conversación
  async exportConversation(conversationId: string, format: 'json' | 'txt' | 'csv' = 'json'): Promise<{ success: boolean; data: any; message: string }> {
    await simulateDelay(300, 600);
    
    const conversation = this.conversations.find(c => c.id === conversationId);
    
    if (!conversation) {
      return {
        success: false,
        data: null,
        message: 'Conversación no encontrada',
      };
    }

    return {
      success: true,
      data: conversation,
      message: `Conversación exportada en formato ${format}`,
    };
  }

  // Buscar en conversaciones
  async searchConversations(query: string): Promise<Conversation[]> {
    await simulateDelay(300, 500);
    
    if (!query.trim()) {
      return [...this.conversations];
    }

    const searchTerm = query.toLowerCase();
    
    return this.conversations.filter(conversation => 
      conversation.title.toLowerCase().includes(searchTerm) ||
      conversation.last_message.toLowerCase().includes(searchTerm) ||
      conversation.messages.some(message => 
        message.content.toLowerCase().includes(searchTerm)
      )
    );
  }

  // Simular error ocasional para testing
  private shouldSimulateError(): boolean {
    return Math.random() < 0.05; // 5% de probabilidad de error
  }

  // Simular fallo de conexión
  private simulateConnectionError(): never {
    throw new Error('Error de conexión con el servidor. Verifique su conexión a internet.');
  }
}

// Instancia singleton del servicio
export const chatService = new ChatService();