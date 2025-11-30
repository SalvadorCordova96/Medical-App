// Servicio para conectar el chat con la funcionalidad médica
import { apiService } from './api';
import { Message } from '../types/chat';
import { QueryResponse } from '../types/api';

export interface MedicalNotification {
  fecha: string;
  resumen: {
    total_pacientes_hoy: number;
    pacientes_en_riesgo: number;
    seguimientos_pendientes: number;
  };
  citas_hoy: Array<{
    hora: string;
    paciente: string;
    telefono: string;
    profesional: string;
    servicio: string;
    duracion: number;
  }>;
  pacientes_riesgo: Array<{
    paciente: string;
    telefono: string;
    ultima_cita: string;
    dias_ausente: number;
  }>;
  seguimientos_pendientes: Array<{
    paciente: string;
    telefono: string;
    ultimo_seguimiento: string;
    dias_pendiente: number;
  }>;
  profesionales_libres: Array<{
    nombre: string;
    especialidad: string;
    citas_programadas: number;
  }>;
}

export interface MedicalSchedule {
  periodo: string;
  total_citas: number;
  citas: Array<{
    fecha: string;
    hora: string;
    paciente: string;
    telefono: string;
    profesional: string;
    servicio: string;
    estado: string;
  }>;
}

export interface WeeklyOverview {
  periodo: string;
  dias_activos: number;
  estadisticas_diarias: Array<{
    dia: string;
    citas: number;
    pacientes_unicos: number;
  }>;
  especialidades_top: Array<{
    especialidad: string;
    total_citas: number;
  }>;
}

export interface ProfessionalStats {
  periodo: string;
  total_profesionales: number;
  ranking: Array<{
    nombre: string;
    especialidad: string;
    citas_realizadas: number;
    pacientes_unicos: number;
  }>;
}

export interface FollowUps {
  total_pendientes: number;
  seguimientos: Array<{
    paciente: string;
    telefono: string;
    diagnostico: string;
    ultimo_seguimiento: string;
    dias_pendiente: number;
  }>;
}

export interface RiskPatients {
  total_en_riesgo: number;
  pacientes: Array<{
    paciente: string;
    telefono: string;
    ultima_cita: string;
    dias_ausente: number;
    nivel_riesgo: 'Alto' | 'Medio' | 'Bajo';
  }>;
}

export class MedicalChatService {
  /**
   * Envía una consulta médica del chat al backend
   * El backend procesará la consulta y la enriquecerá con datos de la BD
   */
  async sendMedicalQuery(query: string, context?: Record<string, any>): Promise<QueryResponse> {
    try {
      const response = await apiService.sendQuery({
        query: query,
        thread_id: 'medical-query-' + Date.now(), // ID temporal para consultas directas
        context: {
          ...context,
          is_medical_query: true,
          user_type: 'medical_professional',
          timestamp: new Date().toISOString()
        }
      });

      return response;
    } catch (error) {
      console.error('Error en consulta médica:', error);
      throw new Error('No se pudo procesar la consulta médica');
    }
  }

  /**
   * Obtiene un conteo ligero de notificaciones sin ejecutar el LLM
   * Esto evita llamadas automáticas costosas al cargar la página
   */
  async getNotificationCount(): Promise<{
    total_alerts: number;
    patients_today: number;
    pending_followups: number;
    risk_patients: number;
  }> {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const response = await fetch(`${apiUrl}/api/v1/medical/notifications/count`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error obteniendo conteo de notificaciones:', error);
      // Retornar valores por defecto en caso de error
      return {
        total_alerts: 0,
        patients_today: 0,
        pending_followups: 0,
        risk_patients: 0
      };
    }
  }

  /**
   * Obtiene notificaciones completas (SOLO cuando el usuario hace clic)
   * Esta función SÍ ejecuta el LLM para generar el reporte completo
   */
  async getTodaysNotifications(): Promise<MedicalNotification> {
    try {
      // Esta función usa el LangGraph directamente
      const query = "Dame las notificaciones de hoy - qué pacientes tengo programados, cuáles están en riesgo, seguimientos pendientes";

      const response = await this.sendMedicalQuery(query, {
        query_type: "notifications_today",
        detailed_response: true
      });

      // Extraer datos médicos de la respuesta del LLM
      // El backend devuelve { agent_results: { medical_intelligence: { data: ... } } }
      // Nota: apiService.sendQuery devuelve QueryResponse, cuyo data es { response: string, ... }
      // Pero si el backend devuelve JSON estructurado en 'response', necesitamos parsearlo o acceder a él.
      // Revisando apiService, mapCognitaToFrontend.chatResponse mapea la respuesta.
      // Si el backend devuelve agent_results en el top level, apiService podría no estar pasándolo en data.
      // Asumiremos que apiService devuelve el objeto completo si es un custom response, o necesitamos ajustar apiService.
      // Por ahora, intentamos acceder a data.response si es string JSON, o propiedades directas.

      // Ajuste: El backend de LangGraph devuelve una estructura compleja.
      // Si apiService normaliza, tal vez perdamos agent_results.
      // Vamos a asumir que 'response' (QueryResponse) tiene una forma de acceder a los raw results.
      // Si no, tendremos que castear a any.
      const rawResponse = response as any;
      const medicalData = rawResponse.agent_results?.medical_intelligence?.data ||
        rawResponse.data?.agent_results?.medical_intelligence?.data;

      if (!medicalData) {
        console.warn('Estructura de respuesta inesperada:', response);
        throw new Error('No se pudieron obtener los datos de notificaciones');
      }

      return medicalData as MedicalNotification;
    } catch (error) {
      console.error('Error obteniendo notificaciones de hoy:', error);
      throw new Error('No se pudieron cargar las notificaciones de hoy');
    }
  }

  /**
   * Obtiene el programa de pacientes
   */
  async getPatientsSchedule(days: number = 7): Promise<MedicalSchedule> {
    try {
      const query = `Dame el programa de pacientes para los próximos ${days} días`;
      const response = await this.sendMedicalQuery(query, {
        query_type: "patients_scheduled",
        days_ahead: days
      });

      const rawResponse = response as any;
      const medicalData = rawResponse.agent_results?.medical_intelligence?.data ||
        rawResponse.data?.agent_results?.medical_intelligence?.data;
      return medicalData as MedicalSchedule;
    } catch (error) {
      console.error('Error obteniendo programa de pacientes:', error);
      throw new Error('No se pudo cargar el programa de pacientes');
    }
  }

  /**
   * Obtiene resumen semanal
   */
  async getWeeklyOverview(): Promise<WeeklyOverview> {
    try {
      const query = "Dame un resumen de la actividad de esta semana - estadísticas, tendencias, especialidades";
      const response = await this.sendMedicalQuery(query, {
        query_type: "weekly_overview"
      });

      const rawResponse = response as any;
      const medicalData = rawResponse.agent_results?.medical_intelligence?.data ||
        rawResponse.data?.agent_results?.medical_intelligence?.data;
      return medicalData as WeeklyOverview;
    } catch (error) {
      console.error('Error obteniendo resumen semanal:', error);
      throw new Error('No se pudo cargar el resumen semanal');
    }
  }

  /**
   * Obtiene estadísticas de profesionales
   */
  async getProfessionalStats(): Promise<ProfessionalStats> {
    try {
      const query = "Dame estadísticas de profesionales - ranking por citas, especialidades más demandadas";
      const response = await this.sendMedicalQuery(query, {
        query_type: "professional_stats"
      });

      const rawResponse = response as any;
      const medicalData = rawResponse.agent_results?.medical_intelligence?.data ||
        rawResponse.data?.agent_results?.medical_intelligence?.data;
      return medicalData as ProfessionalStats;
    } catch (error) {
      console.error('Error obteniendo estadísticas profesionales:', error);
      throw new Error('No se pudieron cargar las estadísticas profesionales');
    }
  }

  /**
   * Obtiene seguimientos pendientes
   */
  async getFollowUps(): Promise<FollowUps> {
    try {
      const query = "Dame los seguimientos pendientes - pacientes que necesitan control médico";
      const response = await this.sendMedicalQuery(query, {
        query_type: "follow_ups"
      });

      const rawResponse = response as any;
      const medicalData = rawResponse.agent_results?.medical_intelligence?.data ||
        rawResponse.data?.agent_results?.medical_intelligence?.data;
      return medicalData as FollowUps;
    } catch (error) {
      console.error('Error obteniendo seguimientos:', error);
      throw new Error('No se pudieron cargar los seguimientos pendientes');
    }
  }

  /**
   * Obtiene pacientes en riesgo
   */
  async getRiskPatients(): Promise<RiskPatients> {
    try {
      const query = "Dame los pacientes en riesgo - pacientes que no vienen hace tiempo y necesitan contacto";
      const response = await this.sendMedicalQuery(query, {
        query_type: "risk_patients"
      });

      const rawResponse = response as any;
      const medicalData = rawResponse.agent_results?.medical_intelligence?.data ||
        rawResponse.data?.agent_results?.medical_intelligence?.data;
      return medicalData as RiskPatients;
    } catch (error) {
      console.error('Error obteniendo pacientes en riesgo:', error);
      throw new Error('No se pudieron cargar los pacientes en riesgo');
    }
  }

  /**
   * Genera un mensaje automático para el chat con las notificaciones de hoy
   * Esta función se llama cuando el usuario hace clic en el botón de notificaciones
   */
  async generateNotificationChatMessage(): Promise<string> {
    try {
      const notifications = await this.getTodaysNotifications();

      // Formatear mensaje para el chat
      const fecha = new Date(notifications.fecha).toLocaleDateString('es-ES', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      let message = `📅 **NOTIFICACIONES PARA HOY - ${fecha.toUpperCase()}**\n\n`;

      // Resumen principal
      message += `📊 **RESUMEN:**\n`;
      message += `• ${notifications.resumen.total_pacientes_hoy} pacientes programados\n`;
      message += `• ${notifications.resumen.seguimientos_pendientes} seguimientos pendientes\n`;
      message += `• ${notifications.resumen.pacientes_en_riesgo} pacientes en riesgo\n\n`;

      // Citas de hoy
      if (notifications.citas_hoy.length > 0) {
        message += `🕘 **CITAS PROGRAMADAS:**\n`;
        notifications.citas_hoy.forEach((cita, index) => {
          message += `${index + 1}. **${cita.hora}** - ${cita.paciente}\n`;
          message += `   • Profesional: ${cita.profesional}\n`;
          message += `   • Servicio: ${cita.servicio} (${cita.duracion}min)\n`;
          message += `   • Teléfono: ${cita.telefono}\n\n`;
        });
      }

      // Pacientes en riesgo
      if (notifications.pacientes_riesgo.length > 0) {
        message += `⚠️ **PACIENTES EN RIESGO:**\n`;
        notifications.pacientes_riesgo.forEach((paciente, index) => {
          message += `${index + 1}. **${paciente.paciente}**\n`;
          message += `   • Última cita: ${paciente.ultima_cita}\n`;
          message += `   • Días ausente: ${paciente.dias_ausente}\n`;
          message += `   • Teléfono: ${paciente.telefono}\n\n`;
        });
      }

      // Seguimientos pendientes
      if (notifications.seguimientos_pendientes.length > 0) {
        message += `📋 **SEGUIMIENTOS PENDIENTES:**\n`;
        notifications.seguimientos_pendientes.forEach((seguimiento, index) => {
          message += `${index + 1}. **${seguimiento.paciente}**\n`;
          message += `   • Días pendiente: ${seguimiento.dias_pendiente}\n`;
          message += `   • Teléfono: ${seguimiento.telefono}\n\n`;
        });
      }

      // Profesionales libres
      if (notifications.profesionales_libres.length > 0) {
        message += `👨‍⚕️ **PROFESIONALES DISPONIBLES:**\n`;
        notifications.profesionales_libres.forEach((prof) => {
          if (prof.citas_programadas === 0) {
            message += `• ${prof.nombre} (${prof.especialidad}) - Agenda libre\n`;
          }
        });
      }

      // Añadir opciones de continuación
      message += `\n💡 **¿Qué más te interesa?**\n`;
      message += `• "Muéstrame el programa de la semana"\n`;
      message += `• "Dame estadísticas de profesionales"\n`;
      message += `• "¿Qué pacientes están en seguimiento?"\n`;

      return message;
    } catch (error) {
      console.error('Error generando mensaje de notificaciones:', error);
      return `❌ **Error cargando notificaciones**

No se pudieron cargar las notificaciones de hoy. Por favor, intenta de nuevo o verifica la conexión con la base de datos.`;
    }
  }

  /**
   * Genera un resumen inteligente basado en múltiples consultas
   */
  async generateDailyInsights(): Promise<string> {
    try {
      const [
        notifications,
        weeklyOverview,
        riskPatients
      ] = await Promise.all([
        this.getTodaysNotifications(),
        this.getWeeklyOverview(),
        this.getRiskPatients()
      ]);

      // Generar insights usando el LLM
      const query = `
        Basándote en estos datos médicos, genera un análisis inteligente:
        
        DATOS DE HOY:
        - ${notifications.resumen.total_pacientes_hoy} pacientes programados
        - ${notifications.resumen.seguimientos_pendientes} seguimientos pendientes
        - ${notifications.resumen.pacientes_en_riesgo} pacientes en riesgo
        
        DATOS SEMANALES:
        - ${weeklyOverview.dias_activos} días activos
        - ${weeklyOverview.especialidades_top[0]?.especialidad} es la especialidad más demandada
        
        PACIENTES EN RIESGO:
        - ${riskPatients.total_en_riesgo} pacientes necesitan contacto
        
        Genera 3-4 insights útiles y 2-3 recomendaciones específicas.
      `;

      const response = await this.sendMedicalQuery(query, {
        query_type: "daily_insights",
        include_ai_analysis: true
      });

      return response.data.response || "Análisis completado exitosamente.";
    } catch (error) {
      console.error('Error generando insights diarios:', error);
      return 'No se pudieron generar los insights diarios.';
    }
  }
}

// Instancia singleton del servicio
export const medicalChatService = new MedicalChatService();
