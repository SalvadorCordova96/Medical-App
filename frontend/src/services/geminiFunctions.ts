import { FunctionDeclaration, Type } from "@google/genai";

// =============================================================================
// GESTIÓN DE HISTORIALES MÉDICOS
// =============================================================================

/**
 * Crea un nuevo registro de historial médico completo
 */
export const CREATE_MEDICAL_HISTORY: FunctionDeclaration = {
  name: 'create_medical_history',
  description: 'Crea un nuevo registro de historial médico completo para un paciente',
  parameters: {
    type: Type.OBJECT,
    properties: {
      patient_name: { 
        type: Type.STRING, 
        description: 'Nombre completo del paciente' 
      },
      patient_phone: { 
        type: Type.STRING, 
        description: 'Teléfono del paciente' 
      },
      date_of_birth: { 
        type: Type.STRING, 
        description: 'Fecha de nacimiento (YYYY-MM-DD)' 
      },
      gender: { 
        type: Type.STRING, 
        enum: ['masculino', 'femenino', 'otro'], 
        description: 'Género del paciente' 
      },
      address: { 
        type: Type.STRING, 
        description: 'Dirección completa del paciente' 
      },
      emergency_contact: { 
        type: Type.STRING, 
        description: 'Contacto de emergencia con teléfono' 
      },
      allergies: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING }, 
        description: 'Lista de alergias conocidas' 
      },
      current_medications: { 
        type: Type.ARRAY, 
        items: { 
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            dosage: { type: Type.STRING },
            frequency: { type: Type.STRING }
          }
        }, 
        description: 'Medicamentos actuales con dosis y frecuencia' 
      },
      medical_conditions: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING }, 
        description: 'Condiciones médicas conocidas' 
      },
      family_history: { 
        type: Type.STRING, 
        description: 'Historia familiar relevante' 
      },
      social_history: { 
        type: Type.STRING, 
        description: 'Historia social (hábitos, trabajo, etc.)' 
      },
      chief_complaint: { 
        type: Type.STRING, 
        description: 'Motivo principal de consulta' 
      },
      history_of_present_illness: { 
        type: Type.STRING, 
        description: 'Historia de la enfermedad actual' 
      },
      review_of_systems: { 
        type: Type.STRING, 
        description: 'Revisión de sistemas' 
      },
      physical_exam_findings: { 
        type: Type.STRING, 
        description: 'Hallazgos del examen físico' 
      },
      assessment: { 
        type: Type.STRING, 
        description: 'Evaluación/diagnóstico' 
      },
      treatment_plan: { 
        type: Type.STRING, 
        description: 'Plan de tratamiento' 
      }
    },
    required: ['patient_name', 'chief_complaint']
  }
};

/**
 * Actualiza campos específicos de un historial médico
 */
export const UPDATE_MEDICAL_HISTORY: FunctionDeclaration = {
  name: 'update_medical_history',
  description: 'Actualiza campos específicos de un historial médico existente',
  parameters: {
    type: Type.OBJECT,
    properties: {
      history_id: { 
        type: Type.STRING, 
        description: 'ID del historial médico' 
      },
      patient_id: { 
        type: Type.STRING, 
        description: 'ID del paciente' 
      },
      field_updates: { 
        type: Type.OBJECT, 
        description: 'Objeto con los campos a actualizar' 
      },
      notes_to_add: { 
        type: Type.STRING, 
        description: 'Notas adicionales a agregar' 
      },
      consultation_date: { 
        type: Type.STRING, 
        description: 'Fecha de la consulta (YYYY-MM-DD)' 
      }
    },
    required: ['history_id']
  }
};

// =============================================================================
// GESTIÓN DE AGENDAS Y CITAS
// =============================================================================

/**
 * Programa una nueva cita médica con todos los detalles
 */
export const SCHEDULE_MEDICAL_APPOINTMENT: FunctionDeclaration = {
  name: 'schedule_medical_appointment',
  description: 'Programa una nueva cita médica con médico específico',
  parameters: {
    type: Type.OBJECT,
    properties: {
      patient_name: { 
        type: Type.STRING, 
        description: 'Nombre del paciente' 
      },
      patient_phone: { 
        type: Type.STRING, 
        description: 'Teléfono del paciente' 
      },
      patient_email: { 
        type: Type.STRING, 
        description: 'Email del paciente' 
      },
      doctor_name: { 
        type: Type.STRING, 
        description: 'Nombre del médico' 
      },
      appointment_date: { 
        type: Type.STRING, 
        description: 'Fecha de la cita (YYYY-MM-DD)' 
      },
      appointment_time: { 
        type: Type.STRING, 
        description: 'Hora de la cita (HH:MM)' 
      },
      appointment_type: { 
        type: Type.STRING, 
        enum: [
          'consulta_general', 
          'seguimiento', 
          'urgencia', 
          'revisacion', 
          'especialista', 
          'procedimiento', 
          'examen'
        ], 
        description: 'Tipo de consulta' 
      },
      symptoms: { 
        type: Type.STRING, 
        description: 'Síntomas o motivo de consulta' 
      },
      estimated_duration: { 
        type: Type.STRING, 
        description: 'Duración estimada (ej: 30 minutos)' 
      },
      priority_level: { 
        type: Type.STRING, 
        enum: ['baja', 'normal', 'alta', 'urgente'], 
        description: 'Nivel de prioridad' 
      },
      notes: { 
        type: Type.STRING, 
        description: 'Notas adicionales' 
      },
      reminder_preference: { 
        type: Type.STRING, 
        enum: ['email', 'sms', 'phone', 'none'], 
        description: 'Preferencia de recordatorio' 
      }
    },
    required: ['patient_name', 'doctor_name', 'appointment_date', 'appointment_time']
  }
};

/**
 * Consulta horarios disponibles para un médico específico
 */
export const CHECK_AVAILABLE_SLOTS: FunctionDeclaration = {
  name: 'check_available_slots',
  description: 'Consulta horarios disponibles para un médico específico',
  parameters: {
    type: Type.OBJECT,
    properties: {
      doctor_name: { 
        type: Type.STRING, 
        description: 'Nombre del médico' 
      },
      start_date: { 
        type: Type.STRING, 
        description: 'Fecha de inicio (YYYY-MM-DD)' 
      },
      end_date: { 
        type: Type.STRING, 
        description: 'Fecha fin (YYYY-MM-DD)' 
      },
      preferred_time: { 
        type: Type.STRING, 
        description: 'Hora preferida (ej: morning, afternoon, evening)' 
      },
      appointment_duration: { 
        type: Type.STRING, 
        description: 'Duración de la cita (ej: 30, 45, 60 minutos)' 
      }
    },
    required: ['doctor_name', 'start_date', 'end_date']
  }
};

/**
 * Actualiza el estado de una cita médica
 */
export const UPDATE_APPOINTMENT_STATUS: FunctionDeclaration = {
  name: 'update_appointment_status',
  description: 'Actualiza el estado de una cita médica existente',
  parameters: {
    type: Type.OBJECT,
    properties: {
      appointment_id: { 
        type: Type.STRING, 
        description: 'ID de la cita' 
      },
      new_status: { 
        type: Type.STRING, 
        enum: [
          'programada', 
          'confirmada', 
          'en_curso', 
          'completada', 
          'cancelada', 
          'no_asistio', 
          'reprogramada'
        ], 
        description: 'Nuevo estado de la cita' 
      },
      notes: { 
        type: Type.STRING, 
        description: 'Notas sobre el cambio de estado' 
      },
      new_datetime: { 
        type: Type.STRING, 
        description: 'Nueva fecha/hora si se reprograma (YYYY-MM-DD HH:MM)' 
      }
    },
    required: ['appointment_id', 'new_status']
  }
};

// =============================================================================
// NAVEGACIÓN COMPLETA DE LA APLICACIÓN
// =============================================================================

/**
 * Navega a cualquier sección de CognitaAI
 */
export const NAVIGATE_TO_SECTION: FunctionDeclaration = {
  name: 'navigate_to_section',
  description: 'Navega a cualquier sección específica de CognitaAI',
  parameters: {
    type: Type.OBJECT,
    properties: {
      section: { 
        type: Type.STRING,
        enum: [
          'dashboard_medico',
          'agenda_medica', 
          'lista_pacientes',
          'historiales_medicos',
          'reportes_medicos',
          'configuracion_medica',
          'estadisticas_medicas',
          'nueva_cita',
          'nuevo_paciente',
          'medical_dashboard',
          'patient_lists',
          'medical_history',
          'cardiovascular_metrics',
          'nervous_system',
          'respiratory_system',
          'energy_flow',
          'predictive_insights',
          'narrative_engine'
        ]
      },
      sub_section: { 
        type: Type.STRING, 
        description: 'Subsección específica (ej: active_patients, completed_consultations)' 
      },
      filter_options: { 
        type: Type.OBJECT, 
        description: 'Filtros para aplicar en la vista' 
      },
      specific_patient: { 
        type: Type.STRING, 
        description: 'ID o nombre específico de paciente para seleccionar' 
      },
      action_after_navigation: { 
        type: Type.STRING, 
        enum: ['show_details', 'edit_data', 'create_new', 'run_analysis'], 
        description: 'Acción a realizar después de navegar' 
      }
    },
    required: ['section']
  }
};

// =============================================================================
// GESTIÓN DE MEDICAMENTOS Y TRATAMIENTOS
// =============================================================================

/**
 * Actualiza el régimen de medicamentos de un paciente
 */
export const UPDATE_MEDICATION_REGIME: FunctionDeclaration = {
  name: 'update_medication_regime',
  description: 'Actualiza el régimen de medicamentos de un paciente',
  parameters: {
    type: Type.OBJECT,
    properties: {
      patient_id: { 
        type: Type.STRING, 
        description: 'ID del paciente' 
      },
      patient_name: { 
        type: Type.STRING, 
        description: 'Nombre del paciente' 
      },
      medications_to_add: { 
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            dosage: { type: Type.STRING },
            frequency: { type: Type.STRING },
            route: { type: Type.STRING },
            start_date: { type: Type.STRING },
            duration: { type: Type.STRING },
            instructions: { type: Type.STRING }
          }
        }, 
        description: 'Medicamentos a agregar' 
      },
      medications_to_remove: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING }, 
        description: 'IDs o nombres de medicamentos a remover' 
      },
      dosage_changes: { 
        type: Type.OBJECT, 
        description: 'Cambios de dosis de medicamentos existentes' 
      },
      instructions: { 
        type: Type.STRING, 
        description: 'Instrucciones generales para el paciente' 
      },
      follow_up_date: { 
        type: Type.STRING, 
        description: 'Fecha de próximo control (YYYY-MM-DD)' 
      },
      side_effects_to_monitor: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING }, 
        description: 'Efectos secundarios a monitorear' 
      }
    },
    required: ['patient_id']
  }
};

/**
 * Prescribe un nuevo medicamento
 */
export const PRESCRIBE_MEDICATION: FunctionDeclaration = {
  name: 'prescribe_medication',
  description: 'Registra una nueva prescripción médica',
  parameters: {
    type: Type.OBJECT,
    properties: {
      patient_id: { 
        type: Type.STRING, 
        description: 'ID del paciente' 
      },
      medication_name: { 
        type: Type.STRING, 
        description: 'Nombre del medicamento' 
      },
      dosage: { 
        type: Type.STRING, 
        description: 'Dosis prescripta' 
      },
      frequency: { 
        type: Type.STRING, 
        description: 'Frecuencia de administración' 
      },
      route: { 
        type: Type.STRING, 
        description: 'Vía de administración' 
      },
      duration: { 
        type: Type.STRING, 
        description: 'Duración del tratamiento' 
      },
      instructions: { 
        type: Type.STRING, 
        description: 'Instrucciones específicas para el paciente' 
      },
      prescriber: { 
        type: Type.STRING, 
        description: 'Médico que prescribe' 
      },
      prescription_date: { 
        type: Type.STRING, 
        description: 'Fecha de prescripción (YYYY-MM-DD)' 
      },
      refills_allowed: { 
        type: Type.INTEGER, 
        description: 'Número de renovaciones permitidas' 
      }
    },
    required: ['patient_id', 'medication_name', 'dosage', 'frequency']
  }
};

// =============================================================================
// DASHBOARD Y MÉTRICAS MÉDICAS
// =============================================================================

/**
 * Obtiene métricas médicas específicas del dashboard
 */
export const GET_MEDICAL_METRICS: FunctionDeclaration = {
  name: 'get_medical_metrics',
  description: 'Obtiene métricas médicas específicas del dashboard Revolucionario',
  parameters: {
    type: Type.OBJECT,
    properties: {
      metric_type: { 
        type: Type.STRING,
        enum: [
          'ocupacion_hoy',
          'seguimientos_pendientes', 
          'pacientes_riesgo',
          'metricas_cardiovasculares',
          'sistema_nervioso',
          'flujo_energia',
          'respiratorio',
          'dashboard_completo',
          'metricas_diarias',
          'metricas_semanales',
          'metricas_mensuales',
          'alertas_medicas',
          'tendencias_salud'
        ]
      },
      time_period: { 
        type: Type.STRING,
        enum: ['hoy', 'semana', 'mes', 'trimestre', 'año'],
        description: 'Período de tiempo para las métricas' 
      },
      specific_filter: { 
        type: Type.STRING, 
        description: 'Filtro específico (ej: por médico, especialidad, etc.)' 
      },
      include_predictions: { 
        type: Type.BOOLEAN, 
        description: 'Incluir predicciones basadas en datos históricos' 
      },
      comparison_period: { 
        type: Type.STRING, 
        description: 'Período de comparación (ej: semana anterior)' 
      }
    },
    required: ['metric_type']
  }
};

/**
 * Genera un reporte médico específico
 */
export const GENERATE_MEDICAL_REPORT: FunctionDeclaration = {
  name: 'generate_medical_report',
  description: 'Genera un reporte médico completo basado en datos específicos',
  parameters: {
    type: Type.OBJECT,
    properties: {
      report_type: { 
        type: Type.STRING,
        enum: [
          'paciente_individual',
          'seguimiento_paciente',
          'estadisticas_medicas',
          'tendencias_salud',
          'alertas_medicas',
          'rendimiento_medico',
          'comparativo_periodo'
        ]
      },
      patient_id: { 
        type: Type.STRING, 
        description: 'ID del paciente para reportes individuales' 
      },
      date_range: { 
        type: Type.STRING, 
        description: 'Rango de fechas (YYYY-MM-DD a YYYY-MM-DD)' 
      },
      include_charts: { 
        type: Type.BOOLEAN, 
        description: 'Incluir gráficos en el reporte' 
      },
      export_format: { 
        type: Type.STRING,
        enum: ['pdf', 'excel', 'json'],
        description: 'Formato de exportación del reporte' 
      },
      sections_to_include: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING }, 
        description: 'Secciones específicas a incluir' 
      }
    },
    required: ['report_type']
  }
};

// =============================================================================
// TRANSCRIPCIÓN Y ANÁLISIS MÉDICO
// =============================================================================

/**
 * Procesa transcripción médica y extrae datos relevantes
 */
export const PROCESS_MEDICAL_TRANSCRIPTION: FunctionDeclaration = {
  name: 'process_medical_transcription',
  description: 'Procesa transcripción de consulta médica y extrae datos estructurados',
  parameters: {
    type: Type.OBJECT,
    properties: {
      consultation_id: { 
        type: Type.STRING, 
        description: 'ID de la consulta en curso' 
      },
      transcription_text: { 
        type: Type.STRING, 
        description: 'Texto transcrito de la conversación' 
      },
      speaker_type: { 
        type: Type.STRING,
        enum: ['doctor', 'patient', 'family_member', 'nurse'],
        description: 'Tipo de quien habla' 
      },
      timestamp: { 
        type: Type.STRING, 
        description: 'Timestamp de la transcripción' 
      },
      analyze_for_fields: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING }, 
        description: 'Campos específicos a buscar en la transcripción' 
      },
      auto_fill_enabled: { 
        type: Type.BOOLEAN, 
        description: 'Habilitar auto-llenado de formularios' 
      }
    },
    required: ['consultation_id', 'transcription_text']
  }
};

/**
 * Guarda conversación completa de consulta para análisis LLM
 */
export const SAVE_CONSULTATION_CONVERSATION: FunctionDeclaration = {
  name: 'save_consultation_conversation',
  description: 'Guarda conversación completa de consulta médica para análisis posterior',
  parameters: {
    type: Type.OBJECT,
    properties: {
      consultation_id: { 
        type: Type.STRING, 
        description: 'ID único de la consulta' 
      },
      patient_id: { 
        type: Type.STRING, 
        description: 'ID del paciente' 
      },
      doctor_id: { 
        type: Type.STRING, 
        description: 'ID del médico' 
      },
      full_transcript: { 
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            speaker: { type: Type.STRING },
            text: { type: Type.STRING },
            timestamp: { type: Type.STRING },
            medical_relevance_score: { type: Type.FLOAT }
          }
        },
        description: 'Transcripción completa de la consulta' 
      },
      extracted_data: { 
        type: Type.OBJECT, 
        description: 'Datos estructurados extraídos automáticamente' 
      },
      consultation_summary: { 
        type: Type.STRING, 
        description: 'Resumen de la consulta generado por IA' 
      },
      follow_up_recommendations: { 
        type: Type.STRING, 
        description: 'Recomendaciones de seguimiento basadas en IA' 
      }
    },
    required: ['consultation_id', 'patient_id', 'full_transcript']
  }
};

// =============================================================================
// CONFIGURACIÓN Y CONTROL DEL ASISTENTE
// =============================================================================

/**
 * Configura las opciones del asistente médico
 */
export const CONFIGURE_MEDICAL_ASSISTANT: FunctionDeclaration = {
  name: 'configure_medical_assistant',
  description: 'Configura las opciones y comportamiento del asistente médico',
  parameters: {
    type: Type.OBJECT,
    properties: {
      auto_transcription: { 
        type: Type.BOOLEAN, 
        description: 'Habilitar transcripción automática durante consultas' 
      },
      auto_form_fill: { 
        type: Type.BOOLEAN, 
        description: 'Habilitar auto-llenado de formularios' 
      },
      relevance_threshold: { 
        type: Type.FLOAT, 
        description: 'Umbral de relevancia para auto-llenado (0.0-1.0)' 
      },
      voice_commands_enabled: { 
        type: Type.BOOLEAN, 
        description: 'Habilitar comandos de voz' 
      },
      backend_sync_enabled: { 
        type: Type.BOOLEAN, 
        description: 'Habilitar sincronización automática con backend' 
      },
      notification_preferences: { 
        type: Type.OBJECT, 
        description: 'Preferencias de notificaciones' 
      },
      medical_specialty_focus: { 
        type: Type.STRING, 
        description: 'Especialidad médica principal' 
      }
    }
  }
};

/**
 * Activa modo específico del asistente
 */
export const ACTIVATE_ASSISTANT_MODE: FunctionDeclaration = {
  name: 'activate_assistant_mode',
  description: 'Activa un modo específico del asistente médico',
  parameters: {
    type: Type.OBJECT,
    properties: {
      mode: { 
        type: Type.STRING,
        enum: [
          'consultation_mode',
          'form_filling_mode', 
          'navigation_mode',
          'transcription_mode',
          'data_entry_mode',
          'analysis_mode',
          'reporting_mode'
        ]
      },
      patient_context: { 
        type: Type.STRING, 
        description: 'Contexto del paciente actual' 
      },
      session_duration: { 
        type: Type.STRING, 
        description: 'Duración estimada de la sesión' 
      },
      specific_tasks: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING }, 
        description: 'Tareas específicas a realizar' 
      }
    },
    required: ['mode']
  }
};

// Lista completa de todas las funciones médicas
export const ALL_MEDICAL_FUNCTIONS = [
  // Historiales médicos
  CREATE_MEDICAL_HISTORY,
  UPDATE_MEDICAL_HISTORY,
  
  // Agendas y citas
  SCHEDULE_MEDICAL_APPOINTMENT,
  CHECK_AVAILABLE_SLOTS,
  UPDATE_APPOINTMENT_STATUS,
  
  // Navegación
  NAVIGATE_TO_SECTION,
  
  // Medicamentos y tratamientos
  UPDATE_MEDICATION_REGIME,
  PRESCRIBE_MEDICATION,
  
  // Dashboard y métricas
  GET_MEDICAL_METRICS,
  GENERATE_MEDICAL_REPORT,
  
  // Transcripción y análisis
  PROCESS_MEDICAL_TRANSCRIPTION,
  SAVE_CONSULTATION_CONVERSATION,
  
  // Configuración
  CONFIGURE_MEDICAL_ASSISTANT,
  ACTIVATE_ASSISTANT_MODE
];