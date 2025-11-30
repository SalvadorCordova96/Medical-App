import React, { useState } from 'react';
import { MedicalAssistantConfig } from '../../services/medicalAssistantLiveManager';

interface MedicalAssistantControlsProps {
  isConnected: boolean;
  currentMode: 'inactive' | 'consultation' | 'form_filling' | 'navigation';
  config: MedicalAssistantConfig;
  onToggleConnection: () => void;
  onStartConsultation: (patientId?: string) => void;
  onEndConsultation: () => void;
  onClearTranscript: () => void;
  onConfigUpdate: (newConfig: Partial<MedicalAssistantConfig>) => void;
}

export const MedicalAssistantControls: React.FC<MedicalAssistantControlsProps> = ({
  isConnected,
  currentMode,
  config,
  onToggleConnection,
  onStartConsultation,
  onEndConsultation,
  onClearTranscript,
  onConfigUpdate
}) => {
  const [showConfigPanel, setShowConfigPanel] = useState(false);
  const [patientId, setPatientId] = useState('');

  const voiceOptions = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
  const specialtyOptions = [
    'general', 'cardiologia', 'neurologia', 'pediatria', 
    'ginecologia', 'traumatologia', 'medicina_interna'
  ];

  return (
    <div className="medical-assistant-controls space-y-4">
      {/* Controles Principales */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">🎛️ Controles del Asistente</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Botón de Conexión Principal */}
          <div className="md:col-span-1">
            <button
              onClick={onToggleConnection}
              className={`w-full py-3 px-4 rounded-lg font-medium text-sm transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2 ${
                isConnected 
                  ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
              }`}
            >
              {isConnected ? (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Desconectar
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                  Conectar Gemini
                </>
              )}
            </button>
          </div>

          {/* Controles de Consulta */}
          <div className="md:col-span-2">
            {isConnected && (
              <div className="flex gap-2">
                {currentMode !== 'consultation' ? (
                  <>
                    <button
                      onClick={() => onStartConsultation(patientId || undefined)}
                      className="flex-1 py-2 px-3 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                      🎙️ Iniciar Consulta
                    </button>
                    
                    <input
                      type="text"
                      placeholder="ID Paciente (opcional)"
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-32"
                    />
                  </>
                ) : (
                  <>
                    <button
                      onClick={onEndConsultation}
                      className="flex-1 py-2 px-3 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                      ⏹️ Finalizar Consulta
                    </button>
                    
                    <button
                      onClick={onClearTranscript}
                      className="py-2 px-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                      🧹 Limpiar
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Estado Actual */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-green-500' : 'bg-red-500'
              }`}></div>
              <span className="text-gray-600">
                Estado: <span className="font-medium">{isConnected ? 'Conectado' : 'Desconectado'}</span>
              </span>
            </div>
            
            {currentMode !== 'inactive' && (
              <div className="flex items-center gap-2">
                <span className="text-gray-600">
                  Modo: <span className="font-medium capitalize">{currentMode.replace('_', ' ')}</span>
                </span>
              </div>
            )}
            
            <button
              onClick={() => setShowConfigPanel(!showConfigPanel)}
              className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
            >
              ⚙️ Configuración
            </button>
          </div>
        </div>
      </div>

      {/* Panel de Configuración */}
      {showConfigPanel && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h4 className="text-md font-medium text-gray-900 mb-4">⚙️ Configuración del Asistente</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Selección de Voz */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🎭 Voz del Asistente
              </label>
              <select
                value={config.voiceName}
                onChange={(e) => onConfigUpdate({ voiceName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {voiceOptions.map(voice => (
                  <option key={voice} value={voice}>{voice}</option>
                ))}
              </select>
            </div>

            {/* Especialidad Médica */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🩺 Especialidad Médica
              </label>
              <select
                value={config.medicalSpecialty}
                onChange={(e) => onConfigUpdate({ medicalSpecialty: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {specialtyOptions.map(specialty => (
                  <option key={specialty} value={specialty}>
                    {specialty.charAt(0).toUpperCase() + specialty.slice(1).replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            {/* Umbral de Relevancia */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🎯 Umbral de Relevancia ({Math.round(config.relevanceThreshold * 100)}%)
              </label>
              <input
                type="range"
                min="0.3"
                max="1.0"
                step="0.1"
                value={config.relevanceThreshold}
                onChange={(e) => onConfigUpdate({ relevanceThreshold: parseFloat(e.target.value) })}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Bajo (30%)</span>
                <span>Alto (100%)</span>
              </div>
            </div>

            {/* Toggle de Funciones */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                  🎙️ Transcripción Automática
                </label>
                <button
                  onClick={() => onConfigUpdate({ autoTranscription: !config.autoTranscription })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    config.autoTranscription ? 'bg-indigo-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      config.autoTranscription ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                  📝 Auto-llenado de Formularios
                </label>
                <button
                  onClick={() => onConfigUpdate({ autoFormFill: !config.autoFormFill })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    config.autoFormFill ? 'bg-indigo-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      config.autoFormFill ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                  🔄 Sincronización con Backend
                </label>
                <button
                  onClick={() => onConfigUpdate({ backendSyncEnabled: !config.backendSyncEnabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    config.backendSyncEnabled ? 'bg-indigo-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      config.backendSyncEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Instrucciones del Sistema */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              📋 Instrucciones Personalizadas
            </label>
            <textarea
              value={config.systemInstruction}
              onChange={(e) => onConfigUpdate({ systemInstruction: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Instrucciones específicas para el asistente médico..."
            />
          </div>

          {/* Botón de Guardar Configuración */}
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => setShowConfigPanel(false)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors"
            >
              ✅ Aplicar Configuración
            </button>
          </div>
        </div>
      )}

      {/* Indicadores de Estado */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
          <div className="text-2xl mb-1">🎤</div>
          <div className="text-xs text-gray-600">Transcripción</div>
          <div className={`text-sm font-medium ${config.autoTranscription ? 'text-green-600' : 'text-gray-400'}`}>
            {config.autoTranscription ? 'Activa' : 'Inactiva'}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
          <div className="text-2xl mb-1">📝</div>
          <div className="text-xs text-gray-600">Auto-llenado</div>
          <div className={`text-sm font-medium ${config.autoFormFill ? 'text-green-600' : 'text-gray-400'}`}>
            {config.autoFormFill ? 'Activo' : 'Inactivo'}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
          <div className="text-2xl mb-1">🔄</div>
          <div className="text-xs text-gray-600">Sync Backend</div>
          <div className={`text-sm font-medium ${config.backendSyncEnabled ? 'text-green-600' : 'text-gray-400'}`}>
            {config.backendSyncEnabled ? 'Activo' : 'Inactivo'}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
          <div className="text-2xl mb-1">🎯</div>
          <div className="text-xs text-gray-600">Relevancia</div>
          <div className="text-sm font-medium text-indigo-600">
            {Math.round(config.relevanceThreshold * 100)}%
          </div>
        </div>
      </div>
    </div>
  );
};