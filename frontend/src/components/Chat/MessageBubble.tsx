// Componente para mostrar burbujas de mensajes
import React, { useState } from 'react';
import { User, Bot, Clock, Brain, Activity } from 'lucide-react';
import { Message } from '../../types/chat';
import { Card } from '../UI/Card';
import { formatRelativeTime, getEmotionIcon } from '../../utils/helpers';
import { cn } from '../../lib/utils';

interface MessageBubbleProps {
  message: Message;
  isLast?: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isLast = false }) => {
  const [showMetadata, setShowMetadata] = useState(isLast && message.role === 'assistant');

  const isUser = message.role === 'user';

  return (
    <div className={cn(
      'flex w-full',
      isUser ? 'justify-end' : 'justify-start'
    )}>
      <div className={cn(
        'flex max-w-[80%]',
        isUser ? 'flex-row-reverse' : 'flex-row'
      )}>
        {/* Avatar */}
        <div className={cn(
          'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center',
          isUser 
            ? 'bg-blue-600 text-white ml-3' 
            : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 mr-3'
        )}>
          {isUser ? <User size={16} /> : <Bot size={16} />}
        </div>

        {/* Mensaje */}
        <div className="flex-1">
          <Card
            className={cn(
              'relative p-4 shadow-sm',
              isUser
                ? 'bg-blue-600 text-white border-blue-500'
                : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-200 dark:border-gray-700'
            )}
            variant="glass"
          >
            {/* Contenido del mensaje */}
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <p className="whitespace-pre-wrap break-words">
                {message.content}
              </p>
            </div>

            {/* Metadata del mensaje */}
            {message.role === 'assistant' && (message.execution_nodes || message.emotion_detected || message.processing_time) && (
              <div className="mt-3 pt-3 border-t border-gray-200/50 dark:border-gray-600/50">
                <button
                  onClick={() => setShowMetadata(!showMetadata)}
                  className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  <Activity size={12} />
                  <span>Ver detalles técnicos</span>
                </button>

                {showMetadata && (
                  <div className="mt-2 space-y-2 text-xs">
                    {/* Tiempo de procesamiento */}
                    {message.processing_time && (
                      <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
                        <Clock size={12} />
                        <span>Procesado en {message.processing_time}ms</span>
                      </div>
                    )}

                    {/* Emoción detectada */}
                    {message.emotion_detected && (
                      <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
                        <Brain size={12} />
                        <span>
                          Emoción: {getEmotionIcon(message.emotion_detected.primary_emotion)} {message.emotion_detected.primary_emotion}
                        </span>
                        <span className="text-gray-400">
                          ({Math.round(message.emotion_detected.confidence * 100)}%)
                        </span>
                      </div>
                    )}

                    {/* Nodos ejecutados */}
                    {message.execution_nodes && message.execution_nodes.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-gray-500 dark:text-gray-400">
                          Nodos ejecutados:
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {message.execution_nodes.map((node) => (
                            <span
                              key={node.id}
                              className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
                            >
                              {node.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Timestamp */}
            <div className={cn(
              'mt-2 text-xs',
              isUser 
                ? 'text-blue-100' 
                : 'text-gray-500 dark:text-gray-400'
            )}>
              {formatRelativeTime(message.timestamp)}
            </div>

            {/* Indicador de estado para mensajes del bot */}
            {!isUser && message.execution_nodes && (
              <div className="absolute top-2 right-2">
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Completado
                  </span>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;