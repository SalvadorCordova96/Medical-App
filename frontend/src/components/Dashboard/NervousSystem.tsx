/**
 * Sistema Nervioso - Alertas y Estímulos del Dashboard
 * Componente que visualiza el estado neural del sistema médico
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, 
  AlertTriangle, 
  Brain, 
  Activity,
  TrendingUp,
  Clock,
  Users,
  Heart,
  Shield,
  Eye
} from 'lucide-react';

import { DashboardOrganicData } from '../../services/dashboardService';

interface NervousSystemProps {
  data: DashboardOrganicData;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
  };
  className?: string;
}

interface NeuralPulse {
  id: string;
  x: number;
  y: number;
  intensity: number;
  timestamp: number;
  type: 'alert' | 'normal' | 'urgent';
}

export const NervousSystem: React.FC<NervousSystemProps> = ({
  data,
  colors,
  className = ''
}) => {
  const [neuralPulses, setNeuralPulses] = useState<NeuralPulse[]>([]);
  const [neuralActivity, setNeuralActivity] = useState(0.5);
  const [selectedAlert, setSelectedAlert] = useState<any>(null);

  // Calcular actividad neural basada en alertas y urgencias
  useEffect(() => {
    const urgentCount = data.real_time_data.urgent_patients.length;
    const alertsFromOrgans = Object.values(data.organic_system).reduce(
      (count, organ) => count + organ.metrics.filter(m => m.urgency === 'critical' || m.urgency === 'warning').length, 0
    );
    
    const totalAlerts = urgentCount + alertsFromOrgans;
    const activity = Math.min(1, totalAlerts / 20); // Normalizado a máximo 20 alertas
    setNeuralActivity(activity);
  }, [data]);

  // Generar pulsos neurales
  useEffect(() => {
    const generatePulse = () => {
      const newPulse: NeuralPulse = {
        id: `pulse-${Date.now()}`,
        x: Math.random() * 100,
        y: Math.random() * 100,
        intensity: 0.3 + Math.random() * 0.7,
        timestamp: Date.now(),
        type: neuralActivity > 0.7 ? 'urgent' : neuralActivity > 0.4 ? 'alert' : 'normal'
      };
      
      setNeuralPulses(prev => [...prev, newPulse].slice(-15)); // Mantener solo los últimos 15
      
      // Eliminar pulso después de 3 segundos
      setTimeout(() => {
        setNeuralPulses(prev => prev.filter(p => p.id !== newPulse.id));
      }, 3000);
    };

    // Generar pulsos basado en actividad neural
    const interval = setInterval(generatePulse, 500 / (1 + neuralActivity));
    return () => clearInterval(interval);
  }, [neuralActivity]);

  // Obtener métricas de alerta críticas
  const getCriticalMetrics = () => {
    const criticalMetrics: Array<{
      organ: string;
      metric: any;
      urgency: 'critical' | 'warning' | 'normal';
    }> = [];

    Object.entries(data.organic_system).forEach(([organKey, organ]) => {
      organ.metrics.forEach(metric => {
        if (metric.urgency === 'critical' || metric.urgency === 'warning') {
          criticalMetrics.push({
            organ,
Key: organKey,
            metric,
            urgency: metric.urgency
          });
        }
      });
    });

    return criticalMetrics;
  };

  const criticalMetrics = getCriticalMetrics();
  const urgentPatients = data.real_time_data.urgent_patients.slice(0, 3); // Top 3 más urgentes

  // Configurar color basado en tipo de alerta
  const getAlertColor = (type: 'urgent' | 'alert' | 'normal') => {
    switch (type) {
      case 'urgent': return colors.secondary;
      case 'alert': return colors.accent;
      default: return colors.primary;
    }
  };

  // Icono para tipo de alerta
  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'critical': return AlertTriangle;
      case 'high': return Zap;
      default: return Eye;
    }
  };

  return (
    <div 
      className={`relative rounded-2xl overflow-hidden ${className}`}
      style={{ backgroundColor: colors.surface }}
    >
      {/* Header del Sistema Nervioso */}
      <motion.div 
        className="p-6 border-b"
        style={{ borderColor: `${colors.primary}20` }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <motion.div
              animate={{
                scale: [1, 1.2, 1],
                rotate: [0, 10, -10, 0]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <Brain className="w-8 h-8" style={{ color: colors.primary }} />
            </motion.div>
            <div>
              <h3 className="text-xl font-bold" style={{ color: colors.text }}>
                Sistema Nervioso
              </h3>
              <p className="text-sm opacity-75" style={{ color: colors.text }}>
                Actividad Neural: {(neuralActivity * 100).toFixed(1)}%
              </p>
            </div>
          </div>
          
          {/* Indicador de salud neural */}
          <motion.div
            className="flex items-center space-x-2 px-4 py-2 rounded-full"
            style={{ backgroundColor: `${colors.primary}20` }}
            animate={{
              opacity: [0.7, 1, 0.7]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <Activity className="w-4 h-4" style={{ color: colors.primary }} />
            <span className="text-sm font-semibold" style={{ color: colors.text }}>
              {neuralActivity > 0.8 ? 'Altamente Activo' : 
               neuralActivity > 0.5 ? 'Actividad Moderada' : 
               neuralActivity > 0.2 ? 'Relajado' : 'En Reposo'}
            </span>
          </motion.div>
        </div>
      </motion.div>

      {/* Red Neural de Fondo */}
      <div className="absolute inset-0 opacity-10">
        <svg className="w-full h-full">
          {Array.from({ length: 8 }, (_, i) => (
            <motion.circle
              key={i}
              cx={`${15 + (i % 3) * 35}%`}
              cy={`${20 + Math.floor(i / 3) * 30}%`}
              r="3"
              fill={colors.primary}
              animate={{
                scale: [1, 1.5, 1],
                opacity: [0.3, 1, 0.3]
              }}
              transition={{
                duration: 2 + i * 0.3,
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.2
              }}
            />
          ))}
          
          {/* Conexiones neuronales */}
          {Array.from({ length: 12 }, (_, i) => (
            <motion.line
              key={`line-${i}`}
              x1={`${15 + (i % 3) * 35}%`}
              y1={`${20 + Math.floor(i / 3) * 30}%`}
              x2={`${15 + ((i + 1) % 3) * 35}%`}
              y2={`${20 + Math.floor((i + 1) / 3) * 30}%`}
              stroke={colors.primary}
              strokeWidth="1"
              strokeOpacity="0.3"
              animate={{
                strokeOpacity: [0.3, 0.8, 0.3]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.1
              }}
            />
          ))}
        </svg>
      </div>

      {/* Pulsos Neurales */}
      {neuralPulses.map(pulse => (
        <motion.div
          key={pulse.id}
          className="absolute pointer-events-none"
          style={{
            left: `${pulse.x}%`,
            top: `${pulse.y}%`,
            transform: 'translate(-50%, -50%)'
          }}
          initial={{ scale: 0, opacity: 1 }}
          animate={{ scale: 3, opacity: 0 }}
          transition={{ duration: 2, ease: "easeOut" }}
        >
          <div
            className="w-4 h-4 rounded-full"
            style={{
              backgroundColor: getAlertColor(pulse.type),
              opacity: pulse.intensity
            }}
          />
        </motion.div>
      ))}

      {/* Contenido Principal */}
      <div className="p-6 space-y-6">
        {/* Alertas Críticas */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="flex items-center space-x-2 mb-3">
            <AlertTriangle className="w-5 h-5" style={{ color: colors.secondary }} />
            <h4 className="font-semibold" style={{ color: colors.text }}>
              Alertas Críticas ({criticalMetrics.length})
            </h4>
          </div>
          
          <div className="space-y-2">
            {criticalMetrics.length > 0 ? (
              criticalMetrics.slice(0, 3).map((item, index) => (
                <motion.div
                  key={`${item.organ}-${index}`}
                  className="p-3 rounded-lg cursor-pointer"
                  style={{ backgroundColor: `${colors.secondary}15` }}
                  onClick={() => setSelectedAlert(item)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-sm" style={{ color: colors.text }}>
                        {item.metric.name}
                      </div>
                      <div className="text-xs opacity-75" style={{ color: colors.text }}>
                        {item.organ} • {item.metric.current_value.toFixed(1)} {item.metric.unit}
                      </div>
                    </div>
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ 
                        backgroundColor: item.urgency === 'critical' ? colors.secondary : colors.accent 
                      }}
                    />
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="text-center py-4" style={{ color: colors.text, opacity: 0.6 }}>
                <Shield className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No hay alertas críticas</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Pacientes Urgentes */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center space-x-2 mb-3">
            <Users className="w-5 h-5" style={{ color: colors.accent }} />
            <h4 className="font-semibold" style={{ color: colors.text }}>
              Casos Urgentes ({urgentPatients.length})
            </h4>
          </div>
          
          <div className="space-y-2">
            {urgentPatients.length > 0 ? (
              urgentPatients.map((patient, index) => {
                const IconComponent = getAlertIcon(patient.urgency_level);
                return (
                  <motion.div
                    key={patient.id}
                    className="p-3 rounded-lg"
                    style={{ backgroundColor: `${colors.accent}15` }}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <IconComponent className="w-4 h-4" style={{ color: colors.accent }} />
                        <div>
                          <div className="font-medium text-sm" style={{ color: colors.text }}>
                            {patient.name}
                          </div>
                          <div className="text-xs opacity-75" style={{ color: colors.text }}>
                            {patient.days_since_last} días sin seguimiento
                          </div>
                        </div>
                      </div>
                      <div 
                        className="px-2 py-1 rounded text-xs font-semibold"
                        style={{ 
                          backgroundColor: colors.accent,
                          color: 'white'
                        }}
                      >
                        {patient.urgency_level}
                      </div>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="text-center py-4" style={{ color: colors.text, opacity: 0.6 }}>
                <Heart className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No hay casos urgentes</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Estadísticas Neurales */}
        <motion.div
          className="grid grid-cols-2 gap-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="text-center p-4 rounded-lg" style={{ backgroundColor: `${colors.primary}10` }}>
            <motion.div
              className="text-2xl font-bold mb-1"
              style={{ color: colors.primary }}
              animate={{
                scale: [1, 1.1, 1]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              {data.predictive_analytics.urgency_index}
            </motion.div>
            <div className="text-xs opacity-75" style={{ color: colors.text }}>
              Índice de Urgencia
            </div>
          </div>
          
          <div className="text-center p-4 rounded-lg" style={{ backgroundColor: `${colors.secondary}10` }}>
            <motion.div
              className="text-2xl font-bold mb-1"
              style={{ color: colors.secondary }}
              animate={{
                scale: [1, 1.1, 1]
              }}
              transition={{
                duration: 2.5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              {((1 - neuralActivity) * 100).toFixed(0)}%
            </motion.div>
            <div className="text-xs opacity-75" style={{ color: colors.text }}>
              Estabilidad Neural
            </div>
          </div>
        </motion.div>
      </div>

      {/* Panel de detalles de alerta */}
      <AnimatePresence>
        {selectedAlert && (
          <motion.div
            className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedAlert(null)}
          >
            <motion.div
              className="p-6 rounded-2xl max-w-md w-full"
              style={{ backgroundColor: colors.surface }}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold" style={{ color: colors.text }}>
                  Detalle de Alerta
                </h3>
                <button
                  onClick={() => setSelectedAlert(null)}
                  className="p-1 rounded-full hover:bg-gray-200"
                >
                  <span style={{ color: colors.text }}>✕</span>
                </button>
              </div>
              
              <div className="space-y-3">
                <div>
                  <div className="text-sm font-medium" style={{ color: colors.text }}>
                    Órgano: {selectedAlert.organ}
                  </div>
                  <div className="text-sm opacity-75" style={{ color: colors.text }}>
                    Métrica: {selectedAlert.metric.name}
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs opacity-60" style={{ color: colors.text }}>
                      Valor Actual
                    </div>
                    <div className="font-semibold" style={{ color: colors.text }}>
                      {selectedAlert.metric.current_value} {selectedAlert.metric.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs opacity-60" style={{ color: colors.text }}>
                      Valor Objetivo
                    </div>
                    <div className="font-semibold" style={{ color: colors.text }}>
                      {selectedAlert.metric.target_value} {selectedAlert.metric.unit}
                    </div>
                  </div>
                </div>
                
                <div>
                  <div className="text-xs opacity-60" style={{ color: colors.text }}>
                    Tendencia
                  </div>
                  <div className="flex items-center space-x-2">
                    <TrendingUp 
                      className="w-4 h-4" 
                      style={{ 
                        color: selectedAlert.metric.trend === 'rising' 
                          ? colors.primary 
                          : selectedAlert.metric.trend === 'falling' 
                          ? colors.accent 
                          : colors.text
                      }}
                    />
                    <span className="font-semibold" style={{ color: colors.text }}>
                      {selectedAlert.metric.trend}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};