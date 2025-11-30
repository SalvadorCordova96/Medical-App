import React, { useState, useCallback, useEffect, useRef } from 'react';
import { MedicalAssistantLiveManager, MedicalAssistantConfig } from '../../services/medicalAssistantLiveManager';
import { MedicalTranscriptionDisplay } from './MedicalTranscriptionDisplay';
import { AutoFillStatus } from './AutoFillStatus';
import { MedicalAssistantControls } from './MedicalAssistantControls';
import { ConsultationStatus } from './ConsultationStatus';

interface MedicalAssistantProps {
  apiKey: string;
  onNavigationRequest: (section: string, subSection?: string) => void;
  onFormAutoFill: (updates: { field: string; value: string }[]) => void;
  onMedicalDataExtracted: (data: any[]) => void;
}

export const MedicalAssistant: React.FC<MedicalAssistantProps> = ({
  apiKey,
  onNavigationRequest,
  onFormAutoFill,
  onMedicalDataExtracted
}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [consultationLogs, setConsultationLogs] = useState<any[]>([]);
  const [config, setConfig] = useState<MedicalAssistantConfig>({
    voiceName: 'Kore',
    systemInstruction: 'Eres un asistente médico inteligente especializado en CognitaAI.',
    autoTranscription: true,
    autoFormFill: true,
    relevanceThreshold: 0.7,
    backendSyncEnabled: true,
    medicalSpecialty: 'general'
  });

  const assistantRef = useRef<MedicalAssistantLiveManager | null>(null);
  const [currentMode, setCurrentMode] = useState<'inactive' | 'consultation' | 'form_filling' | 'navigation'>('inactive');

  // Log helper
  const addLog = useCallback((message: string, type: 'user' | 'model' | 'tool' | 'system' | 'transcription') => {
    const logEntry = {
      timestamp: new Date(),
      type,
      message,
      id: Date.now()
    };
    setConsultationLogs(prev => [...prev, logEntry]);
  }, []);

  // Inicializar asistente
  useEffect(() => {
    const assistant = new MedicalAssistantLiveManager(apiKey, {
      onLog: addLog,
      onStatusChange: setIsConnected,
      onError: (error) => {
        addLog(`Error: ${error.message}`, 'system');
        setIsConnected(false);
      },
      onToolCall: async (name, args) => {
        addLog(`Ejecutando función médica: ${name}`, 'tool');

        // Implementar lógica específica para funciones médicas
        switch (name) {
          case 'navigate_to_section':
            onNavigationRequest(args.section, args.sub_section);
            return `Navegando a ${args.section}`;

          case 'create_medical_history':
            // Aquí integrarías con tu sistema médico
            return 'Historial médico creado exitosamente';

          case 'schedule_medical_appointment':
            return 'Cita médica programada exitosamente';

          default:
            return 'Función ejecutada';
        }
      },
      onTranscriptionUpdate: (transcript, speaker) => {
        setCurrentTranscript(prev => {
          const newTranscript = prev + ` ${speaker}: ${transcript}`;
          return newTranscript.trim();
        });
        setIsListening(speaker === 'speaker');
      },
      onMedicalDataExtracted: (data) => {
        onMedicalDataExtracted(data);
        addLog(`Se extrajeron ${data.length} datos médicos relevantes`, 'system');
      },
      onFormAutoFill: (updates) => {
        onFormAutoFill(updates);
        addLog(`Actualizando ${updates.length} campos del formulario automáticamente`, 'system');
      },
      onNavigationRequested: (section, subSection) => {
        onNavigationRequest(section, subSection);
      }
    });

    assistantRef.current = assistant;

    return () => {
      assistant.disconnect();
    };
  }, [apiKey, addLog, onNavigationRequest, onFormAutoFill, onMedicalDataExtracted]);

  // Funciones de control
  const toggleConnection = async () => {
    if (isConnected) {
      assistantRef.current?.disconnect();
    } else {
      await assistantRef.current?.connect(config);
    }
  };

  const startConsultation = useCallback((patientId?: string) => {
    if (assistantRef.current) {
      // Activar modo consulta
      assistantRef.current.updateConfig({ ...config });
      setCurrentMode('consultation');
      addLog('Modo consulta activado. Iniciando transcripción médica...', 'system');
    }
  }, [config, addLog]);

  const endConsultation = useCallback(() => {
    if (assistantRef.current) {
      assistantRef.current.endConsultation();
      setCurrentMode('inactive');
      addLog('Consulta finalizada.', 'system');
    }
  }, [addLog]);

  const clearTranscript = useCallback(() => {
    setCurrentTranscript('');
    setConsultationLogs([]);
    addLog('Transcripción y logs limpiados.', 'system');
  }, [addLog]);

  const updateConfig = useCallback((newConfig: Partial<MedicalAssistantConfig>) => {
    const updatedConfig = { ...config, ...newConfig };
    setConfig(updatedConfig);

    if (assistantRef.current) {
      assistantRef.current.updateConfig(newConfig);
    }

    addLog('Configuración del asistente actualizada.', 'system');
  }, [config, addLog]);

  return (
    <div className="medical-assistant-container">
      {/* Header del Asistente */}
      <div className="medical-assistant-header">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              🩺 Asistente Médico CognitaAI
            </h2>
            <p className="text-sm text-gray-600">
              Gemini Live + Transcripción Inteligente
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Estado de conexión */}
            <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs ${isConnected
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
              }`}>
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
              {isConnected ? 'Conectado' : 'Desconectado'}
            </div>

            {/* Modo actual */}
            <div className={`px-2 py-1 rounded-full text-xs ${currentMode === 'consultation' ? 'bg-blue-100 text-blue-800' :
                currentMode === 'form_filling' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
              }`}>
              {currentMode === 'consultation' ? '🎙️ Consulta Activa' :
                currentMode === 'form_filling' ? '📝 Llenando Formularios' :
                  '⏸️ Inactivo'}
            </div>
          </div>
        </div>
      </div>

      {/* Controles Principales */}
      <MedicalAssistantControls
        isConnected={isConnected}
        currentMode={currentMode}
        config={config}
        onToggleConnection={toggleConnection}
        onStartConsultation={startConsultation}
        onEndConsultation={endConsultation}
        onClearTranscript={clearTranscript}
        onConfigUpdate={updateConfig}
      />

      {/* Estado de Consulta */}
      <ConsultationStatus
        isListening={isListening}
        currentTranscript={currentTranscript}
        mode={currentMode}
        transcriptLength={currentTranscript.length}
      />

      {/* Transcripción en Tiempo Real */}
      <MedicalTranscriptionDisplay
        transcript={currentTranscript}
        logs={consultationLogs}
        isListening={isListening}
        onClearTranscript={clearTranscript}
      />

      {/* Estado de Auto-llenado */}
      <AutoFillStatus
        config={config}
        isEnabled={config.autoFormFill}
        onToggle={enabled => updateConfig({ autoFormFill: enabled })}
      />

      {/* Footer con información */}
      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <div className="text-xs text-gray-600 space-y-1">
          <div className="flex justify-between">
            <span>Voz actual:</span>
            <span className="font-medium">{config.voiceName}</span>
          </div>
          <div className="flex justify-between">
            <span>Especialidad:</span>
            <span className="font-medium">{config.medicalSpecialty}</span>
          </div>
          <div className="flex justify-between">
            <span>Umbral de relevancia:</span>
            <span className="font-medium">{Math.round(config.relevanceThreshold * 100)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};