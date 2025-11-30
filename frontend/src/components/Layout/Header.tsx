// Componente Header
import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import ClearSessionModal from '../UI/ClearSessionModal';
import AuthModal from '../Auth/AuthModal';
import { useTheme } from '../../hooks/useTheme';
import { authService } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import { OrganicHeader } from './OrganicHeader';
import { UserMenu } from './UserMenu';

interface HeaderProps {
  isConnected: boolean;
  onClearSession: () => void;
  onToggleSettings: () => void;
}

const Header: React.FC<HeaderProps> = ({
  isConnected,
  onClearSession,
  onToggleSettings
}) => {
  const { theme, toggleTheme } = useTheme();
  const { success } = useToast();
  const [showClearModal, setShowClearModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  // Verificar si hay usuario autenticado al cargar
  useEffect(() => {
    const userData = authService.getUserData();
    if (userData) {
      setCurrentUser(userData.username);
    }
  }, []);

  // Manejar inicio de sesión exitoso
  const handleAuthSuccess = (username: string) => {
    setCurrentUser(username);
  };

  // Manejar cierre de sesión
  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    success('Sesión cerrada', 'Has cerrado sesión exitosamente');
  };

  return (
    <>
      <header className="h-16 bg-white/80 border-b border-gray-200/50 dark:bg-gray-900/80 dark:border-gray-700/50 backdrop-blur-lg relative z-50">
        <div className="h-full px-4 flex items-center justify-between">
          {/* Sección Izquierda: Logo + Biométricos */}
          <div className="flex items-center space-x-6">
            {/* Logo */}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">C</span>
              </div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                Cognita<span className="text-blue-600 dark:text-blue-400">IA</span>
              </h1>
            </div>

            {/* Signos Vitales Orgánicos */}
            <OrganicHeader />
          </div>

          {/* Sección Centro: Indicador de Conexión */}
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1">
              {isConnected ? (
                <Wifi className="w-4 h-4 text-green-500" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-500" />
              )}
              <span className={`text-sm ${isConnected
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-red-600 dark:text-red-400'
                }`}>
                {isConnected ? 'Conectado' : 'Desconectado'}
              </span>
            </div>
          </div>

          {/* Sección Derecha: Usuario o Login */}
          <div className="flex items-center">
            {currentUser ? (
              <UserMenu
                username={currentUser}
                theme={theme}
                onToggleTheme={toggleTheme}
                onOpenSettings={onToggleSettings}
                onLogout={handleLogout}
              />
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Ingresar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Modal de confirmación para limpiar sesión */}
      <ClearSessionModal
        isOpen={showClearModal}
        onClose={() => setShowClearModal(false)}
      />

      {/* Modal de autenticación */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </>
  );
};

export default Header;