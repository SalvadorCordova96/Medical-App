// Hook personalizado para manejo del chat
import { useState, useEffect, useCallback, useRef } from 'react';
import { Conversation, ChatState } from '../types/chat';
import { QueryRequest } from '../types/api';
import { apiService } from '../services/api';
import { createNewConversation, createNewMessage, saveToLocalStorage, loadFromLocalStorage } from '../utils/helpers';
import { STORAGE_KEYS } from '../utils/constants';

export const useChat = () => {
  const [state, setState] = useState<ChatState>({
    conversations: [],
    currentConversationId: null,
    isLoading: false,
    isTyping: false,
    error: null,
    systemStats: null,
    agents: [],
  });

  const [inputValue, setInputValue] = useState('');
  const [isConnected, setIsConnected] = useState(true);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Cargar datos del localStorage al inicializar
  useEffect(() => {
    const savedConversations = loadFromLocalStorage<Conversation[]>(STORAGE_KEYS.CONVERSATIONS, []);
    const savedCurrentId = loadFromLocalStorage<string | null>(STORAGE_KEYS.CURRENT_CONVERSATION, null);
    const lastActivity = loadFromLocalStorage<string | null>(STORAGE_KEYS.LAST_ACTIVITY, null);

    if (savedConversations.length > 0) {
      // Detectar intención de sesión basado en inactividad
      const now = new Date().getTime();
      const lastActivityTime = lastActivity ? new Date(lastActivity).getTime() : now;
      const hoursSinceLastActivity = (now - lastActivityTime) / (1000 * 60 * 60);

      // Si pasaron más de 24 horas, considerar como nueva sesión
      if (hoursSinceLastActivity > 24) {
        console.log('🔄 Detectada inactividad prolongada (>24h). Iniciando nueva sesión...');

        // Crear nueva conversación en lugar de recuperar la anterior
        const newConversation = createNewConversation();

        setState(prev => ({
          ...prev,
          conversations: [newConversation],
          currentConversationId: newConversation.id
        }));

        // Guardar nueva sesión
        saveToLocalStorage(STORAGE_KEYS.CONVERSATIONS, [newConversation]);
        saveToLocalStorage(STORAGE_KEYS.CURRENT_CONVERSATION, newConversation.id);
      } else {
        // Recuperar sesión anterior (cierre accidental o < 24h)
        console.log('✅ Recuperando sesión anterior (última actividad hace', Math.round(hoursSinceLastActivity), 'horas)');

        setState(prev => ({
          ...prev,
          conversations: savedConversations,
          currentConversationId: savedCurrentId || savedConversations[0]?.id || null
        }));
      }
    } else {
      // Primera vez, crear conversación inicial
      const initialConversation = createNewConversation();
      setState(prev => ({
        ...prev,
        conversations: [initialConversation],
        currentConversationId: initialConversation.id
      }));
    }

    // Verificar conexión
    checkConnection();
  }, []);

  // Guardar conversaciones en localStorage cuando cambien
  useEffect(() => {
    if (state.conversations.length > 0) {
      saveToLocalStorage(STORAGE_KEYS.CONVERSATIONS, state.conversations);
      saveToLocalStorage(STORAGE_KEYS.CURRENT_CONVERSATION, state.currentConversationId);
      saveToLocalStorage(STORAGE_KEYS.LAST_ACTIVITY, new Date().toISOString()); // Actualizar última actividad
    }
  }, [state.conversations, state.currentConversationId]);

  // Verificar conexión periódicamente
  useEffect(() => {
    // TEMPORALMENTE DESHABILITADO - Health checks periódicos
    // Esto llena los logs con información repetitiva durante el desarrollo
    /*
    const checkConnection = async () => {
      try {
        const { isOnline } = await apiService.checkConnection();
        setIsConnected(isOnline);
      } catch (error) {
        setIsConnected(false);
      }
    };

    const interval = setInterval(checkConnection, 30000); // Cada 30 segundos
    return () => clearInterval(interval);
    */
  }, []);

  // Verificar conexión
  const checkConnection = async () => {
    try {
      const { isOnline } = await apiService.checkConnection();
      setIsConnected(isOnline);
      // TEMPORALMENTE DESHABILITADO para evitar loop infinito
      // if (isOnline && !state.systemStats) {
      //   loadSystemStats();
      // }
    } catch (error) {
      setIsConnected(false);
    }
  };

  // Cargar estadísticas del sistema
  const loadSystemStats = async () => {
    try {
      const stats = await apiService.getSystemStats();
      setState(prev => ({ ...prev, systemStats: stats }));
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    }
  };

  // Cargar agentes
  const loadAgents = async () => {
    try {
      const agents = await apiService.getAgents();
      setState(prev => ({ ...prev, agents }));
    } catch (error) {
      console.error('Error cargando agentes:', error);
    }
  };

  // Enviar mensaje
  const sendMessage = useCallback(async (message: string) => {
    if (!message.trim() || !isConnected) {
      return;
    }

    // Prevenir envíos duplicados si ya está procesando
    if (state.isLoading || state.isTyping) {
      console.warn('Ya hay un mensaje en proceso, ignorando duplicado');
      return;
    }

    const currentConversation = state.conversations.find(
      conv => conv.id === state.currentConversationId
    );

    if (!currentConversation) {
      console.error('No hay conversación activa');
      return;
    }

    // Actualizar estado de carga
    setState(prev => ({
      ...prev,
      isLoading: true,
      isTyping: true,
      error: null,
    }));

    try {
      // Crear mensaje del usuario
      const userMessage = createNewMessage(message, 'user', currentConversation.id);

      // Actualizar conversación con mensaje del usuario
      const updatedConversations = state.conversations.map(conv => {
        if (conv.id === currentConversation.id) {
          const updatedMessages = [...conv.messages, userMessage];
          return {
            ...conv,
            messages: updatedMessages,
            message_count: updatedMessages.length,
            last_message: message,
            timestamp: new Date().toISOString(),
          };
        }
        return conv;
      });

      setState(prev => ({
        ...prev,
        conversations: updatedConversations,
      }));

      // Limpiar input
      setInputValue('');

      // Simular typing indicator
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(async () => {
        try {
          // Preparar request para el backend
          const request: QueryRequest = {
            query: message,
            thread_id: currentConversation.id,
            context: {
              message_count: currentConversation.messages.length,
            },
          };

          // Enviar a la API
          const response = await apiService.sendQuery(request);

          if (response.success) {
            // Crear mensaje del bot
            const botMessage = createNewMessage(
              response.data.response,
              'assistant',
              currentConversation.id
            );

            // Agregar metadata del bot
            botMessage.execution_nodes = response.data.execution_nodes;
            botMessage.emotion_detected = response.data.emotion_detected;
            botMessage.processing_time = response.data.processing_time;

            // Actualizar conversación con respuesta del bot
            const finalConversations = updatedConversations.map(conv => {
              if (conv.id === currentConversation.id) {
                const updatedMessages = [...conv.messages, botMessage];
                return {
                  ...conv,
                  messages: updatedMessages,
                  message_count: updatedMessages.length,
                  last_message: message,
                };
              }
              return conv;
            });

            setState(prev => ({
              ...prev,
              conversations: finalConversations,
              isLoading: false,
              isTyping: false,
            }));

            // Actualizar timestamp de última actividad
            saveToLocalStorage(STORAGE_KEYS.LAST_ACTIVITY, new Date().toISOString());

            // Actualizar estadísticas (TEMPORALMENTE DESHABILITADO para evitar loop)
            // loadSystemStats();
          } else {
            throw new Error('Error en la respuesta del servidor');
          }
        } catch (error) {
          console.error('Error enviando mensaje:', error);
          setState(prev => ({
            ...prev,
            isLoading: false,
            isTyping: false,
            error: error instanceof Error ? error.message : 'Error desconocido',
          }));
        }
      }, 500);

    } catch (error) {
      console.error('Error procesando mensaje:', error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        isTyping: false,
        error: error instanceof Error ? error.message : 'Error desconocido',
      }));
    }
  }, [state.conversations, state.currentConversationId, isConnected]);

  // Crear nueva conversación
  const createNewConv = useCallback(() => {
    const newConversation = createNewConversation();

    setState(prev => ({
      ...prev,
      conversations: [newConversation, ...prev.conversations],
      currentConversationId: newConversation.id,
      error: null,
    }));

    return newConversation.id;
  }, []);

  // Seleccionar conversación
  const selectConversation = useCallback((conversationId: string) => {
    setState(prev => ({
      ...prev,
      currentConversationId: conversationId,
      error: null,
    }));
  }, []);

  // Eliminar conversación
  const deleteConversation = useCallback(async (conversationId: string) => {
    try {
      await apiService.deleteConversation(conversationId);

      setState(prev => {
        const updatedConversations = prev.conversations.filter(
          conv => conv.id !== conversationId
        );

        // Si eliminamos la conversación actual, cambiar a la siguiente
        let newCurrentId = prev.currentConversationId;
        if (conversationId === prev.currentConversationId) {
          newCurrentId = updatedConversations.length > 0
            ? updatedConversations[0].id
            : null;
        }

        return {
          ...prev,
          conversations: updatedConversations,
          currentConversationId: newCurrentId,
        };
      });
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error eliminando conversación',
      }));
    }
  }, []);

  // Renombrar conversación
  const renameConversation = useCallback(async (conversationId: string, newTitle: string) => {
    try {
      await apiService.renameConversation(conversationId, newTitle);

      setState(prev => ({
        ...prev,
        conversations: prev.conversations.map(conv =>
          conv.id === conversationId
            ? { ...conv, title: newTitle }
            : conv
        ),
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error renombrando conversación',
      }));
    }
  }, []);

  // Buscar conversaciones
  const searchConversations = useCallback(async (query: string) => {
    if (!query.trim()) {
      return state.conversations;
    }

    try {
      const results = await apiService.searchConversations(query);
      return results;
    } catch (error) {
      console.error('Error en búsqueda:', error);
      return state.conversations.filter(conv =>
        conv.title.toLowerCase().includes(query.toLowerCase()) ||
        conv.last_message.toLowerCase().includes(query.toLowerCase())
      );
    }
  }, [state.conversations]);

  // Limpiar sesión mejorado
  const clearSession = useCallback(async (options: {
    clearAll: boolean;
    clearLocalStorage: boolean;
    confirmMessage: string;
  } = {
      clearAll: true,
      clearLocalStorage: true,
      confirmMessage: '¿Limpiar toda la sesión?'
    }) => {
    try {
      // Llamar al servicio de API
      await apiService.clearSession();

      // Crear nueva conversación limpia
      const newConversation = createNewConversation();

      setState(prev => ({
        ...prev,
        conversations: [newConversation],
        currentConversationId: newConversation.id,
        error: null,
        isLoading: false,
        isTyping: false,
        systemStats: null, // Resetear estadísticas
        agents: [], // Resetear agentes
      }));

      // Limpiar localStorage si se solicita
      if (options.clearLocalStorage) {
        // Limpiar conversaciones
        localStorage.removeItem(STORAGE_KEYS.CONVERSATIONS);
        localStorage.removeItem(STORAGE_KEYS.CURRENT_CONVERSATION);

        // Opcionalmente limpiar otros datos
        if (options.clearAll) {
          // Limpiar configuraciones si se desea
          // localStorage.removeItem('cognita-settings');
        }
      }

      return { success: true, message: 'Sesión limpiada correctamente' };
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error limpiando sesión',
      }));
      return { success: false, message: 'Error limpiando sesión' };
    }
  }, []);

  // Limpiar sesión completo (mantener configuración)
  const clearAllData = useCallback(async () => {
    return await clearSession({
      clearAll: true,
      clearLocalStorage: true,
      confirmMessage: '¿Eliminar TODOS los datos? Esta acción no se puede deshacer.',
    });
  }, [clearSession]);

  // Limpiar solo conversaciones (mantener localStorage)
  const clearConversations = useCallback(async () => {
    return await clearSession({
      clearAll: false,
      clearLocalStorage: false,
      confirmMessage: '¿Limpiar todas las conversaciones?',
    });
  }, [clearSession]);

  // Limpiar conversación actual (solo visual + checkpoints, mantener historial en BD)
  const clearConversation = useCallback(async () => {
    const currentConv = state.conversations.find(
      conv => conv.id === state.currentConversationId
    );

    if (!currentConv) {
      return { success: false, message: 'No hay conversación activa' };
    }

    try {
      // Llamar al backend para limpiar checkpoints (memoria a corto plazo)
      // El historial en PostgreSQL se mantiene intacto
      await apiService.clearSession();

      // Limpiar solo los mensajes visuales de la conversación actual
      setState(prev => ({
        ...prev,
        conversations: prev.conversations.map(conv =>
          conv.id === currentConv.id
            ? { ...conv, messages: [], message_count: 0, last_message: '' }
            : conv
        ),
      }));

      return { success: true, message: 'Conversación limpiada. Nuevo contexto iniciado.' };
    } catch (error) {
      return { success: false, message: 'Error limpiando conversación' };
    }
  }, [state.conversations, state.currentConversationId]);

  // Obtener estadísticas de sesión
  const getSessionStats = useCallback(() => {
    const totalMessages = state.conversations.reduce((sum, conv) => sum + conv.message_count, 0);
    const totalConversations = state.conversations.length;
    const lastActivity = state.conversations.length > 0
      ? new Date(Math.max(...state.conversations.map(c => new Date(c.timestamp).getTime())))
      : null;

    return {
      totalConversations,
      totalMessages,
      lastActivity: lastActivity?.toISOString() || null,
      hasData: totalConversations > 0,
    };
  }, [state.conversations]);

  // Obtener conversación actual
  const currentConversation = state.conversations.find(
    conv => conv.id === state.currentConversationId
  );

  return {
    // Estado
    conversations: state.conversations,
    currentConversation,
    currentConversationId: state.currentConversationId,
    isLoading: state.isLoading,
    isTyping: state.isTyping,
    error: state.error,
    systemStats: state.systemStats,
    agents: state.agents,
    isConnected,
    inputValue,

    // Acciones
    setInputValue,
    sendMessage,
    createNewConv,
    selectConversation,
    deleteConversation,
    renameConversation,
    searchConversations,
    clearSession,
    clearAllData,
    clearConversations,
    clearConversation,
    loadSystemStats,
    loadAgents,
    checkConnection,

    // Utilidades
    getSessionStats,
    retry: () => {
      if (state.error) {
        setState(prev => ({ ...prev, error: null }));
      }
    },
  };
};