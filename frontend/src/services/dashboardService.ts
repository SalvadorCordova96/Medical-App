/**
 * Dashboard Service - Conexión con el Dashboard Revolucionario
 * Servicio para interactuar con el backend orgánico del dashboard
 * Incluye endpoints específicos del sistema cardiovascular orgánico
 */

// ============================================================================
// TIPOS EXISTENTES (Compatibilidad con componentes actuales)
// ============================================================================

export interface OrganicMetric {
  name: string;
  current_value: number;
  target_value: number;
  unit: string;
  trend: 'rising' | 'falling' | 'stable';
  urgency: 'critical' | 'warning' | 'normal';
}

export interface SystemOrgan {
  name: string;
  health: 'excellent' | 'good' | 'concerning' | 'critical';
  capacity: number;
  activity_level: number;
  pulse_rate: number;
  metrics: OrganicMetric[];
  connections: string[];
}

// ============================================================================
// NUEVOS TIPOS ESPECÍFICOS PARA ENDPOINTS ORGÁNICOS
// ============================================================================

// 1. Sistema Cardiovascular (RespiratorySystem)
export interface OrganicMetrics {
  heartRate: number;                    // BPM del "corazón" del dashboard
  breathingRate: number;                // Respiraciones por minuto
  bloodFlowRate: number;                // Flujo de datos (%)
  oxygenSaturation: number;             // Saturación de oxígeno del sistema (%)
  circulationHealth: number;            // Salud general del sistema (%)
  arterialPressure: {
    systolic: number;
    diastolic: number;
  };
  lungCapacity: {
    current: number;
    max: number;
    patientFlow: number;                // Pacientes fluyendo por los "pulmones"
  };
  energyDistribution: {
    brain: number;                      // Procesamiento analítico del "cerebro"
    heart: number;                      // Ritmo cardíaco del dashboard
    lungs: number;                      // Capacidad respiratoria
    circulation: number;                // Flujo sanguíneo de datos
  };
  organicPulsation: {
    frequency: 'normal' | 'elevated' | 'critical';
    amplitude: number;                  // Intensidad del pulso
    sync: boolean;                      // Si todos los órganos están sincronizados
  };
}

// 2. Cerebro Analítico
export interface AnalyticalBrain {
  activeProcesses: number;              // Procesos activos del sistema
  processingPrecision: number;          // Precisión del procesamiento (%)
  aiLoad: {
    current: number;
    peak: number;
    average: number;
  };
  cognitiveFunctions: {
    patternRecognition: number;         // Reconocimiento de patrones
    prediction: number;                 // Capacidad predictiva
    decisionMaking: number;             // Toma de decisiones
    learningRate: number;               // Tasa de aprendizaje
  };
  neuralNetworkActivity: {
    synapses: number;                   // Conexiones activas
    neurotransmitters: {
      dopamine: number;                 // Motivación del sistema
      serotonin: number;                // Satisfacción del usuario
      adrenaline: number;               // Urgencia del sistema
    };
  };
  thinkingState: 'idle' | 'active' | 'intensive' | 'overloaded';
  reasoningDepth: number;               // Nivel de profundidad analítica (1-10)
}

// 3. Nodos de Pacientes
export interface PatientNode {
  id: string;
  name: string;
  urgencyLevel: 'critical' | 'high' | 'medium' | 'low' | 'stable';
  pulsationRate: number;               // Pulsaciones por minuto según urgencia
  colorCode: string;                   // Color según nivel de urgencia
  healthStatus: {
    vitalSigns: number;                // Signos vitales (%)
    medication: number;                // Adherencia a medicamentos (%)
    appointments: number;              // Cumplimiento de citas (%)
  };
  position: {                          // Posición en el ecosistema
    x: number;
    y: number;
  };
  pulsation: {
    amplitude: number;                 // Intensidad del pulso
    frequency: number;                 // Frecuencia del pulso
    phase: number;                     // Fase en el ciclo (0-1)
  };
  connections: string[];               // Conexiones con otros pacientes/sistemas
}

export interface PatientNodesData {
  totalPatients: number;
  activeNodes: number;
  criticalNodes: number;
  warningNodes: number;
  stableNodes: number;
  patients: PatientNode[];
  clustering: {
    criticalCluster: number;           // Pacientes críticos agrupados
    stableCluster: number;             // Pacientes estables agrupados
    isolatedNodes: number;             // Pacientes aislados
  };
}

// 4. Sistema Nervioso (Alertas)
export interface AlertNode {
  id: string;
  type: 'medical' | 'system' | 'appointment' | 'medication';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  timestamp: string;
  source: string;
  synapticPath: string[];              // Ruta sináptica de la alerta
  urgencyPulsation: number;            // Frecuencia de pulso según urgencia
  colorCode: string;
  requiresAction: boolean;
  assignedTo: string;
}

export interface NervousSystemData {
  activeAlerts: number;
  alertDistribution: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
  nervousActivity: {
    synapticResponse: number;          // Velocidad de respuesta sináptica (%)
    neuralPlasticity: number;          // Capacidad de adaptación neuronal
    signalTransmission: number;        // Transmisión de señales (%)
  };
  alerts: AlertNode[];
  neuralNetworkHealth: {
    overall: number;                   // Salud general de la red neuronal
    responseTime: number;              // Tiempo de respuesta (segundos)
    connectivity: number;              // Conectividad de la red (%)
    faultTolerance: number;            // Tolerancia a fallos (%)
  };
}

// 5. Flujo de Energía
export interface EnergyParticle {
  type: string;                        // Origen de la energía
  intensity: number;
  position: { x: number; y: number };
}

export interface EnergyFlowData {
  energyParticles: number;             // Partículas de energía activas
  flowRate: number;                    // Velocidad del flujo (%)
  energyDistribution: {
    patientCare: number;               // Energía dedicada a cuidado de pacientes
    diagnostics: number;               // Energía en diagnósticos
    medication: number;                // Energía en medicación
    communication: number;             // Energía en comunicación
    systemMaintenance: number;         // Energía en mantenimiento del sistema
  };
  particleBehavior: {
    speed: number;                     // Velocidad de las partículas
    direction: 'clockwise' | 'counterclockwise' | 'random';
    density: 'low' | 'medium' | 'high';
    cohesion: number;                  // Nivel de cohesión de las partículas (%)
  };
  energySources: EnergyParticle[];
  systemCharge: {
    current: number;                   // Carga actual del sistema (%)
    capacity: number;                  // Capacidad máxima
    efficiency: number;                // Eficiencia del sistema (%)
    temperature: number;               // "Temperatura" del sistema (°C)
  };
}

// 6. Predicciones
export interface PredictiveInsights {
  predictions: {
    systemSaturation: {
      currentLoad: number;
      predictedPeak: number;
      timeToPeak: string;
      confidence: number;
    };
    patientFlow: {
      expectedAdmissions: number;      // Admisiones esperadas próximas 24h
      expectedDischarges: number;      // Altas esperadas próximas 24h
      netChange: number;               // Cambio neto de pacientes
      peakHours: string[];
    };
    resourceNeeds: {
      beds: {
        available: number;
        required: number;
        shortage: number;
      };
      staff: {
        doctors: { available: number; needed: number; shortage: number };
        nurses: { available: number; needed: number; shortage: number };
      };
    };
  };
  anomalies: Array<{
    type: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    detectedAt: string;
    trend: 'increasing' | 'decreasing' | 'stable';
  }>;
  healthIndicators: {
    overall: number;                   // Salud general del sistema (%)
    performance: number;               // Rendimiento (%)
    reliability: number;               // Confiabilidad (%)
    userSatisfaction: number;          // Satisfacción del usuario (%)
  };
}

// 7. Narrativa
export interface TimelineEvent {
  time: string;
  event: string;
  description: string;
  mood: 'energetic' | 'calm' | 'urgent' | 'focused' | 'peaceful';
  intensity: number;
}

export interface CharacterProfile {
  name: string;
  role: string;
  energy: number;
  mood: string;
  currentTask?: string;
}

export interface NarrativeData {
  currentStory: {
    title: string;
    summary: string;
    chapter: number;
    totalChapters: number;
    theme: 'recovery' | 'crisis' | 'routine' | 'emergency' | 'celebration';
  };
  eventsTimeline: TimelineEvent[];
  characterProfiles: {
    protagonist: CharacterProfile;
    supportingCast: CharacterProfile[];
  };
  tomorrowPreview: {
    forecast: string;
    challenges: string[];
    opportunities: string[];
  };
}

// 8. WebSocket Live Updates
export interface LiveUpdate {
  type: 'heartbeat' | 'new_alert' | 'patient_update' | 'system_change';
  data: any;
  timestamp: string;
}

export interface RealTimeData {
  today_metrics: {
    total_appointments: number;
    completed: number;
    scheduled: number;
    cancelled: number;
    avg_duration_minutes: number;
  } | null;
  urgent_patients: Array<{
    id: number;
    name: string;
    urgency_level: string;
    days_since_last: number;
  }>;
  professional_activity: Array<{
    name: string;
    specialty: string;
    appointments_today: number;
    avg_consultation_time: number;
  }>;
}

export interface OrganicInsights {
  system_emotion: 'calm' | 'focused' | 'stressed' | 'peaceful';
  predicted_events: Array<{
    type: string;
    message: string;
    urgency: string;
  }>;
  optimization_suggestions: Array<{
    type: string;
    message: string;
    impact: string;
  }>;
  narrative_flow: string;
  system_temperature: 'optimal' | 'warm' | 'hot' | 'cold';
}

export interface DashboardNarrative {
  title: string;
  subtitle: string;
  main_message: string;
  system_status: 'organic' | 'reactive';
}

export interface PredictiveAnalytics {
  system_health_score: number;
  predicted_saturation: number;
  urgency_index: number;
  efficiency_trend: 'improving' | 'stable' | 'declining';
}

export interface DashboardOrganicData {
  organic_system: Record<string, SystemOrgan>;
  real_time_data: RealTimeData;
  organic_insights: OrganicInsights;
  dashboard_narrative: DashboardNarrative;
  predictive_analytics: PredictiveAnalytics;
}

export interface DashboardResponse {
  dashboard_data: DashboardOrganicData | { error: string; system_status: string };
  dashboard_query_type: string;
  system_organic_active: boolean;
  last_dashboard_update?: string;
}

export interface DashboardQuery {
  type: 'full_organic' | 'urgent_patients' | 'system_health' | 'predictive' | 'narrative';
  context?: any;
  time_range?: 'current' | 'hour' | 'day' | 'week';
}

class DashboardService {
  private baseUrl: string;
  private eventSource: EventSource | null = null;
  private listeners: Map<string, Function[]> = new Map();

  constructor(baseUrl: string = '/api') {
    this.baseUrl = baseUrl;
  }

  /**
   * Envía una consulta al dashboard orgánico (método existente para compatibilidad)
   */
  async sendDashboardQuery(query: DashboardQuery): Promise<DashboardResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/dashboard/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(query)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error sending dashboard query:', error);
      // Retornar datos de fallback para desarrollo
      return this.getFallbackDashboardData();
    }
  }

  // ============================================================================
  // NUEVOS MÉTODOS ESPECÍFICOS PARA ENDPOINTS ORGÁNICOS
  // ============================================================================

  /**
   * Obtiene métricas del sistema cardiovascular (corazón, pulmones, circulación)
   */
  async getOrganicMetrics(): Promise<OrganicMetrics> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/dashboard/organic-metrics`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching organic metrics:', error);
      return this.getFallbackOrganicMetrics();
    }
  }

  /**
   * Obtiene estado ligero para el header orgánico
   */
  async getOrganicStatus(): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/dashboard/organic-status`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching organic status:', error);
      return {
        heart: { bpm: 70, status: "normal" },
        lungs: { rate: 16, status: "normal" },
        brain: { state: "idle", brightness: 0.2 },
        nervous: { status: "homeostasis" }
      };
    }
  }

  /**
   * Obtiene datos del cerebro analítico y procesamiento de IA
   */
  async getAnalyticalBrain(): Promise<AnalyticalBrain> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/dashboard/analytical-brain`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching analytical brain data:', error);
      return this.getFallbackAnalyticalBrain();
    }
  }

  /**
   * Obtiene estado individual de cada paciente como nodo pulsante
   */
  async getPatientNodes(): Promise<PatientNodesData> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/dashboard/patient-nodes`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching patient nodes:', error);
      return this.getFallbackPatientNodes();
    }
  }

  /**
   * Obtiene datos del sistema nervioso y alertas en tiempo real
   */
  async getNervousSystem(): Promise<NervousSystemData> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/dashboard/nervous-system`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching nervous system data:', error);
      return this.getFallbackNervousSystem();
    }
  }

  /**
   * Obtiene datos del flujo de energía/partículas en el sistema orgánico
   */
  async getEnergyFlow(): Promise<EnergyFlowData> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/dashboard/energy-flow`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching energy flow data:', error);
      return this.getFallbackEnergyFlow();
    }
  }

  /**
   * Obtiene predicciones y análisis predictivo del sistema
   */
  async getPredictiveInsights(): Promise<PredictiveInsights> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/dashboard/predictive-insights`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching predictive insights:', error);
      return this.getFallbackPredictiveInsights();
    }
  }

  /**
   * Obtiene la narrativa del día médico - historia orgánica del sistema
   */
  async getNarrative(): Promise<NarrativeData> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/dashboard/narrative`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching narrative data:', error);
      return this.getFallbackNarrative();
    }
  }

  /**
   * Obtiene todos los datos del dashboard de una vez
   */
  async getAllOrganicData(): Promise<{
    organicMetrics: OrganicMetrics;
    analyticalBrain: AnalyticalBrain;
    patientNodes: PatientNodesData;
    nervousSystem: NervousSystemData;
    energyFlow: EnergyFlowData;
    predictiveInsights: PredictiveInsights;
    narrative: NarrativeData;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/dashboard/all`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching all organic data:', error);
      // Retornar datos de fallback para todos los endpoints
      return {
        organicMetrics: this.getFallbackOrganicMetrics(),
        analyticalBrain: this.getFallbackAnalyticalBrain(),
        patientNodes: this.getFallbackPatientNodes(),
        nervousSystem: this.getFallbackNervousSystem(),
        energyFlow: this.getFallbackEnergyFlow(),
        predictiveInsights: this.getFallbackPredictiveInsights(),
        narrative: this.getFallbackNarrative()
      };
    }
  }

  /**
   * Establece conexión WebSocket para actualizaciones en tiempo real
   */
  startWebSocketConnection(onUpdate: (update: LiveUpdate) => void): WebSocket | null {
    try {
      const wsUrl = this.baseUrl.replace(/^http/, 'ws') + '/ws/dashboard/live';
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('🔗 WebSocket conectado a actualizaciones en vivo del dashboard');
      };

      ws.onmessage = (event) => {
        try {
          const update: LiveUpdate = JSON.parse(event.data);
          onUpdate(update);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      ws.onclose = () => {
        console.log('🔌 Conexión WebSocket cerrada');
        // Intentar reconectar después de 5 segundos
        setTimeout(() => {
          this.startWebSocketConnection(onUpdate);
        }, 5000);
      };

      return ws;
    } catch (error) {
      console.error('Error starting WebSocket connection:', error);
      return null;
    }
  }

  /**
   * Conecta al WebSocket usando el nuevo servicio integrado
   */
  connectToWebSocket(onUpdate: (update: any) => void): WebSocket | null {
    try {
      const wsUrl = this.baseUrl.replace(/^http/, 'ws') + '/ws/dashboard/live';
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('🫀 WebSocket conectado al sistema cardiovascular orgánico');
      };

      ws.onmessage = (event) => {
        try {
          const update = JSON.parse(event.data);
          // Convertir el formato del WebSocket al formato esperado por los componentes
          const mappedUpdate = this.mapWebSocketUpdate(update);
          onUpdate(mappedUpdate);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      ws.onclose = () => {
        console.log('🔌 Conexión WebSocket cerrada, intentando reconectar...');
        setTimeout(() => {
          this.connectToWebSocket(onUpdate);
        }, 3000);
      };

      return ws;
    } catch (error) {
      console.error('Error conectando WebSocket:', error);
      return null;
    }
  }

  /**
   * Convierte datos del WebSocket al formato esperado por el dashboard
   */
  private mapWebSocketUpdate(update: any): any {
    // El WebSocket envía datos en formato específico, los convertimos al formato del dashboard
    if (update.type === 'live_update') {
      return {
        // Mapear heartbeat a organicMetrics
        organicMetrics: {
          heartRate: update.data.heartbeat.rate,
          breathingRate: 16 + (new Date().getMinutes() % 3),
          bloodFlowRate: 89.2,
          oxygenSaturation: 97,
          circulationHealth: update.data.system_status.overall_health,
          arterialPressure: {
            systolic: 120,
            diastolic: 80
          },
          lungCapacity: {
            current: 85,
            max: 100,
            patientFlow: update.data.patient_flow.critical_patients
          },
          energyDistribution: {
            brain: 94.2,
            heart: update.data.heartbeat.rate,
            lungs: 76,
            circulation: update.data.system_status.processing_load
          },
          organicPulsation: {
            frequency: update.data.heartbeat.rhythm === 'regular' ? 'normal' : 'elevated',
            amplitude: update.data.heartbeat.intensity,
            sync: true
          },
          timestamp: update.timestamp
        },

        // Mapear system_status a nervousSystem
        nervousSystem: {
          activeAlerts: update.data.system_status.active_alerts,
          alertDistribution: {
            critical: Math.floor(update.data.system_status.active_alerts / 2),
            high: update.data.system_status.active_alerts % 2,
            medium: 0,
            low: 0,
            info: 0
          },
          nervousActivity: {
            synapticResponse: 89,
            neuralPlasticity: 76,
            signalTransmission: 91
          },
          alerts: [],
          neuralNetworkHealth: {
            overall: update.data.system_status.overall_health,
            responseTime: 0.23,
            connectivity: 94,
            faultTolerance: 78
          },
          timestamp: update.timestamp
        },

        // Otros datos con valores por defecto
        analyticalBrain: this.getFallbackAnalyticalBrain(),
        patientNodes: this.getFallbackPatientNodes(),
        energyFlow: this.getFallbackEnergyFlow(),
        predictiveInsights: this.getFallbackPredictiveInsights(),
        narrative: this.getFallbackNarrative(),

        update_type: 'websocket',
        timestamp: update.timestamp
      };
    }

    return update;
  }

  /**
   * Obtiene datos consolidados de todos los endpoints orgánicos
   */
  async getAllOrganicData(): Promise<{
    organicMetrics: OrganicMetrics;
    analyticalBrain: AnalyticalBrain;
    patientNodes: PatientNodesData;
    nervousSystem: NervousSystemData;
    energyFlow: EnergyFlowData;
    predictiveInsights: PredictiveInsights;
    narrative: NarrativeData;
  }> {
    try {
      const [
        organicMetrics,
        analyticalBrain,
        patientNodes,
        nervousSystem,
        energyFlow,
        predictiveInsights,
        narrative
      ] = await Promise.all([
        this.getOrganicMetrics(),
        this.getAnalyticalBrain(),
        this.getPatientNodes(),
        this.getNervousSystem(),
        this.getEnergyFlow(),
        this.getPredictiveInsights(),
        this.getNarrative()
      ]);

      return {
        organicMetrics,
        analyticalBrain,
        patientNodes,
        nervousSystem,
        energyFlow,
        predictiveInsights,
        narrative
      };
    } catch (error) {
      console.error('Error fetching all organic data:', error);
      // Retornar datos de fallback para todos los endpoints
      return {
        organicMetrics: this.getFallbackOrganicMetrics(),
        analyticalBrain: this.getFallbackAnalyticalBrain(),
        patientNodes: this.getFallbackPatientNodes(),
        nervousSystem: this.getFallbackNervousSystem(),
        energyFlow: this.getFallbackEnergyFlow(),
        predictiveInsights: this.getFallbackPredictiveInsights(),
        narrative: this.getFallbackNarrative()
      };
    }
  }

  /**
   * Obtiene datos completos del dashboard orgánico
   */
  async getOrganicDashboard(): Promise<DashboardOrganicData> {
    const query: DashboardQuery = {
      type: 'full_organic',
      time_range: 'current'
    };

    const response = await this.sendDashboardQuery(query);

    if ('dashboard_data' in response && !('error' in response.dashboard_data)) {
      return response.dashboard_data as DashboardOrganicData;
    }

    return this.getFallbackDashboardData().dashboard_data as DashboardOrganicData;
  }

  /**
   * Obtiene solo pacientes urgentes
   */
  async getUrgentPatients(): Promise<Array<{
    id: number;
    name: string;
    urgency_level: string;
    days_since_last: number;
  }>> {
    const query: DashboardQuery = {
      type: 'urgent_patients',
      time_range: 'current'
    };

    const response = await this.sendDashboardQuery(query);
    const data = response.dashboard_data as DashboardOrganicData;

    return data?.real_time_data?.urgent_patients || [];
  }

  /**
   * Obtiene la salud del sistema
   */
  async getSystemHealth(): Promise<{
    overall_health: string;
    organs: Record<string, SystemOrgan>;
    health_score: number;
  }> {
    const query: DashboardQuery = {
      type: 'system_health',
      time_range: 'current'
    };

    const response = await this.sendDashboardQuery(query);
    const data = response.dashboard_data as DashboardOrganicData;

    return {
      overall_health: data.organic_insights.system_emotion,
      organs: data.organic_system,
      health_score: data.predictive_analytics.system_health_score
    };
  }

  /**
   * Obtiene análisis predictivo
   */
  async getPredictiveAnalytics(): Promise<PredictiveAnalytics> {
    const query: DashboardQuery = {
      type: 'predictive',
      time_range: 'hour'
    };

    const response = await this.sendDashboardQuery(query);
    const data = response.dashboard_data as DashboardOrganicData;

    return data.predictive_analytics;
  }

  /**
   * Obtiene la narrativa del sistema
   */
  async getSystemNarrative(): Promise<DashboardNarrative> {
    const query: DashboardQuery = {
      type: 'narrative',
      time_range: 'current'
    };

    const response = await this.sendDashboardQuery(query);
    const data = response.dashboard_data as DashboardOrganicData;

    return data.dashboard_narrative;
  }

  /**
   * Establece conexión de streaming en tiempo real
   */
  startRealTimeUpdates(callback: (data: DashboardOrganicData) => void): void {
    try {
      // Usar EventSource para actualizaciones periódicas del endpoint /all
      this.eventSource = new EventSource(`${this.baseUrl}/api/dashboard/stream`);

      this.eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          callback(data);
        } catch (error) {
          console.error('Error parsing real-time update:', error);
        }
      };

      this.eventSource.onerror = (error) => {
        console.error('Error in real-time connection:', error);
        // Intentar reconectar después de 5 segundos
        setTimeout(() => {
          this.stopRealTimeUpdates();
          this.startRealTimeUpdates(callback);
        }, 5000);
      };
    } catch (error) {
      console.error('Error starting real-time updates:', error);
      // Fallback: simular actualizaciones cada 30 segundos
      this.simulateRealTimeUpdates(callback);
    }
  }

  /**
   * Detiene las actualizaciones en tiempo real
   */
  stopRealTimeUpdates(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  /**
   * Simula actualizaciones en tiempo real para desarrollo
   */
  private simulateRealTimeUpdates(callback: (data: DashboardOrganicData) => void): void {
    const simulateUpdate = async () => {
      try {
        const data = await this.getOrganicDashboard();
        callback(data);
      } catch (error) {
        console.error('Error in simulated update:', error);
      }

      // Actualizar cada 30 segundos
      setTimeout(simulateUpdate, 30000);
    };

    // Iniciar simulación
    simulateUpdate();
  }

  /**
   * Registra un listener para eventos específicos
   */
  on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  /**
   * Desregistra un listener
   */
  off(event: string, callback: Function): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Emite un evento a todos los listeners registrados
   */
  private emit(event: string, data: any): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.forEach(callback => callback(data));
    }
  }

  /**
   * Obtiene datos de fallback para desarrollo/testing (método existente)
   */
  private getFallbackDashboardData(): DashboardResponse {
    return {
      dashboard_data: {
        organic_system: {
          corazon_central: {
            name: "Centro de Mando",
            health: "excellent",
            capacity: 85.0,
            activity_level: 0.78,
            pulse_rate: 85.0,
            metrics: [
              {
                name: "Ritmo del Sistema",
                current_value: 85,
                target_value: 90,
                unit: "BPM",
                trend: "stable",
                urgency: "normal"
              },
              {
                name: "Eficiencia Global",
                current_value: 92.5,
                target_value: 95,
                unit: "%",
                trend: "rising",
                urgency: "normal"
              }
            ],
            connections: ["cerebro", "pulmones", "sistema_nervioso"]
          },
          cerebro: {
            name: "Cerebro Analítico",
            health: "good",
            capacity: 78.0,
            activity_level: 0.65,
            pulse_rate: 78.0,
            metrics: [
              {
                name: "Procesos Activos",
                current_value: 15,
                target_value: 20,
                unit: "procesos",
                trend: "stable",
                urgency: "normal"
              }
            ],
            connections: ["corazon_central", "sistema_nervioso"]
          }
        },
        real_time_data: {
          today_metrics: {
            total_appointments: 89,
            completed: 45,
            scheduled: 32,
            cancelled: 12,
            avg_duration_minutes: 35.5
          },
          urgent_patients: [
            {
              id: 1,
              name: "María González",
              urgency_level: "critical",
              days_since_last: 15
            },
            {
              id: 2,
              name: "Carlos Ruiz",
              urgency_level: "high",
              days_since_last: 8
            }
          ],
          professional_activity: [
            {
              name: "Dr. García",
              specialty: "Cardiología",
              appointments_today: 18,
              avg_consultation_time: 32
            }
          ]
        },
        organic_insights: {
          system_emotion: "calm",
          predicted_events: [],
          optimization_suggestions: [],
          narrative_flow: "El sistema late con confianza, cada órgano sincronizado en armonía perfecta.",
          system_temperature: "optimal"
        },
        dashboard_narrative: {
          title: "Dashboard Cardiovascular Médico",
          subtitle: "Sistema calm - 15:30",
          main_message: "El sistema late con confianza, cada órgano sincronizado en armonía perfecta. La eficiencia fluye como sangre vital por las venas digitales de nuestro ecosistema médico.",
          system_status: "organic"
        },
        predictive_analytics: {
          system_health_score: 85.5,
          predicted_saturation: 85.0,
          urgency_index: 2,
          efficiency_trend: "improving"
        }
      },
      dashboard_query_type: "organic_analysis",
      system_organic_active: true,
      last_dashboard_update: new Date().toISOString()
    };
  }

  // ============================================================================
  // MÉTODOS DE FALLBACK ESPECÍFICOS PARA ENDPOINTS ORGÁNICOS
  // ============================================================================

  private getFallbackOrganicMetrics(): OrganicMetrics {
    return {
      heartRate: 85,
      breathingRate: 16,
      bloodFlowRate: 94.2,
      oxygenSaturation: 97,
      circulationHealth: 89,
      arterialPressure: {
        systolic: 120,
        diastolic: 80
      },
      lungCapacity: {
        current: 85,
        max: 100,
        patientFlow: 23
      },
      energyDistribution: {
        brain: 94.2,
        heart: 89,
        lungs: 76,
        circulation: 91
      },
      organicPulsation: {
        frequency: "normal",
        amplitude: 0.85,
        sync: true
      }
    };
  }

  private getFallbackAnalyticalBrain(): AnalyticalBrain {
    return {
      activeProcesses: 15,
      processingPrecision: 94.2,
      aiLoad: {
        current: 67,
        peak: 89,
        average: 72
      },
      cognitiveFunctions: {
        patternRecognition: 89,
        prediction: 76,
        decisionMaking: 84,
        learningRate: 91
      },
      neuralNetworkActivity: {
        synapses: 2847,
        neurotransmitters: {
          dopamine: 78,
          serotonin: 82,
          adrenaline: 65
        }
      },
      thinkingState: "active",
      reasoningDepth: 7
    };
  }

  private getFallbackPatientNodes(): PatientNodesData {
    return {
      totalPatients: 156,
      activeNodes: 143,
      criticalNodes: 8,
      warningNodes: 12,
      stableNodes: 123,
      patients: [
        {
          id: "PAT-001",
          name: "María González",
          urgencyLevel: "critical",
          pulsationRate: 120,
          colorCode: "#FF4444",
          healthStatus: {
            vitalSigns: 65,
            medication: 78,
            appointments: 90
          },
          position: { x: 345, y: 189 },
          pulsation: {
            amplitude: 1.2,
            frequency: 120,
            phase: 0.3
          },
          connections: ["DR-001", "CLINIC-A", "LAB-003"]
        }
      ],
      clustering: {
        criticalCluster: 8,
        stableCluster: 98,
        isolatedNodes: 3
      }
    };
  }

  private getFallbackNervousSystem(): NervousSystemData {
    return {
      activeAlerts: 23,
      alertDistribution: {
        critical: 4,
        high: 8,
        medium: 11,
        low: 0,
        info: 0
      },
      nervousActivity: {
        synapticResponse: 89,
        neuralPlasticity: 76,
        signalTransmission: 91
      },
      alerts: [
        {
          id: "ALT-001",
          type: "medical",
          severity: "critical",
          title: "Paciente requiere atención inmediata",
          description: "PAT-001 presenta signos vitales críticos",
          timestamp: new Date().toISOString(),
          source: "PAT-001",
          synapticPath: ["patient-monitor", "triage-system", "alert-dispatcher", "doctor-notification"],
          urgencyPulsation: 150,
          colorCode: "#FF0000",
          requiresAction: true,
          assignedTo: "DR-001"
        }
      ],
      neuralNetworkHealth: {
        overall: 87,
        responseTime: 0.23,
        connectivity: 94,
        faultTolerance: 78
      }
    };
  }

  private getFallbackEnergyFlow(): EnergyFlowData {
    return {
      energyParticles: 342,
      flowRate: 89,
      energyDistribution: {
        patientCare: 34,
        diagnostics: 28,
        medication: 19,
        communication: 12,
        systemMaintenance: 7
      },
      particleBehavior: {
        speed: 1.2,
        direction: "clockwise",
        density: "high",
        cohesion: 87
      },
      energySources: [
        {
          type: "patient_admission",
          intensity: 0.8,
          position: { x: 200, y: 100 }
        }
      ],
      systemCharge: {
        current: 67,
        capacity: 100,
        efficiency: 89,
        temperature: 37.2
      }
    };
  }

  private getFallbackPredictiveInsights(): PredictiveInsights {
    return {
      predictions: {
        systemSaturation: {
          currentLoad: 67,
          predictedPeak: 89,
          timeToPeak: "2h 34m",
          confidence: 0.87
        },
        patientFlow: {
          expectedAdmissions: 12,
          expectedDischarges: 8,
          netChange: 4,
          peakHours: ["09:00", "14:00", "19:00"]
        },
        resourceNeeds: {
          beds: {
            available: 23,
            required: 28,
            shortage: 5
          },
          staff: {
            doctors: { available: 12, needed: 14, shortage: 2 },
            nurses: { available: 34, needed: 35, shortage: 1 }
          }
        }
      },
      anomalies: [
        {
          type: "unusual_patient_pattern",
          severity: "medium",
          description: "Incremento 40% en admisiones del área sur",
          detectedAt: new Date().toISOString(),
          trend: "increasing"
        }
      ],
      healthIndicators: {
        overall: 89,
        performance: 91,
        reliability: 87,
        userSatisfaction: 94
      }
    };
  }

  private getFallbackNarrative(): NarrativeData {
    return {
      currentStory: {
        title: "Un día de sanación cardiovascular",
        summary: "El sistema ha procesado 156 pacientes con una eficiencia del 94.2%. El corazón del dashboard late con fuerza a 85 BPM, alimentando energía a 23 procesos activos.",
        chapter: 3,
        totalChapters: 7,
        theme: "recovery"
      },
      eventsTimeline: [
        {
          time: "06:00",
          event: "Inicio del día médico",
          description: "El sistema despierta y comienza a bombear datos",
          mood: "energetic",
          intensity: 0.7
        }
      ],
      characterProfiles: {
        protagonist: {
          name: "Dr. Elena Martínez",
          role: "Cardióloga principal",
          energy: 89,
          mood: "focused",
          currentTask: "Revisión de casos críticos"
        },
        supportingCast: [
          {
            name: "Sistema de IA",
            role: "Asistente analítico",
            energy: 94,
            mood: "intelligent"
          }
        ]
      },
      tomorrowPreview: {
        forecast: "Día esperado de alta actividad con 18 admisiones programadas",
        challenges: ["Mantenimiento programado del sistema", "Capacitación de nuevo personal"],
        opportunities: ["Implementación de nuevo protocolo", "Optimización de flujos"]
      }
    };
  }

  /**
   * Convierte datos del dashboard a formato compatible con componentes
   */
  formatForComponents(data: DashboardOrganicData): any {
    return {
      systemOverview: {
        health: data.organic_insights.system_emotion,
        temperature: data.organic_insights.system_temperature,
        narrative: data.organic_insights.narrative_flow,
        healthScore: data.predictive_analytics.system_health_score
      },

      organs: Object.entries(data.organic_system).map(([key, organ]) => ({
        id: key,
        ...organ,
        color: this.getHealthColor(organ.health),
        pulseAnimation: this.getPulseAnimation(organ.pulse_rate)
      })),

      realTimeMetrics: {
        totalPatients: data.real_time_data.today_metrics?.total_appointments || 0,
        completionRate: data.real_time_data.today_metrics ?
          (data.real_time_data.today_metrics.completed / data.real_time_data.today_metrics.total_appointments * 100).toFixed(1) : 0,
        urgentCases: data.real_time_data.urgent_patients.length,
        avgConsultationTime: data.real_time_data.today_metrics?.avg_duration_minutes?.toFixed(1) || 0
      },

      patientFlow: {
        saturation: data.predictive_analytics.predicted_saturation,
        trend: data.predictive_analytics.efficiency_trend,
        capacity: 100 - data.predictive_analytics.predicted_saturation
      },

      alerts: {
        urgent: data.real_time_data.urgent_patients,
        suggestions: data.organic_insights.optimization_suggestions,
        predictions: data.organic_insights.predicted_events
      }
    };
  }

  private getHealthColor(health: string): string {
    switch (health) {
      case 'excellent': return '#10B981'; // green
      case 'good': return '#3B82F6'; // blue  
      case 'concerning': return '#F59E0B'; // yellow
      case 'critical': return '#EF4444'; // red
      default: return '#6B7280'; // gray
    }
  }

  private getPulseAnimation(pulseRate: number): string {
    const duration = Math.max(0.5, Math.min(2.0, 60 / pulseRate));
    return `${duration}s`;
  }
}

// Instancia singleton del servicio
export const dashboardService = new DashboardService();

// Export para uso directo
export default DashboardService;