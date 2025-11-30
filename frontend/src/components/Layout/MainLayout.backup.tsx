// Layout principal de la aplicación
import React, { useState, useEffect } from 'react';
import Header from './Header';
import ConversationList from '../Sidebar/ConversationList';

import ChatContainer from '../Chat/ChatContainer';
import CRUDInterface from '../Database/CRUDInterface';
import MedicalAgenda from '../Medical/Agenda/MedicalAgenda';
import MedicalLists from '../Medical/Agenda/MedicalLists';
import MedicalHistoryManager from '../Medical/History/MedicalHistoryManager';
import { MedicalDashboard } from '../Medical/MedicalDashboard';
import { Modal, ModalFooter } from '../UI/Modal';
import Button from '../UI/Button';
import { Database, MessageSquare, Calendar, Activity, List, FileText } from 'lucide-react';
import ProfesionalesConfig from '../Medical/Config/ProfesionalesConfig';
import ServiciosConfig from '../Medical/Config/ServiciosConfig';
import { useTheme } from '../../hooks/useTheme';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useToast } from '../../hooks/useToast';
import { AppSettings } from '../../types/chat';
import { cn } from '../../lib/utils';

interface MainLayoutProps {
  isConnected: boolean;
  onClearSession: () => void;
}

const MainLayout: React.FC<MainLayoutProps> = ({
  isConnected,
  onClearSession
}) => {
  const [activeView, setActiveView] = useState<'chat' | 'database' | 'medical' | 'lists' | 'history' | 'dashboard'>('chat');
  const [showSettings, setShowSettings] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [medicalConfigTab, setMedicalConfigTab] = useState<'profesionales' | 'servicios'>('profesionales');


  // Configuraciones de usuario
  const { theme, setTheme, isDark } = useTheme();
  const [settings, setSettings] = useLocalStorage<AppSettings>('cognita-settings', {
    theme: 'system',
    notifications: true,
    soundEnabled: true,
    autoSave: true,
    exportFormat: 'json'
  });
  const { success } = useToast();

  // Manejar cambio de tema desde configuración
  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    setSettings(prev => ({ ...prev, theme: newTheme }));
    setTheme(newTheme === 'light' ? 'light' : 'dark');
    success('Configuración guardada', `Tema cambiado a ${newTheme}`);
  };

  // Manejar toggles de configuración
  const handleToggleSetting = (key: keyof AppSettings) => {
    setSettings(prev => {
      const newSettings = { ...prev, [key]: !prev[key] };
      success('Configuración guardada', `${key} ${newSettings[key] ? 'activado' : 'desactivado'}`);
      return newSettings;
    });
  };

  // Guardar configuraciones
  const handleSaveSettings = () => {
    setShowSettings(false);
    success('Configuración guardada', 'Los cambios se han aplicado correctamente');
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <Header
        isConnected={isConnected}
        onClearSession={onClearSession}
        onToggleSettings={() => setShowSettings(true)}
      />

      {/* Contenedor principal */}
      <div className="flex-1 flex overflow-hidden">
        {/* Panel lateral izquierdo - Lista de conversaciones */}
        <div className={cn(
          'transition-all duration-300 border-r border-gray-200/50 dark:border-gray-700/50 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg overflow-hidden',
          sidebarCollapsed ? 'w-0' : 'w-80'
        )}>
          <ConversationList
            onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
            isCollapsed={sidebarCollapsed}
          />
        </div>

        {/* Panel central - Vista activa */}
        <div className="flex-1 flex flex-col">
          {/* Navegación de vistas */}
          <div className="h-12 bg-white/80 dark:bg-gray-800/80 border-b border-gray-200/50 dark:border-gray-700/50 backdrop-blur-lg">
            <div className="h-full flex items-center px-4 space-x-1">
              <button
                onClick={() => setActiveView('chat')}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2',
                  activeView === 'chat'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                )}
              >
                <MessageSquare size={16} />
                <span>Chat</span>
              </button>

              <button
                onClick={() => setActiveView('database')}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2',
                  activeView === 'database'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                )}
              >
                <Database size={16} />
                <span>Base de Datos</span>
              </button>
              <button
                onClick={() => setActiveView('medical')}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2',
                  activeView === 'medical'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                )}
              >
                <Calendar size={16} />
                <span>Agenda Médica</span>
              </button>
              <button
                onClick={() => setActiveView('lists')}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2',
                  activeView === 'lists'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                )}
              >
                <List size={16} />
                <span>Listas</span>
              </button>
              <button
                onClick={() => setActiveView('history')}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2',
                  activeView === 'history'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                )}
              >
                <FileText size={16} />
                <span>Historiales</span>
              </button>
              <button
                onClick={() => setActiveView('dashboard')}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2',
                  activeView === 'dashboard'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                )}
              >
                <Activity size={16} />
                <span>Dashboard</span>
              </button>
            </div>
          </div>

          {/* Contenido principal */}
          <div className="flex-1 overflow-hidden p-6">
            {activeView === 'chat' && <ChatContainer />}
            {activeView === 'database' && <CRUDInterface />}
            {activeView === 'medical' && <MedicalAgenda />}
            {activeView === 'lists' && <MedicalLists />}
            {activeView === 'history' && <MedicalHistoryManager />}
            {activeView === 'dashboard' && <MedicalDashboard />}
          </div>
        </div>


      </div>

      {/* Botón para mostrar panel izquierdo si está colapsado */}
      {sidebarCollapsed && (
        <button
          onClick={() => setSidebarCollapsed(false)}
          className="fixed left-4 top-20 z-40 p-2 bg-white/90 dark:bg-gray-800/90 border border-gray-200/50 dark:border-gray-700/50 rounded-lg shadow-lg hover:bg-white dark:hover:bg-gray-800 transition-all backdrop-blur-lg"
          title="Mostrar conversaciones"
        >
          <MessageSquare size={20} className="text-gray-600 dark:text-gray-400" />
        </button>
      )}

      {/* Modal de configuración completo */}
      <Modal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        title="Configuración"
        description="Personaliza tu experiencia con CognitaAI"
        size="lg"
      >
        <div className="space-y-8">
          {/* Configuración de tema */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Apariencia
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tema de la interfaz
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'light', label: 'Claro', preview: 'bg-white border-2 border-gray-300' },
                    { value: 'dark', label: 'Oscuro', preview: 'bg-gray-900 border-2 border-gray-600' },
                    { value: 'system', label: 'Automático', preview: 'bg-gradient-to-r from-white to-gray-900 border-2 border-gray-400' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() => handleThemeChange(option.value as any)}
                      className={cn(
                        'p-3 rounded-lg border-2 transition-all',
                        settings.theme === option.value
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      )}
                    >
                      <div className={cn('w-full h-8 rounded mb-2', option.preview)} />
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {option.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Configuración de notificaciones */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Notificaciones
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Notificaciones de escritorio
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Recibir notificaciones del navegador
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={settings.notifications}
                    onChange={() => handleToggleSetting('notifications')}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Sonidos
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Reproducir sonidos de notificación
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={settings.soundEnabled}
                    onChange={() => handleToggleSetting('soundEnabled')}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Configuración de privacidad */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Privacidad
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Guardar conversaciones localmente
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Almacenar historial en tu navegador
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={settings.autoSave}
                    onChange={() => handleToggleSetting('autoSave')}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Configuración de exportación */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Exportación
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Formato por defecto para exportar datos
                </label>
                <select
                  value={settings.exportFormat}
                  onChange={(e) => {
                    const newFormat = e.target.value as 'json' | 'txt' | 'csv';
                    setSettings(prev => ({ ...prev, exportFormat: newFormat }));
                    success('Configuración guardada', `Formato cambiado a ${newFormat.toUpperCase()}`);
                  }}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="json">JSON</option>
                  <option value="csv">CSV</option>
                  <option value="txt">Texto plano</option>
                </select>
              </div>
            </div>
          </div>

          {/* ========== NUEVA SECCIÓN: CONFIGURACIONES MÉDICAS ========== */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Configuraciones Médicas
            </h3>
            
            {/* Sub-tabs: Profesionales | Servicios */}
            <div className="flex space-x-2 mb-4">
              <button
                onClick={() => setMedicalConfigTab('profesionales')}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all',
                  medicalConfigTab === 'profesionales'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900'
                )}
              >
                Profesionales
              </button>
              <button
                onClick={() => setMedicalConfigTab('servicios')}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all',
                  medicalConfigTab === 'servicios'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900'
                )}
              >
                Servicios/Tratamientos
              </button>
            </div>
            
            {/* Contenido según tab seleccionado */}
            {medicalConfigTab === 'profesionales' && <ProfesionalesConfig />}
            {medicalConfigTab === 'servicios' && <ServiciosConfig />}
          </div>

          {/* Información de la aplicación */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Acerca de
            </h3>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold">C</span>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">CognitaAI</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Chatbot Inteligente</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Interfaz moderna para interactuar con CognitaAI. Desarrollado con React, TypeScript y Tailwind CSS.
              </p>
            </div>
          </div>
        </div>

        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => setShowSettings(false)}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSaveSettings}
          >
            Guardar Cambios
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

export default MainLayout;