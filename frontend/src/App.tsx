// App principal de CognitaAI
import React, { useEffect } from 'react';
import MainLayout from './components/Layout/MainLayout';
import { ToastContainer } from './components/UI/Toast';
import { useChat } from './hooks/useChat';
import { useToast } from './hooks/useToast';
import { useTheme } from './hooks/useTheme';
import { ToastNotification } from './types/chat';
import './App.css';

function App() {
  const { isConnected, clearSession } = useChat();
  const { toasts, removeToast } = useToast();
  const { applyTheme } = useTheme();

  // Aplicar tema al inicializar
  useEffect(() => {
    applyTheme('light'); // Por defecto, el tema se aplicará automáticamente
  }, [applyTheme]);

  // Manejar errores globales
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error('Error global:', event.error);
      // Aquí podrías mostrar un toast de error
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Promise rejection no manejada:', event.reason);
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // Función para limpiar sesión
  const handleClearSession = async () => {
    if (confirm('¿Estás seguro de que deseas limpiar toda la sesión? Esta acción no se puede deshacer.')) {
      try {
        await clearSession();
      } catch (error) {
        console.error('Error limpiando sesión:', error);
      }
    }
  };

  return (
    <div className="App h-screen overflow-hidden">
      {/* Layout principal */}
      <MainLayout
        isConnected={isConnected}
        onClearSession={handleClearSession}
      />

      {/* Contenedor de notificaciones toast */}
      <ToastContainer
        toasts={toasts}
        onRemove={removeToast}
        position="top-right"
      />
    </div>
  );
}

export default App;