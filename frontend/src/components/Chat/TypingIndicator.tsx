// Componente indicador de escritura
import React from 'react';
import { Bot } from 'lucide-react';
import { Card } from '../UI/Card';
import { cn } from '../../lib/utils';

const TypingIndicator: React.FC = () => {
  return (
    <div className="flex w-full justify-start">
      <div className="flex max-w-[80%]">
        {/* Avatar del bot */}
        <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 mr-3">
          <Bot size={16} />
        </div>

        {/* Burbuja de typing */}
        <div className="flex-1">
          <Card
            className={cn(
              'relative p-4 shadow-sm bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
            )}
            variant="glass"
          >
            {/* Dots de typing */}
            <div className="flex items-center space-x-1">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
              <span className="text-sm text-gray-500 dark:text-gray-400 ml-2">
                CognitaAI está pensando...
              </span>
            </div>

            {/* Efecto de typing glow */}
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-xl blur-sm opacity-50 animate-pulse"></div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TypingIndicator;