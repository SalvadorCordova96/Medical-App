// Layout principal de la aplicación CON ASISTENTE MÉDICO
import React, { useState, useEffect } from 'react';
import Header from './Header';
import ConversationList from '../Sidebar/ConversationList';

import ChatContainer from '../Chat/ChatContainer';
import CRUDInterface from '../Database/CRUDInterface';
import MedicalAgenda from '../Medical/Agenda/MedicalAgenda';
import MedicalLists from '../Medical/Agenda/MedicalLists';
import MedicalHistoryManager from '../Medical/History/MedicalHistoryManager';
import { MedicalDashboard } from '../Medical/MedicalDashboard';
import { MedicalAssistant } from '../Medical/MedicalAssistant';
import { Modal, ModalFooter } from '../UI/Modal';
import Button from '../UI/Button';
import { Database, MessageSquare, Calendar, Activity, List, FileText, Stethoscope } from 'lucide-react';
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
  const [activeView, setActiveView] = useState<'chat' | 'database' | 'medical' | 'lists' | 'history' | 'dashboard' | 'assistant'>('chat');
  const [showSettings, setShowSettings] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [medicalConfigTab, setMedicalConfigTab] = useState<'profesionales' | 'servicios'>('profesionales');

  // Estado del asistente médico
  const [medicalAssistantApiKey, setMedicalAssistantApiKey] = useState('');
  const [isAssistantConfigured, setIsAssistantConfigured] = useState(false);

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

  // Handlers para el asistente médico
  const handleNavigationRequest = (section: string, subSection?: string) => {
    // Mapear secciones del asistente a vistas de la aplicación
    const viewMapping: { [key: string]: any } = {
      'dashboard_medico': 'dashboard',
      'agenda_medica': 'medical',
      'lista_pacientes': 'lists',
      'historiales_medicos': 'history',
      'medical_dashboard': 'dashboard',
      'patient_lists': 'lists',
      'medical_history': 'history'
    };

    const targetView = viewMapping[section] || 'chat';
    setActiveView(targetView);
    
    success('Navegación por voz', `Navegando a ${targetView} via asistente médico`);
  };

  const handleFormAutoFill = (updates: { field: string; value: string }[]) => {
    success('Auto-llenado activado', `${updates.length} campos actualizados automáticamente`);
  };

  const handleMedicalDataExtracted = (data: any[]) => {
    if (data.length > 0) {
      success('Datos médicos detectados', `Se extrajeron ${data.length} datos relevantes`);
    }
  };

  const handleAssistantError = (error: Error) => {
    console.error('Error del asistente médico:', error);
    // Aquí podrías mostrar una notificación de error más específica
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
                onClick={() => setActiveView('assistant')}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2',
                  activeView === 'assistant'
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                )}
                title="Asistente Médico con Gemini Live"
              >
                <Stethoscope size={16} />
                <span>Asistente IA</span>
                {activeView !== 'assistant' && (
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                )}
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
            
            {activeView === 'assistant' && (
              <div className="h-full flex flex-col">
                {!medicalAssistantApiKey ? (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="bg-white rounded-lg border border-gray-200 p-8 max-w-md w-full text-center">
                      <div className="text-6xl mb-4">🩺</div>
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">
                        Asistente Médico CognitaAI
                      </h2>
                      <p className="text-gray-600 mb-6">
                        Potenciado por Gemini Live API para transcripción médica inteligente y control por voz
                      </p>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            API Key de Gemini
                          </label>
                          <input
                            type="password"
                            value={medicalAssistantApiKey}
                            onChange={(e) => setMedicalAssistantApiKey(e.target.value)}
                            placeholder="Ingresa tu API Key de Gemini..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                          />
                        </div>
                        
                        <button
                          onClick={() => setIsAssistantConfigured(true)}
                          disabled={!medicalAssistantApiKey.trim()}
                          className="w-full py-3 px-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors"
                        >
                          ✅ Activar Asistente Médico
                        </button>
                      </div>
                      
                      <div className="mt-6 text-xs text-gray-500 space-y-1">
                        <div>🎤 Transcripción médica en tiempo real</div>
                        <div>📝 Auto-llenado de formularios</div>
                        <div>🛠️ Control por voz de la aplicación</div>
                        <div>🔄 Sincronización automática con backend</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <MedicalAssistant
                    apiKey={medicalAssistantApiKey}
                    onNavigationRequest={handleNavigationRequest}
                    onFormAutoFill={handleFormAutoFill}
                    onMedicalDataExtracted={handleMedicalDataExtracted}
                  />
                )}
              </div>
            )}
            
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
          <MessageSquare size={20} />
        </button>
      )}

      {/* Modal de configuración */}
      {showSettings && (
        <Modal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          title="Configuración de CognitaAI"
          size="lg"
        >
          <div className="space-y-6">
            {/* Configuración de tema */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-3">🎨 Apariencia</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">Tema</label>
                  <select
                    value={settings.theme}
                    onChange={(e) => handleThemeChange(e.target.value as any)}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                  >
                    <option value="light">Claro</option>
                    <option value="dark">Oscuro</option>
                    <option value="system">Sistema</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Configuración de notificaciones */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-3">🔔 Notificaciones</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Notificaciones habilitadas</span>
                  <button
                    onClick={() => handleToggleSetting('notifications')}
                    className={cn(
                      'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                      settings.notifications ? 'bg-indigo-600' : 'bg-gray-200'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                        settings.notifications ? 'translate-x-6' : 'translate-x-1'
                      )}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Sonidos habilitados</span>
                  <button
                    onClick={() => handleToggleSetting('soundEnabled')}
                    className={cn(
                      'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                      settings.soundEnabled ? 'bg-indigo-600' : 'bg-gray-200'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                        settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                      )}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Configuración de datos */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-3">💾 Datos</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Auto-guardado</span>
                  <button
                    onClick={() => handleToggleSetting('autoSave')}
                    className={cn(
                      'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                      settings.autoSave ? 'bg-indigo-600' : 'bg-gray-200'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                        settings.autoSave ? 'translate-x-6' : 'translate-x-1'
                      )}
                    />
                  </button>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Formato de exportación</label>
                  <select
                    value={settings.exportFormat}
                    onChange={(e) => setSettings(prev => ({ ...prev, exportFormat: e.target.value as any }))}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                  >
                    <option value="json">JSON</option>
                    <option value="csv">CSV</option>
                    <option value="xlsx">Excel</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Configuración médica */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-3">🩺 Configuración Médica</h3>
              <div className="space-y-3">
                <div className="text-sm text-gray-600">
                  <p className="mb-2">Para usar el Asistente Médico con Gemini Live:</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs">
                    <li>Obtén tu API Key en <a href="https://ai.google.dev/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google AI Studio</a></li>
                    <li>Ve a la pestaña "Asistente IA" para configurar</li>
                    <li>Activa los permisos de micrófono en tu navegador</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>

          <ModalFooter>
            <Button variant="secondary" onClick={() => setShowSettings(false)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleSaveSettings}>
              Guardar
            </Button>
          </ModalFooter>
        </Modal>
      )}
    </div>
  );
};

export default MainLayout;