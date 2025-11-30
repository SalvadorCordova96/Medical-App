import React, { useEffect, useRef } from 'react';

interface LogEntry {
  timestamp: Date;
  type: 'user' | 'model' | 'tool' | 'system' | 'transcription';
  message: string;
  id: number;
}

interface MedicalTranscriptionDisplayProps {
  transcript: string;
  logs: LogEntry[];
  isListening: boolean;
  onClearTranscript: () => void;
}

export const MedicalTranscriptionDisplay: React.FC<MedicalTranscriptionDisplayProps> = ({
  transcript,
  logs,
  isListening,
  onClearTranscript
}) => {
  const transcriptRef = useRef<HTMLDivElement>(null);
  const logsRef = useRef<HTMLDivElement>(null);

  // Auto-scroll cuando hay nuevo contenido
  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript]);

  useEffect(() => {
    if (logsRef.current) {
      logsRef.current.scrollTop = logsRef.current.scrollHeight;
    }
  }, [logs]);

  const getLogIcon = (type: string) => {
    switch (type) {
      case 'user': return '👤';
      case 'model': return '🤖';
      case 'tool': return '🔧';
      case 'system': return '⚙️';
      case 'transcription': return '🎙️';
      default: return '📝';
    }
  };

  const getLogColor = (type: string) => {
    switch (type) {
      case 'user': return 'text-blue-600 bg-blue-50';
      case 'model': return 'text-purple-600 bg-purple-50';
      case 'tool': return 'text-green-600 bg-green-50';
      case 'system': return 'text-gray-600 bg-gray-50';
      case 'transcription': return 'text-orange-600 bg-orange-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="medical-transcription-display space-y-4">
      {/* Panel de Transcripción Principal */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${isListening ? 'bg-red-500 animate-pulse' : 'bg-gray-300'}`}></div>
            <h3 className="font-medium text-gray-900">Transcripción en Tiempo Real</h3>
            {isListening && (
              <span className="text-xs text-red-600 font-medium">• ESCUCHANDO</span>
            )}
          </div>
          
          <button
            onClick={onClearTranscript}
            className="px-3 py-1 text-xs text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
          >
            Limpiar
          </button>
        </div>

        <div 
          ref={transcriptRef}
          className="p-4 max-h-48 overflow-y-auto bg-gray-50"
        >
          {transcript ? (
            <div className="space-y-2">
              {transcript.split('\n').filter(line => line.trim()).map((line, index) => (
                <div 
                  key={index}
                  className={`p-3 rounded-lg ${
                    line.includes('Doctor:') || line.includes('Médico:') 
                      ? 'bg-blue-100 text-blue-900' 
                      : line.includes('Paciente:')
                      ? 'bg-green-100 text-green-900'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <div className="text-sm font-medium mb-1">
                    {line.includes('Doctor:') || line.includes('Médico:') ? '👨‍⚕️ Doctor' :
                     line.includes('Paciente:') ? '👤 Paciente' : '🎙️ Audio'}
                  </div>
                  <div className="text-sm">{line.replace(/^(Doctor:|Médico:|Paciente:|Audio:)\s*/, '')}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <div className="text-4xl mb-2">🎤</div>
              <div className="text-sm">La transcripción aparecerá aquí</div>
              <div className="text-xs text-gray-400 mt-1">
                {isListening ? 'Escuchando conversación médica...' : 'Inicia una consulta para ver la transcripción'}
              </div>
            </div>
          )}
        </div>

        {/* Estadísticas de transcripción */}
        {transcript && (
          <div className="px-4 py-2 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>Caracteres: {transcript.length}</span>
              <span>Páginas: {Math.ceil(transcript.length / 500)}</span>
              <span>Palabras: {transcript.split(/\s+/).length}</span>
            </div>
          </div>
        )}
      </div>

      {/* Panel de Logs del Sistema */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="flex items-center gap-2 p-4 border-b border-gray-200">
          <span className="text-sm font-medium text-gray-900">📋 Logs del Sistema</span>
          <span className="text-xs text-gray-500">({logs.length} eventos)</span>
        </div>

        <div 
          ref={logsRef}
          className="p-4 max-h-64 overflow-y-auto bg-gray-50 space-y-2"
        >
          {logs.length > 0 ? (
            logs.map((log) => (
              <div 
                key={log.id}
                className={`p-2 rounded-lg text-sm ${getLogColor(log.type)}`}
              >
                <div className="flex items-start gap-2">
                  <span className="text-xs opacity-75">{getLogIcon(log.type)}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium capitalize">{log.type}</span>
                      <span className="text-xs opacity-75">
                        {log.timestamp.toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="text-xs">{log.message}</div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center text-gray-500 py-4">
              <div className="text-2xl mb-1">📋</div>
              <div className="text-sm">Los logs del sistema aparecerán aquí</div>
            </div>
          )}
        </div>
      </div>

      {/* Indicadores de Estado Médico */}
      <div className="grid grid-cols-2 gap-4">
        {/* Indicador de Datos Médicos Detectados */}
        <div className="bg-white rounded-lg border border-gray-200 p-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">🔍</span>
            <span className="text-sm font-medium text-gray-900">Datos Médicos Detectados</span>
          </div>
          <div className="text-xs text-gray-600 space-y-1">
            <div className="flex justify-between">
              <span>Síntomas:</span>
              <span className="text-green-600">0</span>
            </div>
            <div className="flex justify-between">
              <span>Medicamentos:</span>
              <span className="text-blue-600">0</span>
            </div>
            <div className="flex justify-between">
              <span>Alergias:</span>
              <span className="text-red-600">0</span>
            </div>
          </div>
        </div>

        {/* Indicador de Relevancia */}
        <div className="bg-white rounded-lg border border-gray-200 p-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">🎯</span>
            <span className="text-sm font-medium text-gray-900">Score de Relevancia</span>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-600">Actual:</span>
              <div className="flex-1 bg-gray-200 rounded-full h-2">
                <div className="bg-green-500 h-2 rounded-full" style={{ width: '0%' }}></div>
              </div>
              <span className="text-xs font-medium text-green-600">0%</span>
            </div>
            <div className="text-xs text-gray-500">
              Umbral: 70% para auto-llenado
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};