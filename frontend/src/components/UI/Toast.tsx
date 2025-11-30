// Componente Toast para notificaciones
import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { ToastNotification } from '../../types/chat';
import { cn } from '../../lib/utils';

interface ToastProps {
  toast: ToastNotification;
  onRemove: (id: string) => void;
}

const Toast: React.FC<ToastProps> = ({ toast, onRemove }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  // Animación de entrada
  useEffect(() => {
    setIsVisible(true);
  }, []);

  // Auto-remove después de la duración especificada
  useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      const timer = setTimeout(() => {
        handleRemove();
      }, toast.duration);

      return () => clearTimeout(timer);
    }
  }, [toast.duration]);

  const handleRemove = () => {
    setIsLeaving(true);
    setTimeout(() => {
      onRemove(toast.id);
    }, 200); // Duración de la animación de salida
  };

  // Iconos por tipo
  const getIcon = (type: ToastNotification['type']) => {
    const iconClasses = 'w-5 h-5';
    
    switch (type) {
      case 'success':
        return <CheckCircle className={cn(iconClasses, 'text-green-500')} />;
      case 'error':
        return <XCircle className={cn(iconClasses, 'text-red-500')} />;
      case 'warning':
        return <AlertTriangle className={cn(iconClasses, 'text-yellow-500')} />;
      case 'info':
        return <Info className={cn(iconClasses, 'text-blue-500')} />;
      default:
        return <Info className={cn(iconClasses, 'text-gray-500')} />;
    }
  };

  // Clases de color por tipo
  const getTypeClasses = (type: ToastNotification['type']) => {
    const baseClasses = 'border-l-4';
    
    switch (type) {
      case 'success':
        return cn(baseClasses, 'border-green-500 bg-green-50 dark:bg-green-900/20');
      case 'error':
        return cn(baseClasses, 'border-red-500 bg-red-50 dark:bg-red-900/20');
      case 'warning':
        return cn(baseClasses, 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20');
      case 'info':
        return cn(baseClasses, 'border-blue-500 bg-blue-50 dark:bg-blue-900/20');
      default:
        return cn(baseClasses, 'border-gray-500 bg-gray-50 dark:bg-gray-900/20');
    }
  };

  return (
    <div
      className={cn(
        'max-w-sm w-full bg-white/90 border border-gray-200/50 rounded-lg shadow-lg',
        'dark:bg-gray-800/90 dark:border-gray-700/50',
        'backdrop-blur-lg',
        'transition-all duration-200',
        isVisible && !isLeaving 
          ? 'translate-x-0 opacity-100' 
          : 'translate-x-full opacity-0',
        'hover:scale-105'
      )}
    >
      <div className={cn('p-4', getTypeClasses(toast.type))}>
        <div className="flex items-start">
          <div className="flex-shrink-0">
            {getIcon(toast.type)}
          </div>
          
          <div className="ml-3 w-0 flex-1">
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              {toast.title}
            </p>
            {toast.message && (
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {toast.message}
              </p>
            )}
          </div>
          
          <div className="ml-4 flex-shrink-0 flex">
            <button
              className="inline-flex text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 focus:outline-none focus:text-gray-600 dark:focus:text-gray-300 transition ease-in-out duration-150"
              onClick={handleRemove}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
      
      {/* Barra de progreso */}
      {toast.duration && toast.duration > 0 && (
        <div className="h-1 bg-gray-200 dark:bg-gray-700 rounded-b-lg overflow-hidden">
          <div 
            className={cn(
              'h-full transition-all ease-linear',
              toast.type === 'success' && 'bg-green-500',
              toast.type === 'error' && 'bg-red-500',
              toast.type === 'warning' && 'bg-yellow-500',
              toast.type === 'info' && 'bg-blue-500',
              !['success', 'error', 'warning', 'info'].includes(toast.type) && 'bg-gray-500'
            )}
            style={{
              animation: `toastProgress ${toast.duration}ms linear forwards`
            }}
          />
        </div>
      )}
    </div>
  );
};

// Componente contenedor de toasts
interface ToastContainerProps {
  toasts: ToastNotification[];
  onRemove: (id: string) => void;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

const ToastContainer: React.FC<ToastContainerProps> = ({ 
  toasts, 
  onRemove, 
  position = 'top-right' 
}) => {
  // Clases de posición
  const positionClasses = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'top-center': 'top-4 left-1/2 transform -translate-x-1/2',
    'bottom-center': 'bottom-4 left-1/2 transform -translate-x-1/2',
  };

  if (toasts.length === 0) return null;

  return (
    <>
      <style>{`
        @keyframes toastProgress {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
      <div
        className={cn(
          'fixed z-50 flex flex-col space-y-2 pointer-events-none',
          positionClasses[position]
        )}
      >
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto">
            <Toast toast={toast} onRemove={onRemove} />
          </div>
        ))}
      </div>
    </>
  );
};

export { Toast, ToastContainer };