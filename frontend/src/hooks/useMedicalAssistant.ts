import { useState, useCallback, useRef, useEffect } from 'react';
import { MedicalAssistantLiveManager, MedicalAssistantConfig } from '../services/medicalAssistantLiveManager';
import { medicalBackendService } from '../services/medicalBackendService';

interface UseMedicalAssistantOptions {
  apiKey: string;
  autoConnect?: boolean;
  config?: Partial<MedicalAssistantConfig>;
}

interface UseMedicalAssistantReturn {
  // Estado
  isConnected: boolean;
  isListening: boolean;
  currentMode: 'inactive' | 'consultation' | 'form_filling' | 'navigation';
  currentTranscript: string;
  consultationLogs: any[];
  extractedData: any[];
  config: MedicalAssistantConfig;
  
  // Control
  connect: () => Promise<void>;
  disconnect: () => void;
  startConsultation: (patientId?: string) => void;
  endConsultation: () => void;
  updateConfig: (newConfig: Partial<MedicalAssistantConfig>) => void;
  clearTranscript: () => void;
  
  // Eventos
  onTranscriptionUpdate: (callback: (transcript: string, speaker: string) => void) => void;
  onMedicalDataExtracted: (callback: (data: any[]) => void) => void;
  onFormAutoFill: (callback: (updates: { field: string; value: string }[]) => void) => void;
  onNavigationRequest: (callback: (section: string, subSection?: string) => void) => void;
  onToolCall: (callback: (name: string, args: any) => Promise<any>) => void;
  onError: (callback: (error: Error) => void) => void;
  
  // Utilidades
  processMedicalText: (text: string) => Promise<any[]>;
  syncDataWithBackend: (data: any[]) => Promise<boolean>;
  exportConsultationData: () => any;
}

export const useMedicalAssistant = (options: UseMedicalAssistantOptions): UseMedicalAssistantReturn => {
  const { apiKey, autoConnect = false, config = {} } = options;
  
  // Estados principales
  const [isConnected, setIsConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [currentMode, setCurrentMode] = useState<'inactive' | 'consultation' | 'form_filling' | 'navigation'>('inactive');
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [consultationLogs, setConsultationLogs] = useState<any[]>([]);
  const [extractedData, setExtractedData] = useState<any[]>([]);
  
  // Configuración
  const [assistantConfig, setAssistantConfig] = useState<MedicalAssistantConfig>({
    voiceName: 'Kore',
    systemInstruction: `Eres un asistente médico inteligente especializado en CognitaAI. 
      Tu función es ayudar al profesional médico durante consultas, procedimientos y manejo de datos médicos.
      
      Capacidades principales:
      - Transcripción inteligente de conversaciones médico-paciente
      - Extracción automática de datos médicos relevantes
      - Llenado automático de formularios médicos
      - Control completo de la aplicación por voz
      - Sincronización automática con el sistema médico
      
      Instrucciones específicas:
      - Responde en español de manera profesional y empática
      - Confirma todas las acciones que realices con las herramientas
      - Si detectas datos médicos importantes, extráelos automáticamente
      - Nunca inventes información médica - solo reporta lo que escuches
      - Mantén la privacidad y confidencialidad de los datos del paciente
      - Si no entiendes algo, pide aclaración al profesional médico`,
    autoTranscription: true,
    autoFormFill: true,
    relevanceThreshold: 0.7,
    backendSyncEnabled: true,
    medicalSpecialty: 'general',
    ...config
  });

  // Referencias y callbacks
  const assistantRef = useRef<MedicalAssistantLiveManager | null>(null);
  const transcriptionCallback = useRef<(transcript: string, speaker: string) => void>();
  const dataExtractedCallback = useRef<(data: any[]) => void>();
  const formAutoFillCallback = useRef<(updates: { field: string; value: string }[]) => void>();
  const navigationCallback = useRef<(section: string, subSection?: string) => void>();
  const toolCallCallback = useRef<(name: string, args: any) => Promise<any>>();
  const errorCallback = useRef<(error: Error) => void>();

  // Inicializar asistente
  useEffect(() => {
    const assistant = new MedicalAssistantLiveManager(apiKey, {
      onLog: (message, type) => {
        const logEntry = {
          timestamp: new Date(),
          type,
          message,
          id: Date.now()
        };
        setConsultationLogs(prev => [...prev, logEntry]);
      },
      onStatusChange: setIsConnected,
      onError: (error) => {
        errorCallback.current?.(error);
      },
      onToolCall: async (name, args) => {
        if (toolCallCallback.current) {
          return await toolCallCallback.current(name, args);
        }
        
        // Implementación por defecto para funciones básicas
        switch (name) {
          case 'navigate_to_section':
            navigationCallback.current?.(args.section, args.sub_section);
            return `Navegando a ${args.section}`;
          
          case 'create_medical_history':
            try {
              const result = await medicalBackendService.createMedicalHistory(args);
              return `Historial médico creado: ${result.id}`;
            } catch (error) {
              throw new Error(`Error creando historial: ${error}`);
            }
          
          case 'schedule_medical_appointment':
            try {
              const result = await medicalBackendService.scheduleAppointment(args);
              return `Cita programada: ${result.id}`;
            } catch (error) {
              throw new Error(`Error programando cita: ${error}`);
            }
          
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
        transcriptionCallback.current?.(transcript, speaker);
      },
      onMedicalDataExtracted: (data) => {
        setExtractedData(prev => [...prev, ...data]);
        dataExtractedCallback.current?.(data);
      },
      onFormAutoFill: (updates) => {
        formAutoFillCallback.current?.(updates);
      },
      onNavigationRequested: (section, subSection) => {
        navigationCallback.current?.(section, subSection);
      }
    });

    assistantRef.current = assistant;

    // Auto-conectar si está habilitado
    if (autoConnect) {
      assistant.connect(assistantConfig);
    }

    return () => {
      assistant.disconnect();
    };
  }, [apiKey, autoConnect]);

  // Funciones de control principales
  const connect = useCallback(async () => {
    if (assistantRef.current) {
      await assistantRef.current.connect(assistantConfig);
    }
  }, [assistantConfig]);

  const disconnect = useCallback(() => {
    if (assistantRef.current) {
      assistantRef.current.disconnect();
    }
    setCurrentMode('inactive');
    setIsListening(false);
  }, []);

  const startConsultation = useCallback((patientId?: string) => {
    if (assistantRef.current) {
      setCurrentMode('consultation');
      // El manager manejará la lógica de inicio de consulta
    }
  }, []);

  const endConsultation = useCallback(() => {
    if (assistantRef.current) {
      assistantRef.current.endConsultation();
    }
    setCurrentMode('inactive');
    setIsListening(false);
  }, []);

  const updateConfig = useCallback((newConfig: Partial<MedicalAssistantConfig>) => {
    const updatedConfig = { ...assistantConfig, ...newConfig };
    setAssistantConfig(updatedConfig);
    
    if (assistantRef.current) {
      assistantRef.current.updateConfig(newConfig);
    }
  }, [assistantConfig]);

  const clearTranscript = useCallback(() => {
    setCurrentTranscript('');
    setConsultationLogs([]);
    setExtractedData([]);
  }, []);

  // Funciones de procesamiento
  const processMedicalText = useCallback(async (text: string): Promise<any[]> => {
    // Aquí implementarías la lógica de análisis de relevancia
    // Por ahora retornamos un array vacío
    return [];
  }, []);

  const syncDataWithBackend = useCallback(async (data: any[]): Promise<boolean> => {
    try {
      const result = await medicalBackendService.syncExtractedData(data);
      return result.success;
    } catch (error) {
      console.error('Error sincronizando datos:', error);
      return false;
    }
  }, []);

  const exportConsultationData = useCallback(() => {
    return {
      config: assistantConfig,
      transcript: currentTranscript,
      logs: consultationLogs,
      extracted_data: extractedData,
      session_duration: Date.now(),
      mode: currentMode
    };
  }, [assistantConfig, currentTranscript, consultationLogs, extractedData, currentMode]);

  // Funciones de registro de callbacks
  const onTranscriptionUpdate = useCallback((callback: (transcript: string, speaker: string) => void) => {
    transcriptionCallback.current = callback;
  }, []);

  const onMedicalDataExtracted = useCallback((callback: (data: any[]) => void) => {
    dataExtractedCallback.current = callback;
  }, []);

  const onFormAutoFill = useCallback((callback: (updates: { field: string; value: string }[]) => void) => {
    formAutoFillCallback.current = callback;
  }, []);

  const onNavigationRequest = useCallback((callback: (section: string, subSection?: string) => void) => {
    navigationCallback.current = callback;
  }, []);

  const onToolCall = useCallback((callback: (name: string, args: any) => Promise<any>) => {
    toolCallCallback.current = callback;
  }, []);

  const onError = useCallback((callback: (error: Error) => void) => {
    errorCallback.current = callback;
  }, []);

  return {
    // Estado
    isConnected,
    isListening,
    currentMode,
    currentTranscript,
    consultationLogs,
    extractedData,
    config: assistantConfig,
    
    // Control
    connect,
    disconnect,
    startConsultation,
    endConsultation,
    updateConfig,
    clearTranscript,
    
    // Eventos
    onTranscriptionUpdate,
    onMedicalDataExtracted,
    onFormAutoFill,
    onNavigationRequest,
    onToolCall,
    onError,
    
    // Utilidades
    processMedicalText,
    syncDataWithBackend,
    exportConsultationData
  };
};

// Hook específico para uso con formularios médicos
export const useMedicalFormAssistant = (options: UseMedicalAssistantOptions & {
  formRef?: React.RefObject<HTMLFormElement>;
}) => {
  const medicalAssistant = useMedicalAssistant(options);
  const { formRef } = options;

  // Callback para auto-llenado de formularios
  useEffect(() => {
    if (formRef?.current) {
      medicalAssistant.onFormAutoFill((updates) => {
        updates.forEach(({ field, value }) => {
          const formElement = formRef.current?.querySelector(`[name="${field}"], #${field}`);
          if (formElement) {
            if (formElement instanceof HTMLInputElement || formElement instanceof HTMLTextAreaElement) {
              formElement.value = value;
              formElement.dispatchEvent(new Event('input', { bubbles: true }));
              formElement.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }
        });
      });
    }
  }, [formRef, medicalAssistant]);

  return medicalAssistant;
};

// Hook para uso con navegación de aplicación
export const useMedicalNavigationAssistant = (options: UseMedicalAssistantOptions & {
  onNavigate: (section: string, subSection?: string) => void;
}) => {
  const medicalAssistant = useMedicalAssistant(options);
  const { onNavigate } = options;

  // Callback para navegación
  useEffect(() => {
    medicalAssistant.onNavigationRequest(onNavigate);
  }, [onNavigate, medicalAssistant]);

  return medicalAssistant;
};