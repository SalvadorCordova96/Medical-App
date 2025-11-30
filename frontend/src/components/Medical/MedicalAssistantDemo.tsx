import React from 'react';
import { MedicalAssistant } from './components/Medical/MedicalAssistant';
import { useMedicalAssistant } from './hooks/useMedicalAssistant';
import { useState } from 'react';

// =============================================================================
// EJEMPLO DE USO SIMPLE DEL ASISTENTE MÉDICO
// =============================================================================

export const ExampleMedicalAssistant: React.FC = () => {
  const [apiKey, setApiKey] = useState('');
  const [isConfigured, setIsConfigured] = useState(false);

  // Ejemplo básico usando el hook useMedicalAssistant
  const assistant = useMedicalAssistant({
    apiKey,
    autoConnect: false,
    config: {
      voiceName: 'Kore',
      autoTranscription: true,
      autoFormFill: true,
      relevanceThreshold: 0.7,
      backendSyncEnabled: true,
      medicalSpecialty: 'general'
    }
  });

  // Handlers para el asistente
  const handleNavigationRequest = (section: string, subSection?: string) => {
    console.log(`🔄 Navegación solicitada: ${section}${subSection ? ` > ${subSection}` : ''}`);
    // Aquí implementarías la lógica de navegación real
  };

  const handleFormAutoFill = (updates: { field: string; value: string }[]) => {
    console.log('📝 Auto-llenado de formularios:', updates);
    // Aquí implementarías la lógica de actualización de formularios
  };

  const handleMedicalDataExtracted = (data: any[]) => {
    console.log('🧠 Datos médicos extraídos:', data);
    // Aquí manejarías los datos extraídos
  };

  const handleAssistantError = (error: Error) => {
    console.error('❌ Error del asistente:', error);
    // Aquí manejarías los errores
  };

  if (!isConfigured) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
          <div className="text-center mb-6">
            <div className="text-6xl mb-4">🩺</div>
            <h2 className="text-2xl font-bold text-gray-900">Asistente Médico CognitaAI</h2>
            <p className="text-gray-600 mt-2">
              Powered by Gemini Live API
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Gemini API Key
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIza..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Obtén tu API key en{' '}
                <a 
                  href="https://ai.google.dev/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Google AI Studio
                </a>
              </p>
            </div>

            <button
              onClick={() => setIsConfigured(true)}
              disabled={!apiKey.trim()}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors"
            >
              🚀 Activar Asistente
            </button>
          </div>

          <div className="mt-6 text-xs text-gray-500 space-y-1">
            <div>🎤 Transcripción médica en tiempo real</div>
            <div>📝 Auto-llenado de formularios</div>
            <div>🧠 Control por voz de la aplicación</div>
            <div>🔄 Sincronización con backend médico</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-50">
      {/* Asistente Médico Integrado */}
      <MedicalAssistant
        apiKey={apiKey}
        onNavigationRequest={handleNavigationRequest}
        onFormAutoFill={handleFormAutoFill}
        onMedicalDataExtracted={handleMedicalDataExtracted}
      />
    </div>
  );
};

// =============================================================================
// EJEMPLO DE USO CON FORMULARIOS MÉDICOS
// =============================================================================

export const ExampleWithMedicalForm: React.FC = () => {
  const [apiKey, setApiKey] = useState('');
  const assistant = useMedicalAssistant({
    apiKey,
    autoConnect: true,
    config: {
      voiceName: 'Kore',
      autoTranscription: true,
      autoFormFill: true,
      relevanceThreshold: 0.7,
      medicalSpecialty: 'general'
    }
  });

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    
    const formData = new FormData(event.currentTarget);
    const patientData = {
      name: formData.get('patient_name') as string,
      phone: formData.get('patient_phone') as string,
      chief_complaint: formData.get('chief_complaint') as string,
      symptoms: formData.get('symptoms') as string,
      current_medications: formData.get('current_medications') as string,
      allergies: formData.get('allergies') as string
    };

    console.log('📋 Datos del paciente:', patientData);
    alert('Formulario enviado. Revisa la consola para ver los datos.');
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">🩺 Formulario Médico con Asistente IA</h1>
          
          {!assistant.isConnected && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                API Key de Gemini
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Ingresa tu API key..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={assistant.connect}
                disabled={!apiKey.trim()}
                className="mt-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg text-sm"
              >
                Conectar Asistente
              </button>
            </div>
          )}

          {assistant.isConnected && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-green-800">
                  Asistente médico conectado
                </span>
              </div>
              <p className="text-xs text-green-600 mt-1">
                Habla al micrófono para llenar automáticamente los campos del formulario
              </p>
            </div>
          )}
        </div>

        {/* Formulario Médico */}
        <form onSubmit={handleFormSubmit} className="bg-white rounded-lg shadow-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Información del Paciente</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre del Paciente *
              </label>
              <input
                type="text"
                name="patient_name"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Ej: Juan Pérez"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                name="patient_phone"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Ej: +57 300 123 4567"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Motivo de Consulta *
              </label>
              <input
                type="text"
                name="chief_complaint"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Ej: Dolor en el pecho durante ejercicio"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Síntomas Actuales
              </label>
              <textarea
                name="symptoms"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Describe los síntomas que presenta el paciente..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Medicamentos Actuales
              </label>
              <textarea
                name="current_medications"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Lista de medicamentos que toma actualmente..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Alergias
              </label>
              <textarea
                name="allergies"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Alergias conocidas del paciente..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-4 mt-6">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Limpiar Formulario
            </button>
            
            <button
              type="submit"
              disabled={!assistant.isConnected}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
            >
              {assistant.isConnected ? '💾 Guardar Historial Médico' : '⚠️ Conecta el Asistente Primero'}
            </button>
          </div>
        </form>

        {/* Panel del Asistente (Opcional) */}
        {assistant.isConnected && (
          <div className="mt-6 bg-white rounded-lg shadow-lg p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">📊 Estado del Asistente</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{assistant.isConnected ? '✅' : '❌'}</div>
                <div className="text-gray-600">Conexión</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{assistant.isListening ? '🎙️' : '⏸️'}</div>
                <div className="text-gray-600">Escuchando</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{assistant.currentMode}</div>
                <div className="text-gray-600">Modo</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{assistant.currentTranscript.split(' ').length}</div>
                <div className="text-gray-600">Palabras</div>
              </div>
            </div>

            {/* Transcripción en tiempo real */}
            {assistant.currentTranscript && (
              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                <h4 className="text-sm font-medium text-gray-700 mb-2">🎙️ Transcripción en Vivo:</h4>
                <p className="text-sm text-gray-600">{assistant.currentTranscript}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// =============================================================================
// COMPONENTE DE DEMOSTRACIÓN COMPLETA
// =============================================================================

export const MedicalAssistantDemo: React.FC = () => {
  const [demoMode, setDemoMode] = useState<'simple' | 'form'>('simple');

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Selector de Modo de Demostración */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <h1 className="text-xl font-semibold text-gray-900 mb-4">
            🩺 Demostración del Asistente Médico CognitaAI
          </h1>
          
          <div className="flex gap-2">
            <button
              onClick={() => setDemoMode('simple')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                demoMode === 'simple'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              🎤 Demo Simple
            </button>
            
            <button
              onClick={() => setDemoMode('form')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                demoMode === 'form'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              📝 Demo con Formularios
            </button>
          </div>
        </div>
      </div>

      {/* Contenido de la Demostración */}
      <div className="flex-1">
        {demoMode === 'simple' ? (
          <ExampleMedicalAssistant />
        ) : (
          <ExampleWithMedicalForm />
        )}
      </div>
    </div>
  );
};

export default MedicalAssistantDemo;