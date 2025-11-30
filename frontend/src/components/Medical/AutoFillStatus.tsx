import React from 'react';
import { MedicalAssistantConfig } from '../../services/medicalAssistantLiveManager';

interface AutoFillStatusProps {
  config: MedicalAssistantConfig;
  isEnabled: boolean;
  onToggle: (enabled: boolean) => void;
}

export const AutoFillStatus: React.FC<AutoFillStatusProps> = ({
  config,
  isEnabled,
  onToggle
}) => {
  return (
    <div className="auto-fill-status bg-white rounded-lg border border-gray-200 shadow-sm">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">📝</span>
            <h3 className="font-medium text-gray-900">Estado de Auto-llenado</h3>
          </div>
          
          <button
            onClick={() => onToggle(!isEnabled)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              isEnabled ? 'bg-green-600' : 'bg-gray-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="p-4">
        {isEnabled ? (
          <div className="space-y-3">
            {/* Estado Actual */}
            <div className="flex items-center gap-2 text-green-600">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium">Auto-llenado Activo</span>
            </div>

            {/* Configuración de Umbral */}
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs text-gray-600 mb-2">Umbral de Relevancia</div>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-500 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${config.relevanceThreshold * 100}%` }}
                  ></div>
                </div>
                <span className="text-sm font-medium text-green-600">
                  {Math.round(config.relevanceThreshold * 100)}%
                </span>
              </div>
              <div className="text-xs text-gray-500 mt-1">
                Solo datos con relevancia ≥ {Math.round(config.relevanceThreshold * 100)}% se llenarán automáticamente
              </div>
            </div>

            {/* Campos Detectados */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-blue-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-blue-600">🔍</span>
                  <span className="text-xs font-medium text-blue-900">Campos Detectados</span>
                </div>
                <div className="text-lg font-bold text-blue-600">0</div>
                <div className="text-xs text-blue-600">En esta sesión</div>
              </div>

              <div className="bg-green-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-green-600">✅</span>
                  <span className="text-xs font-medium text-green-900">Auto-llenados</span>
                </div>
                <div className="text-lg font-bold text-green-600">0</div>
                <div className="text-xs text-green-600">Campos actualizados</div>
              </div>
            </div>

            {/* Próximos Campos a Llenar */}
            <div className="bg-yellow-50 rounded-lg p-3">
              <div className="text-xs font-medium text-yellow-800 mb-2">
                🔮 Próximos Campos a Llenar
              </div>
              <div className="text-xs text-yellow-700 space-y-1">
                <div className="flex justify-between">
                  <span>• current_symptoms</span>
                  <span className="text-yellow-600">Esperando...</span>
                </div>
                <div className="flex justify-between">
                  <span>• current_medications</span>
                  <span className="text-yellow-600">Esperando...</span>
                </div>
                <div className="flex justify-between">
                  <span>• allergies</span>
                  <span className="text-yellow-600">Esperando...</span>
                </div>
              </div>
            </div>

            {/* Efectividad */}
            <div className="text-xs text-gray-500">
              <div className="flex justify-between">
                <span>Precisión promedio:</span>
                <span className="font-medium">85%</span>
              </div>
              <div className="flex justify-between">
                <span>Tiempo promedio por campo:</span>
                <span className="font-medium">0.3s</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Estado Inactivo */}
            <div className="flex items-center gap-2 text-gray-500">
              <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
              <span className="text-sm font-medium">Auto-llenado Inactivo</span>
            </div>

            <div className="text-center py-4">
              <div className="text-3xl mb-2">📝</div>
              <div className="text-sm text-gray-600 mb-1">Auto-llenado Deshabilitado</div>
              <div className="text-xs text-gray-500">
                Los datos médicos se detectarán pero no se llenarán automáticamente
              </div>
            </div>

            {/* Habilitar Auto-llenado */}
            <button
              onClick={() => onToggle(true)}
              className="w-full py-2 px-3 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
            >
              ✅ Activar Auto-llenado
            </button>

            {/* Campos que se llenarían */}
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs font-medium text-gray-700 mb-2">
                📋 Campos que se auto-llenarían:
              </div>
              <div className="text-xs text-gray-600 space-y-1">
                <div>• Síntomas actuales (chief_complaint)</div>
                <div>• Medicamentos actuales (current_medications)</div>
                <div>• Alergias conocidas (allergies)</div>
                <div>• Condiciones médicas (medical_conditions)</div>
                <div>• Signos vitales (vital_signs)</div>
                <div>• Evaluación médica (assessment)</div>
                <div>• Plan de tratamiento (treatment_plan)</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer con Estadísticas */}
      <div className="px-4 py-2 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>Sesión actual: 0 campos</span>
          <span>Precisión: 0%</span>
        </div>
      </div>
    </div>
  );
};