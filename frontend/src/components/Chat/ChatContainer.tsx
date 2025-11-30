// Contenedor principal del chat
import React, { useEffect, useRef } from 'react';
import { useChat } from '../../hooks/useChat';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import TypingIndicator from './TypingIndicator';
import NotificationBell from '../Medical/NotificationBell';
import { AlertCircle, Plus, MessageSquare } from 'lucide-react';
import Button from '../UI/Button';
import { Card } from '../UI/Card';

const ChatContainer: React.FC = () => {
  const {
    currentConversation,
    isLoading,
    isTyping,
    error,
    sendMessage,
    createNewConv,
    retry,
    clearConversation,
  } = useChat();

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll al final cuando hay nuevos mensajes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentConversation?.messages]);

  const handleSendMessage = (message: string) => {
    sendMessage(message);
  };

  const handleNotificationClick = () => {
    // Automáticamente envía la consulta de notificaciones al chat
    // Se pide explícitamente evitar saludos para una experiencia más fluida
    const notificationQuery = "Dame mis notificaciones e insights de hoy. Responde directamente con los datos, sin saludos ni introducciones.";
    sendMessage(notificationQuery);
  };

  const handleClearConversation = async () => {
    if (confirm('¿Iniciar nuevo contexto? El chat se limpiará visualmente pero el historial se conservará en la base de datos.')) {
      const result = await clearConversation();
      if (!result.success) {
        alert('Error al limpiar conversación');
      }
    }
  };

  if (!currentConversation) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Card className="max-w-md mx-auto text-center p-8">
          <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Bienvenido a CognitaAI
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Comienza una nueva conversación haciendo clic en el botón de abajo o selecciona una conversación existente.
          </p>
          <Button
            onClick={() => createNewConv()}
            leftIcon={<Plus size={16} />}
          >
            Nueva Conversación
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Encabezado de la conversación */}
      <div className="bg-white/80 dark:bg-gray-800/80 border-b border-gray-200/50 dark:border-gray-700/50 backdrop-blur-lg px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {currentConversation.title}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {currentConversation.message_count} mensajes
            </p>
          </div>

          {/* Botón de notificaciones médicas */}
          <NotificationBell onNotificationClick={handleNotificationClick} />

          {error && (
            <Button
              variant="ghost"
              size="sm"
              onClick={retry}
              leftIcon={<AlertCircle size={16} />}
              className="text-red-600 hover:text-red-700"
            >
              Reintentar
            </Button>
          )}
        </div>
      </div>

      {/* Área de mensajes */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {currentConversation.messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <Card className="max-w-lg mx-auto text-center p-8">
              <MessageSquare className="w-16 h-16 text-blue-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Inicia la conversación
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Escribe tu mensaje en el campo de abajo para comenzar a chatear con CognitaAI.
                Puedo ayudarte con consultas sobre base de datos, análisis de información,
                configuración de sistemas y mucho más.
              </p>
              <div className="grid grid-cols-1 gap-2 text-sm">
                <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span>"Explícame cómo funciona el sistema de base de datos"</span>
                </div>
                <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span>"Muestra las estadísticas de uso actuales"</span>
                </div>
                <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span>"¿Cuáles son los agentes disponibles?"</span>
                </div>
              </div>
            </Card>
          </div>
        ) : (
          <>
            {currentConversation.messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
              />
            ))}

            {/* Indicador de typing */}
            {(isTyping || isLoading) && <TypingIndicator />}

            {/* Ref para auto-scroll */}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input del chat */}
      <div className="bg-white/80 dark:bg-gray-800/80 border-t border-gray-200/50 dark:border-gray-700/50 backdrop-blur-lg">
        <ChatInput
          onSendMessage={handleSendMessage}
          onClearConversation={handleClearConversation}
          isLoading={isLoading || isTyping}
          disabled={!currentConversation || !!error}
          placeholder="Escribe tu mensaje..."
        />
      </div>
    </div>
  );
};

export default ChatContainer;