// Hook personalizado para manejo de notificaciones Toast
import { useState, useCallback, useRef, useEffect } from 'react';
import { ToastNotification } from '../types/chat';
import { createToast, generateId } from '../utils/helpers';

export const useToast = () => {
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const timeoutsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  // Agregar nueva notificación
  const addToast = useCallback((
    type: ToastNotification['type'],
    title: string,
    message: string,
    duration?: number
  ) => {
    const toast: ToastNotification = {
      id: generateId(),
      type,
      title,
      message,
      duration: duration || 5000,
      timestamp: Date.now(),
    };

    setToasts(prev => [...prev, toast]);

    // Auto-remove después del tiempo especificado
    if (toast.duration && toast.duration > 0) {
      const timeout = setTimeout(() => {
        removeToast(toast.id);
      }, toast.duration);

      timeoutsRef.current.set(toast.id, timeout);
    }

    return toast.id;
  }, []);

  // Remover notificación
  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
    
    // Limpiar timeout si existe
    const timeout = timeoutsRef.current.get(id);
    if (timeout) {
      clearTimeout(timeout);
      timeoutsRef.current.delete(id);
    }
  }, []);

  // Limpiar todas las notificaciones
  const clearAllToasts = useCallback(() => {
    // Limpiar todos los timeouts
    timeoutsRef.current.forEach(timeout => clearTimeout(timeout));
    timeoutsRef.current.clear();
    
    setToasts([]);
  }, []);

  // Funciones de conveniencia para diferentes tipos de toast
  const success = useCallback((title: string, message: string, duration?: number) => {
    return addToast('success', title, message, duration);
  }, [addToast]);

  const error = useCallback((title: string, message: string, duration?: number) => {
    return addToast('error', title, message, duration || 8000); // Errores duran más
  }, [addToast]);

  const warning = useCallback((title: string, message: string, duration?: number) => {
    return addToast('warning', title, message, duration);
  }, [addToast]);

  const info = useCallback((title: string, message: string, duration?: number) => {
    return addToast('info', title, message, duration);
  }, [addToast]);

  // Cleanup en unmount
  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach(timeout => clearTimeout(timeout));
      timeoutsRef.current.clear();
    };
  }, []);

  return {
    toasts,
    addToast,
    removeToast,
    clearAllToasts,
    success,
    error,
    warning,
    info,
  };
};