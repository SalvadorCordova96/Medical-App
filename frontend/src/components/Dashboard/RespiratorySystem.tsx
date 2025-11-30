/**
 * Sistema Respiratorio - Corazón del Dashboard Revolucionario
 * Componente que visualiza los órganos del sistema cardiovascular médico
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, 
  Brain, 
  Activity, 
  Zap,
  AlertCircle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';

import { DashboardOrganicData, SystemOrgan } from '../../services/dashboardService';

interface RespiratorySystemProps {
  data: DashboardOrganicData;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
  };
  onOrganClick?: (organId: string) => void;
}

export const RespiratorySystem: React.FC<RespiratorySystemProps> = ({
  data,
  colors,
  onOrganClick
}) => {
  const [selectedOrgan, setSelectedOrgan] = useState<string | null>(null);

  // Configuración de órganos con sus iconos
  const organConfig = {
    corazon_central: {
      icon: Heart,
      position: { x: 50, y: 50 },
      size: 120,
      label: 'Centro de Mando'
    },
    cerebro: {
      icon: Brain,
      position: { x: 80, y: 30 },
      size: 100,
      label: 'Cerebro Analítico'
    },
    pulmones: {
      icon: Activity,
      position: { x: 20, y: 70 },
      size: 100,
      label: 'Sistema Respiratorio'
    },
    sistema_nervioso: {
      icon: Zap,
      position: { x: 80, y: 70 },
      size: 100,
      label: 'Sistema Nervioso'
    }
  };

  // Obtener icono y color del órgano
  const getOrganIcon = (organKey: string) => {
    const config = organConfig[organKey as keyof typeof organConfig];
    return config?.icon || Heart;
  };

  const getHealthIcon = (health: string) => {
    switch (health) {
      case 'excellent': return CheckCircle;
      case 'good': return CheckCircle;
      case 'concerning': return AlertCircle;
      case 'critical': return AlertCircle;
      default: return Minus;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'rising': return TrendingUp;
      case 'falling': return TrendingDown;
      default: return Minus;
    }
  };

  // Calcular ritmo cardíaco del órgano
  const getPulseRate = (organ: SystemOrgan) => {
    const baseRate = organ.pulse_rate;
    const activityMultiplier = 1 + organ.activity_level * 0.5;
    return baseRate * activityMultiplier;
  };

  // Manejar clic en órgano
  const handleOrganClick = (organKey: string) => {
    setSelectedOrgan(selectedOrgan === organKey ? null : organKey);
    onOrganClick?.(organKey);
  };

  return (
    <div className="relative w-full h-96 rounded-3xl overflow-hidden"
         style={{ backgroundColor: colors.surface }}>
      
      {/* Título del Sistema */}
      <motion.div 
        className="absolute top-6 left-6 z-10"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 className="text-2xl font-bold mb-2" style={{ color: colors.text }}>
          Sistema Cardiovascular Médico
        </h2>
        <p className="text-sm opacity-75" style={{ color: colors.text }}>
          Órganos que pulsan en armonía • Salud: {data.predictive_analytics.system_health_score.toFixed(1)}%
        </p>
      </motion.div>

      {/* Conexiones entre órganos */}
      <svg className="absolute inset-0 w-full h-full" style={{ zIndex: 1 }}>
        {Object.entries(data.organic_system).map(([organKey, organ]) => 
          organ.connections.map(connectionKey => {
            const connection = organConfig[connectionKey as keyof typeof organConfig];
            const current = organConfig[organKey as keyof typeof organConfig];
            
            if (!connection || !current) return null;

            const pulseRate = getPulseRate(organ);
            const intensity = organ.activity_level;
            
            return (
              <motion.line
                key={`${organKey}-${connectionKey}`}
                x1={`${current.position.x}%`}
                y1={`${current.position.y}%`}
                x2={`${connection.position.x}%`}
                y2={`${connection.position.y}%`}
                stroke={colors.primary}
                strokeWidth={2 + intensity * 4}
                opacity={0.6}
                strokeDasharray="5,5"
                animate={{
                  strokeDashoffset: [0, -10],
                  opacity: [0.6, 0.8, 0.6]
                }}
                transition={{
                  strokeDashoffset: {
                    duration: 2 / (pulseRate / 60),
                    repeat: Infinity,
                    ease: "linear"
                  },
                  opacity: {
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }
                }}
              />
            );
          })
        )}
      </svg>

      {/* Órganos del sistema */}
      {Object.entries(data.organic_system).map(([organKey, organ]) => {
        const config = organConfig[organKey as keyof typeof organConfig];
        const IconComponent = getOrganIcon(organKey);
        const HealthIcon = getHealthIcon(organ.health);
        const pulseRate = getPulseRate(organ);

        if (!config) return null;

        return (
          <motion.div
            key={organKey}
            className="absolute cursor-pointer"
            style={{
              left: `${config.position.x}%`,
              top: `${config.position.y}%`,
              transform: 'translate(-50%, -50%)',
              zIndex: 10
            }}
            onClick={() => handleOrganClick(organKey)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            {/* Pulso orgánico */}
            <motion.div
              className="absolute inset-0 rounded-full"
              style={{
                backgroundColor: colors.primary,
                opacity: 0.2
              }}
              animate={{
                scale: [1, 1.5, 1],
                opacity: [0.2, 0, 0.2]
              }}
              transition={{
                duration: 60 / pulseRate,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            />

            {/* Órgano principal */}
            <motion.div
              className="relative w-20 h-20 rounded-full flex items-center justify-center shadow-lg"
              style={{
                backgroundColor: colors.surface,
                border: `3px solid ${colors.primary}`,
                boxShadow: `0 0 20px ${colors.primary}40`
              }}
              animate={{
                scale: [1, 1 + organ.activity_level * 0.1, 1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <IconComponent 
                className="w-8 h-8" 
                style={{ color: colors.primary }}
              />

              {/* Indicador de salud */}
              <motion.div
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center"
                style={{ backgroundColor: colors.surface }}
                animate={{
                  scale: [1, 1.2, 1]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                <HealthIcon 
                  className="w-4 h-4" 
                  style={{ 
                    color: organ.health === 'excellent' || organ.health === 'good' 
                      ? colors.primary 
                      : organ.health === 'concerning' 
                      ? colors.accent 
                      : colors.secondary
                  }}
                />
              </motion.div>

              {/* Ritmo cardíaco */}
              <motion.div
                className="absolute -bottom-6 left-1/2 transform -translate-x-1/2"
                style={{ 
                  fontSize: '10px',
                  color: colors.text,
                  opacity: 0.7
                }}
              >
                {pulseRate.toFixed(0)} BPM
              </motion.div>
            </motion.div>

            {/* Etiqueta del órgano */}
            <motion.div
              className="absolute top-full mt-2 left-1/2 transform -translate-x-1/2 text-center"
              style={{ minWidth: '120px' }}
            >
              <div className="text-xs font-semibold" style={{ color: colors.text }}>
                {config.label}
              </div>
              <div className="text-xs opacity-60" style={{ color: colors.text }}>
                {organ.capacity.toFixed(0)}% capacidad
              </div>
            </motion.div>
          </motion.div>
        );
      })}

      {/* Panel de detalles del órgano seleccionado */}
      <AnimatePresence>
        {selectedOrgan && (
          <motion.div
            className="absolute bottom-6 left-6 right-6 p-6 rounded-2xl shadow-xl"
            style={{ backgroundColor: colors.background }}
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            layout
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold" style={{ color: colors.text }}>
                {organConfig[selectedOrgan as keyof typeof organConfig]?.label}
              </h3>
              <motion.button
                onClick={() => setSelectedOrgan(null)}
                className="p-1 rounded-full hover:bg-gray-200"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                <span style={{ color: colors.text }}>✕</span>
              </motion.button>
            </div>

            {data.organic_system[selectedOrgan] && (
              <div className="grid grid-cols-2 gap-4">
                {data.organic_system[selectedOrgan].metrics.map((metric, index) => {
                  const TrendIcon = getTrendIcon(metric.trend);
                  
                  return (
                    <motion.div
                      key={index}
                      className="flex items-center justify-between p-3 rounded-lg"
                      style={{ backgroundColor: colors.surface }}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <div>
                        <div className="text-sm font-medium" style={{ color: colors.text }}>
                          {metric.name}
                        </div>
                        <div className="text-xs opacity-60" style={{ color: colors.text }}>
                          {metric.current_value.toFixed(1)} {metric.unit}
                          {metric.current_value !== metric.target_value && (
                            <span> / {metric.target_value} {metric.unit}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <TrendIcon 
                          className="w-4 h-4" 
                          style={{ 
                            color: metric.trend === 'rising' 
                              ? colors.primary 
                              : metric.trend === 'falling' 
                              ? colors.accent 
                              : colors.text
                          }}
                        />
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ 
                            backgroundColor: metric.urgency === 'critical' 
                              ? colors.secondary 
                              : metric.urgency === 'warning' 
                              ? colors.accent 
                              : colors.primary
                          }}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Conexiones del órgano */}
            <div className="mt-4">
              <div className="text-sm font-medium mb-2" style={{ color: colors.text }}>
                Conexiones:
              </div>
              <div className="flex flex-wrap gap-2">
                {data.organic_system[selectedOrgan].connections.map(connection => (
                  <motion.span
                    key={connection}
                    className="px-3 py-1 rounded-full text-xs"
                    style={{ 
                      backgroundColor: `${colors.primary}20`,
                      color: colors.text
                    }}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ scale: 1.05 }}
                  >
                    {organConfig[connection as keyof typeof organConfig]?.label || connection}
                  </motion.span>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Indicadores de saturación */}
      <div className="absolute top-6 right-6">
        <div className="flex flex-col space-y-2">
          {Object.entries(data.organic_system).map(([organKey, organ]) => (
            <motion.div
              key={organKey}
              className="flex items-center space-x-2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <div 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: colors.primary }}
              />
              <div className="text-xs" style={{ color: colors.text }}>
                {organ.capacity.toFixed(0)}%
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Flujo de datos en tiempo real */}
      <motion.div
        className="absolute bottom-6 right-6 px-4 py-2 rounded-full"
        style={{ backgroundColor: `${colors.primary}20` }}
        animate={{
          opacity: [0.5, 1, 0.5]
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      >
        <div className="flex items-center space-x-2">
          <motion.div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: colors.primary }}
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.5, 1, 0.5]
            }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          <span className="text-xs font-medium" style={{ color: colors.text }}>
            Flujo Activo
          </span>
        </div>
      </motion.div>
    </div>
  );
};