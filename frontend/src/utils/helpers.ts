// Funciones utilitarias para Cognita AI

import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Conversation, Message, ToastNotification } from '../types/chat';
import { ANIMATION_DURATIONS } from './constants';

// Formateo de fechas
export const formatDate = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, 'dd/MM/yyyy HH:mm', { locale: es });
};

export const formatRelativeTime = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(dateObj, { addSuffix: true, locale: es });
};

// Generación de IDs únicos
export const generateId = (): string => {
  return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
};

// Manejo de conversaciones
export const createNewConversation = (): Conversation => {
  const id = generateId();
  const now = new Date().toISOString();
  
  return {
    id,
    title: 'Nueva conversación',
    timestamp: now,
    last_message: '',
    message_count: 0,
    messages: [],
  };
};

export const createNewMessage = (
  content: string,
  role: 'user' | 'assistant',
  conversationId: string
): Message => {
  return {
    id: generateId(),
    role,
    content,
    timestamp: new Date().toISOString(),
    conversation_id: conversationId,
  };
};

// Simulación de respuestas del bot
export const generateBotResponse = (userMessage: string): string => {
  const responses = [
    'Entiendo tu consulta. Te ayudo a encontrar la información que necesitas.',
    'Esta es una excelente pregunta. Basándome en los datos disponibles, puedo ofrecerte la siguiente información:',
    'Gracias por tu consulta. He procesado la información y aquí tienes mi respuesta:',
    'Perfecto, voy a analizar tu solicitud y proporcionarte una respuesta detallada.',
    'He revisado tu pregunta. Aquí está la información que puede ser relevante para ti:',
  ];
  
  const contextualResponses = [
    'Respecto a la base de datos, el sistema está funcionando correctamente.',
    'Para la configuración, te recomiendo seguir estos pasos:',
    'Las estadísticas muestran un rendimiento óptimo del sistema.',
    'El análisis de datos indica tendencias positivas en el uso.',
  ];
  
  // Simular tiempo de procesamiento
  const randomResponse = Math.random() > 0.5 
    ? responses[Math.floor(Math.random() * responses.length)]
    : contextualResponses[Math.floor(Math.random() * contextualResponses.length)];
  
  return `${randomResponse} ${userMessage.includes('base de datos') 
    ? 'El sistema de gestión de datos está optimizado para manejar consultas complejas.' 
    : '¿Hay algo más en lo que pueda ayudarte?'}`;
};

// Simulación de nodos ejecutados
export const generateExecutionNodes = () => {
  const nodeTypes = [
    { name: 'QueryProcessor', type: 'processor' },
    { name: 'DatabaseConnector', type: 'connector' },
    { name: 'DataAnalyzer', type: 'analyzer' },
    { name: 'ResponseGenerator', type: 'generator' },
    { name: 'SentimentAnalyzer', type: 'analyzer' },
  ];
  
  return nodeTypes
    .sort(() => Math.random() - 0.5)
    .slice(0, Math.floor(Math.random() * 3) + 1)
    .map((node, index) => ({
      id: generateId(),
      name: node.name,
      type: node.type,
      status: 'completed' as const,
      execution_time: Math.floor(Math.random() * 300) + 50,
      output: `Output de ${node.name}`,
    }));
};

// Simulación de emociones detectadas
export const generateEmotionData = () => {
  const emotions = [
    { primary: 'curiosity', confidence: 0.85 },
    { primary: 'neutral', confidence: 0.75 },
    { primary: 'interest', confidence: 0.90 },
    { primary: 'satisfaction', confidence: 0.80 },
  ];
  
  const selected = emotions[Math.floor(Math.random() * emotions.length)];
  
  return {
    primary_emotion: selected.primary,
    confidence: selected.confidence,
    emotions: {
      [selected.primary]: selected.confidence,
      neutral: 1 - selected.confidence,
    },
    sentiment: 'neutral' as const,
  };
};

// Manejo de delays de simulación
export const simulateDelay = (min = 1000, max = 3000): Promise<void> => {
  const delay = Math.random() * (max - min) + min;
  return new Promise(resolve => setTimeout(resolve, delay));
};

// Validación de formularios
export const validateForm = (data: any, requiredFields: string[]): string[] => {
  const errors: string[] = [];
  
  requiredFields.forEach(field => {
    if (!data[field] || (typeof data[field] === 'string' && data[field].trim() === '')) {
      errors.push(`El campo ${field} es requerido`);
    }
  });
  
  return errors;
};

// Manejo de notificaciones toast
export const createToast = (
  type: ToastNotification['type'],
  title: string,
  message: string,
  duration = ANIMATION_DURATIONS.normal * 10
): ToastNotification => {
  return {
    id: generateId(),
    type,
    title,
    message,
    duration,
    timestamp: Date.now(),
  };
};

// Persistencia en localStorage
export const saveToLocalStorage = (key: string, data: any): void => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error('Error guardando en localStorage:', error);
  }
};

export const loadFromLocalStorage = <T>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('Error cargando desde localStorage:', error);
    return defaultValue;
  }
};

// Manejo de errores
export const handleError = (error: any): string => {
  if (typeof error === 'string') {
    return error;
  }
  
  if (error?.message) {
    return error.message;
  }
  
  return 'Ha ocurrido un error inesperado';
};

// Función para truncar texto
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) {
    return text;
  }
  
  return text.substring(0, maxLength) + '...';
};

// Función para obtener color por categoría
export const getCategoryColor = (category: string): string => {
  const colors: { [key: string]: string } = {
    configuración: 'bg-blue-100 text-blue-800',
    estadísticas: 'bg-green-100 text-green-800',
    logs: 'bg-yellow-100 text-yellow-800',
    usuarios: 'bg-purple-100 text-purple-800',
    sistema: 'bg-red-100 text-red-800',
  };
  
  return colors[category] || 'bg-gray-100 text-gray-800';
};

// Función para obtener icono por tipo de emoción
export const getEmotionIcon = (emotion: string): string => {
  const icons: { [key: string]: string } = {
    curiosity: '🔍',
    interest: '✨',
    neutral: '😐',
    satisfaction: '😊',
    confusion: '❓',
    excitement: '🤩',
  };
  
  return icons[emotion] || '😐';
};

// Debounce function
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

// Función para exportar datos
export const exportData = (data: any, format: 'json' | 'csv' | 'txt' = 'json'): void => {
  let content: string;
  let filename: string;
  let mimeType: string;
  
  const timestamp = new Date().toISOString().split('T')[0];
  
  switch (format) {
    case 'json':
      content = JSON.stringify(data, null, 2);
      filename = `cognita-export-${timestamp}.json`;
      mimeType = 'application/json';
      break;
    case 'csv':
      // Conversión básica a CSV
      if (Array.isArray(data)) {
        const headers = Object.keys(data[0] || {}).join(',');
        const rows = data.map(item => 
          Object.values(item).map(val => `"${val}"`).join(',')
        ).join('\n');
        content = `${headers}\n${rows}`;
      } else {
        content = Object.keys(data).map(key => `${key},${data[key]}`).join('\n');
      }
      filename = `cognita-export-${timestamp}.csv`;
      mimeType = 'text/csv';
      break;
    case 'txt':
      content = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
      filename = `cognita-export-${timestamp}.txt`;
      mimeType = 'text/plain';
      break;
    default:
      content = JSON.stringify(data, null, 2);
      filename = `cognita-export-${timestamp}.json`;
      mimeType = 'application/json';
  }
  
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};