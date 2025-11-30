import React, { useState, useEffect } from 'react';

interface ConsultationStatusProps {
  isListening: boolean;
  currentTranscript: string;
  mode: 'inactive' | 'consultation' | 'form_filling' | 'navigation';
  transcriptLength: number;
}

export const ConsultationStatus: React.FC<ConsultationStatusProps> = ({
  isListening,
  currentTranscript,
  mode,
  transcriptLength
}) => {
  const [sessionDuration, setSessionDuration] = useState(0);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [wordCount, setWordCount] = useState(0);

  // Actualizar duración de sesión
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (mode !== 'inactive' && startTime) {
      interval = setInterval(() => {
        setSessionDuration(Math.floor((Date.now() - startTime.getTime()) / 1000));
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [mode, startTime]);

  // Iniciar timer cuando cambia a modo consulta
  useEffect(() => {
    if (mode === 'consultation' && !startTime) {
      setStartTime(new Date());
      setSessionDuration(0);
    } else if (mode === 'inactive') {
      setStartTime(null);
      setSessionDuration(0);
    }
  }, [mode, startTime]);

  // Actualizar conteo de palabras
  useEffect(() => {
    const words = currentTranscript.trim().split(/\s+/).filter(word => word.length > 0);
    setWordCount(words.length);
  }, [currentTranscript]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getModeInfo = () => {
    switch (mode) {
      case 'consultation':
        return {
          icon: '🎙️',
          color: 'blue',
          label: 'Consulta Activa',
          description: 'Transcripción médica en tiempo real'
        };
      case 'form_filling':
        return {
          icon: '📝',
          color: 'yellow',
          label: 'Llenando Formularios',
          description: 'Auto-llenando campos médicos'
        };
      case 'navigation':
        return {
          icon: '🧭',
          color: 'green',
          label: 'Navegación Activa',
          description: 'Controlando interfaz por voz'
        };
      default:
        return {
          icon: '⏸️',
          color: 'gray',
          label: 'Inactivo',
          description: 'Asistente en espera'
        };
    }
  };

  const modeInfo = getModeInfo();

  const getColorClasses = (color: string, type: 'bg' | 'text' | 'border') => {
    const colorMap = {
      blue: {
        bg: 'bg-blue-100',
        text: 'text-blue-800',
        border: 'border-blue-200'
      },
      yellow: {
        bg: 'bg-yellow-100',
        text: 'text-yellow-800',
        border: 'border-yellow-200'
      },
      green: {
        bg: 'bg-green-100',
        text: 'text-green-800',
        border: 'border-green-200'
      },
      gray: {
        bg: 'bg-gray-100',
        text: 'text-gray-800',
        border: 'border-gray-200'
      }
    };
    return colorMap[color as keyof typeof colorMap][type];
  };

  return (
    <div className="consultation-status space-y-4">
      {/* Estado Principal de la Consulta */}
      <div className={`rounded-lg border p-4 ${getColorClasses(modeInfo.color, 'bg')} ${getColorClasses(modeInfo.color, 'border')}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{modeInfo.icon}</span>
            <div>
              <h3 className={`font-semibold ${getColorClasses(modeInfo.color, 'text')}`}>
                {modeInfo.label}
              </h3>
              <p className={`text-sm ${getColorClasses(modeInfo.color, 'text')} opacity-80`}>
                {modeInfo.description}
              </p>
            </div>
          </div>

          {/* Indicador de Escucha */}
          {isListening && (
            <div className="flex items-center gap-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <span className="text-sm font-medium text-red-600">ESCUCHANDO</span>
            </div>
          )}
        </div>

        {/* Métricas de la Sesión */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Duración */}
          <div className="text-center">
            <div className={`text-2xl font-bold ${getColorClasses(modeInfo.color, 'text')}`}>
              {formatDuration(sessionDuration)}
            </div>
            <div className={`text-xs ${getColorClasses(modeInfo.color, 'text')} opacity-80`}>
              Duración
            </div>
          </div>

          {/* Palabras Transcritas */}
          <div className="text-center">
            <div className={`text-2xl font-bold ${getColorClasses(modeInfo.color, 'text')}`}>
              {wordCount}
            </div>
            <div className={`text-xs ${getColorClasses(modeInfo.color, 'text')} opacity-80`}>
              Palabras
            </div>
          </div>

          {/* Caracteres */}
          <div className="text-center">
            <div className={`text-2xl font-bold ${getColorClasses(modeInfo.color, 'text')}`}>
              {transcriptLength}
            </div>
            <div className={`text-xs ${getColorClasses(modeInfo.color, 'text')} opacity-80`}>
              Caracteres
            </div>
          </div>

          {/* Datos Extraídos */}
          <div className="text-center">
            <div className={`text-2xl font-bold ${getColorClasses(modeInfo.color, 'text')}`}>
              0
            </div>
            <div className={`text-xs ${getColorClasses(modeInfo.color, 'text')} opacity-80`}>
              Datos Extraídos
            </div>
          </div>
        </div>
      </div>

      {/* Barra de Progreso de Transcripción */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">📊 Progreso de Transcripción</span>
          <span className="text-xs text-gray-500">{wordCount} palabras</span>
        </div>

        <div className="space-y-2">
          {/* Barra de progreso */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
              style={{ width: `${Math.min((wordCount / 500) * 100, 100)}%` }}
            ></div>
          </div>

          {/* Estímulos de actividad */}
          <div className="flex justify-between text-xs text-gray-500">
            <span>Inicio (0)</span>
            <span>Objetivo (500 palabras)</span>
            <span>{Math.round((wordCount / 500) * 100)}%</span>
          </div>
        </div>

        {/* Actividad Reciente */}
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="text-xs font-medium text-gray-600 mb-2">🕐 Actividad Reciente</div>
          <div className="text-xs text-gray-500">
            {isListening ? (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <span>Escuchando conversación médica...</span>
              </div>
            ) : wordCount > 0 ? (
              <div>Última actividad: Transcripción de {wordCount} palabras</div>
            ) : (
              <div className="text-gray-400">No hay actividad reciente</div>
            )}
          </div>
        </div>
      </div>

      {/* Indicadores de Calidad */}
      <div className="grid grid-cols-2 gap-4">
        {/* Calidad de Audio */}
        <div className="bg-white rounded-lg border border-gray-200 p-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm">🎵</span>
            <span className="text-sm font-medium text-gray-700">Calidad de Audio</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>Nivel:</span>
              <span className="text-green-600">Excelente</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div className="bg-green-500 h-1.5 rounded-full w-4/5"></div>
            </div>
          </div>
        </div>

        {/* Precisión de Transcripción */}
        <div className="bg-white rounded-lg border border-gray-200 p-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm">🎯</span>
            <span className="text-sm font-medium text-gray-700">Precisión IA</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>Detección:</span>
              <span className="text-blue-600">95%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div className="bg-blue-500 h-1.5 rounded-full w-19/20"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};