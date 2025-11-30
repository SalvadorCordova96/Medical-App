import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { ALL_MEDICAL_FUNCTIONS } from './geminiFunctions';

// =============================================================================
// TIPOS E INTERFACES
// =============================================================================

export interface MedicalAssistantConfig {
  voiceName: string;
  systemInstruction: string;
  autoTranscription: boolean;
  autoFormFill: boolean;
  relevanceThreshold: number;
  backendSyncEnabled: boolean;
  medicalSpecialty: string;
}

export interface MedicalTranscriptionData {
  field_name: string;
  value: string;
  confidence: number;
  source_text: string;
  timestamp: Date;
  relevance_score: number;
  form_section: string;
}

export interface ConsultationState {
  id: string;
  patient_id: string;
  doctor_id: string;
  start_time: Date;
  current_transcript: string[];
  extracted_data: MedicalTranscriptionData[];
  is_active: boolean;
  mode: 'consultation' | 'form_filling' | 'navigation' | 'analysis';
}

export interface MedicalAssistantCallbacks {
  onLog: (message: string, type: 'user' | 'model' | 'tool' | 'system' | 'transcription') => void;
  onToolCall: (name: string, args: any) => Promise<any>;
  onStatusChange: (isConnected: boolean) => void;
  onError: (error: Error) => void;
  onTranscriptionUpdate: (transcript: string, speaker: string) => void;
  onMedicalDataExtracted: (data: MedicalTranscriptionData[]) => void;
  onFormAutoFill: (fieldUpdates: { field: string; value: string }[]) => void;
  onNavigationRequested: (section: string, subSection?: string) => void;
}

// =============================================================================
// MANAGER PRINCIPAL DEL ASISTENTE MÉDICO
// =============================================================================

export class MedicalAssistantLiveManager {
  private ai: GoogleGenAI;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private nextStartTime = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private sessionPromise: Promise<any> | null = null;
  private callbacks: MedicalAssistantCallbacks;
  private active = false;
  
  // Estado del asistente
  private config: MedicalAssistantConfig;
  private currentConsultation: ConsultationState | null = null;
  private medicalTranscriber: MedicalTranscriber;
  private relevanceAnalyzer: MedicalRelevanceAnalyzer;
  private formAutoFiller: FormAutoFiller;
  private backendSync: MedicalBackendSync;

  constructor(apiKey: string, callbacks: MedicalAssistantCallbacks) {
    this.ai = new GoogleGenAI({ apiKey });
    this.callbacks = callbacks;
    
    // Configuración por defecto
    this.config = {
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
      medicalSpecialty: 'general'
    };

    // Inicializar componentes
    this.medicalTranscriber = new MedicalTranscriber();
    this.relevanceAnalyzer = new MedicalRelevanceAnalyzer();
    this.formAutoFiller = new FormAutoFiller();
    this.backendSync = new MedicalBackendSync();

    this.setupEventListeners();
  }

  // =============================================================================
  // CONEXIÓN Y CONFIGURACIÓN
  // =============================================================================

  public async connect(config: Partial<MedicalAssistantConfig> = {}) {
    if (this.active) return;

    try {
      // Actualizar configuración
      this.config = { ...this.config, ...config };
      this.callbacks.onLog("Inicializando contextos de audio médico...", "system");

      this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ 
        sampleRate: 16000 
      });
      this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ 
        sampleRate: 24000 
      });

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.callbacks.onLog("Conectando al API Gemini Live Médico...", "system");

      this.sessionPromise = this.ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: this.config.voiceName } }
          },
          systemInstruction: this.config.systemInstruction,
          tools: [{ functionDeclarations: ALL_MEDICAL_FUNCTIONS }]
        },
        callbacks: {
          onopen: () => {
            this.callbacks.onStatusChange(true);
            this.callbacks.onLog("Conexión establecida con asistente médico.", "system");
            this.startAudioInput(stream);
            if (this.config.autoTranscription) {
              this.startConsultationMode();
            }
          },
          onmessage: (message: LiveServerMessage) => this.handleMessage(message),
          onclose: () => {
            this.callbacks.onStatusChange(false);
            this.callbacks.onLog("Conexión cerrada.", "system");
            this.disconnect();
          },
          onerror: (e) => {
            this.callbacks.onError(new Error("Error del API Gemini Live"));
            this.disconnect();
          }
        }
      });

      this.active = true;

    } catch (err: any) {
      this.callbacks.onError(err);
      this.disconnect();
    }
  }

  private startAudioInput(stream: MediaStream) {
    if (!this.inputAudioContext) return;

    const source = this.inputAudioContext.createMediaStreamSource(stream);
    const scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);

    scriptProcessor.onaudioprocess = (e) => {
      if (!this.active) return;
      
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmBlob = this.createPcmBlob(inputData);

      this.sessionPromise?.then((session) => {
        session.sendRealtimeInput({ media: pcmBlob });
      });
    };

    source.connect(scriptProcessor);
    scriptProcessor.connect(this.inputAudioContext.destination);
  }

  // =============================================================================
  // MANEJO DE MENSAJES
  // =============================================================================

  private async handleMessage(message: LiveServerMessage) {
    // 1. Manejar transcripción de entrada
    if (message.serverContent?.inputTranscription) {
      const transcript = message.serverContent.inputTranscription.text;
      const isFinal = (message.serverContent.inputTranscription as any).isFinal ?? false;
      
      if (isFinal) {
        this.callbacks.onLog(`Transcripción: ${transcript}`, "transcription");
        this.callbacks.onTranscriptionUpdate(transcript, "speaker");
        
        if (this.currentConsultation?.is_active) {
          await this.processMedicalTranscript(transcript);
        }
      }
    }

    // 2. Manejar transcripción de salida
    if (message.serverContent?.outputTranscription) {
      const response = message.serverContent.outputTranscription.text;
      const isFinal = (message.serverContent.outputTranscription as any).isFinal ?? false;
      
      if (isFinal) {
        this.callbacks.onLog(`Gemini: ${response}`, "model");
      }
    }

    // 3. Manejar audio de salida
    const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
    if (base64Audio && this.outputAudioContext) {
      try {
        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
        const audioBuffer = await this.decodeAudioData(
          this.base64ToUint8Array(base64Audio),
          this.outputAudioContext
        );

        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputAudioContext.destination);
        source.addEventListener('ended', () => this.sources.delete(source));
        source.start(this.nextStartTime);
        this.sources.add(source);

        this.nextStartTime += audioBuffer.duration;
      } catch (e) {
        console.error("Error decodificando audio médico:", e);
      }
    }

    // 4. Manejar interrupciones
    if (message.serverContent?.interrupted) {
      this.callbacks.onLog("Modelo interrumpido por el usuario.", "system");
      this.sources.forEach(source => source.stop());
      this.sources.clear();
      this.nextStartTime = 0;
    }

    // 5. Manejar Function Calls
    if (message.toolCall) {
      this.callbacks.onLog(`Llamadas a función recibidas: ${message.toolCall.functionCalls.length}`, "system");

      for (const fc of message.toolCall.functionCalls) {
        this.callbacks.onLog(`Ejecutando función médica: ${fc.name}`, "tool");

        try {
          const result = await this.handleMedicalFunctionCall(fc.name, fc.args);

          this.sessionPromise?.then((session) => {
            session.sendToolResponse({
              functionResponses: {
                id: fc.id,
                name: fc.name,
                response: { result: result }
              }
            });
          });

          this.callbacks.onLog(`Función ${fc.name} completada exitosamente.`, "tool");
        } catch (error) {
          this.callbacks.onLog(`Función ${fc.name} falló: ${error}`, "system");
          // Enviar error de vuelta al modelo
          this.sessionPromise?.then((session) => {
            session.sendToolResponse({
              functionResponses: {
                id: fc.id,
                name: fc.name,
                response: { error: `Error ejecutando función: ${error}` }
              }
            });
          });
        }
      }
    }

    // 6. Manejar turno completo
    if (message.serverContent?.turnComplete) {
      this.callbacks.onLog("Turno de conversación completado.", "system");
    }
  }

  // =============================================================================
  // PROCESAMIENTO MÉDICO ESPECÍFICO
  // =============================================================================

  private async processMedicalTranscript(transcript: string) {
    if (!this.currentConsultation) return;

    try {
      // Analizar relevancia médica
      const extractedData = this.relevanceAnalyzer.analyzeMedicalText(transcript);
      
      if (extractedData.length > 0) {
        // Agregar a la consulta actual
        this.currentConsultation.extracted_data.push(...extractedData);
        this.currentConsultation.current_transcript.push(transcript);

        // Notificar datos extraídos
        this.callbacks.onMedicalDataExtracted(extractedData);

        // Auto-llenado si está habilitado
        if (this.config.autoFormFill) {
          const formUpdates = this.formAutoFiller.prepareFormUpdates(extractedData);
          if (formUpdates.length > 0) {
            this.callbacks.onFormAutoFill(formUpdates);
          }
        }

        // Sincronización con backend si está habilitada
        if (this.config.backendSyncEnabled) {
          await this.backendSync.syncExtractedData(extractedData);
        }
      }

    } catch (error) {
      this.callbacks.onError(new Error(`Error procesando transcripción médica: ${error}`));
    }
  }

  private async handleMedicalFunctionCall(functionName: string, args: any): Promise<any> {
    switch (functionName) {
      case 'create_medical_history':
        return await this.handleCreateMedicalHistory(args);
      
      case 'schedule_medical_appointment':
        return await this.handleScheduleAppointment(args);
      
      case 'navigate_to_section':
        return await this.handleNavigation(args);
      
      case 'get_medical_metrics':
        return await this.handleGetMetrics(args);
      
      case 'process_medical_transcription':
        return await this.handleProcessTranscription(args);
      
      case 'activate_assistant_mode':
        return await this.handleActivateMode(args);
      
      default:
        throw new Error(`Función médica no implementada: ${functionName}`);
    }
  }

  // =============================================================================
  // HANDLERS DE FUNCIONES MÉDICAS
  // =============================================================================

  private async handleCreateMedicalHistory(args: any): Promise<any> {
    this.callbacks.onLog(`Creando historial médico para: ${args.patient_name}`, "tool");
    
    // Aquí integrarías con tu sistema médico existente
    // Por ejemplo, llamando a tu API médica
    const result = await this.backendSync.createMedicalHistory(args);
    
    return `Historial médico creado exitosamente para ${args.patient_name} con ID: ${result.id}`;
  }

  private async handleScheduleAppointment(args: any): Promise<any> {
    this.callbacks.onLog(`Programando cita para: ${args.patient_name}`, "tool");
    
    const result = await this.backendSync.scheduleAppointment(args);
    
    return `Cita programada para ${args.patient_name} el ${args.appointment_date} a las ${args.appointment_time} con el Dr. ${args.doctor_name}`;
  }

  private async handleNavigation(args: any): Promise<any> {
    this.callbacks.onLog(`Navegando a sección: ${args.section}`, "tool");
    
    this.callbacks.onNavigationRequested(args.section, args.sub_section);
    
    return `Navegado exitosamente a ${args.section}${args.sub_section ? ` > ${args.sub_section}` : ''}`;
  }

  private async handleGetMetrics(args: any): Promise<any> {
    this.callbacks.onLog(`Obteniendo métricas: ${args.metric_type}`, "tool");
    
    const metrics = await this.backendSync.getMedicalMetrics(args);
    
    return `Métricas obtenidas: ${JSON.stringify(metrics, null, 2)}`;
  }

  private async handleProcessTranscription(args: any): Promise<any> {
    this.callbacks.onLog("Procesando transcripción médica...", "tool");
    
    const analysis = this.relevanceAnalyzer.analyzeMedicalText(args.transcription_text);
    
    return `Se extrajeron ${analysis.length} datos médicos relevantes de la transcripción.`;
  }

  private async handleActivateMode(args: any): Promise<any> {
    this.callbacks.onLog(`Activando modo: ${args.mode}`, "tool");
    
    if (args.patient_context) {
      this.startConsultationMode(args.patient_context);
    }
    
    return `Modo ${args.mode} activado exitosamente.`;
  }

  // =============================================================================
  // MODOS DE CONSULTA
  // =============================================================================

  private startConsultationMode(patientId?: string) {
    this.currentConsultation = {
      id: this.generateConsultationId(),
      patient_id: patientId || '',
      doctor_id: '', // Obtener del contexto actual
      start_time: new Date(),
      current_transcript: [],
      extracted_data: [],
      is_active: true,
      mode: 'consultation'
    };

    this.callbacks.onLog("Modo consulta activado. Iniciando transcripción médica...", "system");
  }

  public endConsultation() {
    if (this.currentConsultation) {
      this.currentConsultation.is_active = false;
      this.currentConsultation.end_time = new Date();
      
      this.backendSync.saveConsultation(this.currentConsultation);
      this.callbacks.onLog("Consulta finalizada y guardada.", "system");
    }
  }

  // =============================================================================
  // UTILIDADES
  // =============================================================================

  private setupEventListeners() {
    // Configurar listeners de backend sync
    this.backendSync.on('syncSuccess', (data) => {
      this.callbacks.onLog(`Datos sincronizados exitosamente: ${data}`, "system");
    });

    this.backendSync.on('syncError', (error) => {
      this.callbacks.onError(new Error(`Error de sincronización: ${error}`));
    });
  }

  private createPcmBlob(float32Array: Float32Array): any {
    // Convertir Float32Array a blob PCM para Gemini
    const length = float32Array.length;
    const buffer = new ArrayBuffer(length * 2);
    const view = new DataView(buffer);
    
    for (let i = 0; i < length; i++) {
      const sample = Math.max(-1, Math.min(1, float32Array[i]));
      view.setInt16(i * 2, sample * 0x7FFF, true);
    }
    
    return {
      mimeType: 'audio/pcm',
      data: btoa(String.fromCharCode(...new Uint8Array(buffer)))
    };
  }

  private base64ToUint8Array(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const length = binaryString.length;
    const bytes = new Uint8Array(length);
    
    for (let i = 0; i < length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    return bytes;
  }

  private async decodeAudioData(data: Uint8Array, audioContext: AudioContext): Promise<AudioBuffer> {
    const arrayBuffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    return await audioContext.decodeAudioData(arrayBuffer);
  }

  private generateConsultationId(): string {
    return `consultation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // =============================================================================
  // CONTROL PÚBLICO
  // =============================================================================

  public disconnect() {
    this.active = false;
    
    if (this.currentConsultation) {
      this.endConsultation();
    }

    this.sessionPromise?.then(session => session.close());
    this.sessionPromise = null;

    if (this.inputAudioContext) {
      this.inputAudioContext.close();
      this.inputAudioContext = null;
    }
    
    if (this.outputAudioContext) {
      this.outputAudioContext.close();
      this.outputAudioContext = null;
    }
    
    this.sources.clear();
    this.callbacks.onStatusChange(false);
  }

  public updateConfig(newConfig: Partial<MedicalAssistantConfig>) {
    this.config = { ...this.config, ...newConfig };
  }

  public getCurrentConfig(): MedicalAssistantConfig {
    return { ...this.config };
  }

  public isActive(): boolean {
    return this.active;
  }
}

// =============================================================================
// COMPONENTES AUXILIARES
// =============================================================================

class MedicalTranscriber {
  // Implementación de transcripción médica especializada
  // ... 
}

class MedicalRelevanceAnalyzer {
  private medicalKeywords = {
    symptoms: ['dolor', 'fiebre', 'tos', 'mareo', 'nausea', 'vómito', 'dificultad_respirar', 'cansancio', 'dolor_cabeza', 'articular'],
    medications: ['medicamento', 'píldora', 'tableta', 'inyección', 'jarabe', 'pastilla', 'cápsula', 'gotas'],
    allergies: ['alérgico', 'alergia', 'reacción', 'picazón', 'erupción', 'inflamación', 'urticaria'],
    conditions: ['diabetes', 'hipertensión', 'cardíaca', 'renal', 'respiratoria', 'artritis', 'migraña'],
    vital_signs: ['presión', 'pulso', 'temperatura', 'peso', 'altura', 'frecuencia', 'saturación'],
    assessment: ['diagnóstico', 'evaluación', 'análisis', 'resultados', 'hallazgos', 'conclusión']
  };

  analyzeMedicalText(text: string): MedicalTranscriptionData[] {
    const extracts: MedicalTranscriptionData[] = [];
    const lowerText = text.toLowerCase();

    // Detectar síntomas
    this.medicalKeywords.symptoms.forEach(symptom => {
      if (lowerText.includes(symptom)) {
        extracts.push({
          field_name: 'current_symptoms',
          value: text,
          confidence: 0.9,
          source_text: text,
          timestamp: new Date(),
          relevance_score: 0.95,
          form_section: 'symptoms'
        });
      }
    });

    // Detectar medicamentos
    this.medicalKeywords.medications.forEach(med => {
      if (lowerText.includes(med)) {
        extracts.push({
          field_name: 'current_medications',
          value: text,
          confidence: 0.85,
          source_text: text,
          timestamp: new Date(),
          relevance_score: 0.9,
          form_section: 'medications'
        });
      }
    });

    // Detectar alergias
    this.medicalKeywords.allergies.forEach(allergy => {
      if (lowerText.includes(allergy)) {
        extracts.push({
          field_name: 'allergies',
          value: text,
          confidence: 0.9,
          source_text: text,
          timestamp: new Date(),
          relevance_score: 0.95,
          form_section: 'allergies'
        });
      }
    });

    return extracts;
  }
}

class FormAutoFiller {
  prepareFormUpdates(extractedData: MedicalTranscriptionData[]): { field: string; value: string }[] {
    const updates: { field: string; value: string }[] = [];
    
    extractedData.forEach(data => {
      if (data.relevance_score > 0.7) {
        updates.push({
          field: data.field_name,
          value: data.value
        });
      }
    });

    return updates;
  }
}

class MedicalBackendSync {
  private listeners: { [event: string]: Function[] } = {};

  async createMedicalHistory(data: any): Promise<any> {
    // Integrar con tu API médica
    const response = await fetch('/api/medical-history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    return await response.json();
  }

  async scheduleAppointment(data: any): Promise<any> {
    // Integrar con tu API de citas
    const response = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    return await response.json();
  }

  async getMedicalMetrics(args: any): Promise<any> {
    // Integrar con tu dashboard médico
    const params = new URLSearchParams(args);
    const response = await fetch(`/api/medical-metrics?${params}`);
    
    return await response.json();
  }

  async syncExtractedData(data: MedicalTranscriptionData[]): Promise<void> {
    try {
      await fetch('/api/medical-data/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data })
      });
      
      this.emit('syncSuccess', data);
    } catch (error) {
      this.emit('syncError', error);
    }
  }

  async saveConsultation(consultation: ConsultationState): Promise<void> {
    await fetch('/api/consultations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(consultation)
    });
  }

  on(event: string, callback: Function) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  private emit(event: string, data: any) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
  }
}