// Componente para el input del chat
import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Mic, Square, Eraser } from 'lucide-react';
import Button from '../UI/Button';
import { cn } from '../../lib/utils';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  onClearConversation?: () => void;
  isLoading: boolean;
  disabled?: boolean;
  placeholder?: string;
}

const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  onClearConversation,
  isLoading,
  disabled = false,
  placeholder = "Escribe tu mensaje...",
}) => {
  const [message, setMessage] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-resize del textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [message]);

  // Focus en el textarea cuando el componente se monta
  useEffect(() => {
    if (textareaRef.current && !disabled) {
      textareaRef.current.focus();
    }
  }, [disabled]);

  const handleSubmit = () => {
    if (message.trim() && !isLoading && !disabled) {
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      // Aquí se implementaría la lógica de carga de archivos
      console.log('Archivos seleccionados:', files);
      // Resetear el input
      e.target.value = '';
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    // Aquí se podría manejar la lógica de pegado de imágenes o archivos
    // Por ahora solo permitimos texto
  };

  return (
    <div className="p-4">
      <div className="flex items-end space-x-3">
        {/* Botón de adjuntar archivo */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isLoading}
          className="flex-shrink-0 p-2 h-10 w-10"
          title="Adjuntar archivo"
        >
          <Paperclip size={18} />
        </Button>

        {/* Input oculto para archivos */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.txt,.pdf,.doc,.docx"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* Área de texto */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            onPaste={handlePaste}
            onCompositionStart={() => setIsComposing(true)}
            onCompositionEnd={() => setIsComposing(false)}
            placeholder={placeholder}
            disabled={disabled || isLoading}
            className={cn(
              'w-full resize-none rounded-lg border border-gray-300 dark:border-gray-600',
              'bg-white dark:bg-gray-800',
              'text-gray-900 dark:text-white',
              'placeholder-gray-500 dark:placeholder-gray-400',
              'px-4 py-3 pr-12',
              'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'min-h-[48px] max-h-[120px]',
              'scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600'
            )}
            rows={1}
          />

          {/* Contador de caracteres */}
          {message.length > 0 && (
            <div className="absolute bottom-1 right-12 text-xs text-gray-400">
              {message.length}
            </div>
          )}
        </div>

        {/* Botón de limpiar conversación */}
        {onClearConversation && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearConversation}
            disabled={isLoading || disabled}
            className="flex-shrink-0 p-2 h-10 w-10 text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-900/20"
            title="Limpiar conversación (nueva memoria)"
          >
            <Eraser size={18} />
          </Button>
        )}

        {/* Botón de envío */}
        <Button
          variant="primary"
          size="sm"
          onClick={handleSubmit}
          disabled={!message.trim() || isLoading || disabled}
          className="flex-shrink-0 p-2 h-10 w-10"
          title="Enviar mensaje (Enter)"
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Send size={18} />
          )}
        </Button>
      </div>

      {/* Sugerencias de mensajes rápidos */}
      {message.length === 0 && !isLoading && !disabled && (
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            "Explícame el sistema de base de datos",
            "¿Qué agentes están disponibles?",
            "Muestra las estadísticas actuales",
            "Ayuda con la configuración"
          ].map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => setMessage(suggestion)}
              className="px-3 py-1 text-xs rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Indicador de estado */}
      {isLoading && (
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center space-x-2">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
          <span>CognitaAI está escribiendo...</span>
        </div>
      )}

      {/* Información de privacidad */}
      <div className="mt-2 text-xs text-gray-400 dark:text-gray-500 text-center">
        Presiona Enter para enviar, Shift+Enter para nueva línea
      </div>
    </div>
  );
};

export default ChatInput;