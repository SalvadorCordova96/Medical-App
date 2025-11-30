/**
 * Dashboard Revolucionario - Sistema Cardiovascular Médico
 * Componente principal que implementa el dashboard orgánico que "respira"
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, 
  Brain, 
  Activity, 
  AlertTriangle, 
  Users, 
  TrendingUp,
  Zap,
  Eye,
  Sparkles
} from 'lucide-react';

import { dashboardService, DashboardOrganicData } from '../../services/dashboardService';
import { OrganicDashboardEngine } from './OrganicDashboardEngine';
import { RespiratorySystem } from './RespiratorySystem';
import { PatientNodes } from './PatientNodes';
import { NervousSystem } from './NervousSystem';

interface DashboardRevolutionaryProps {
  className?: string;
  onOrganClick?: (organId: string) => void;
  onPatientNodeClick?: (patientId: number) => void;
  theme?: 'light' | 'dark' | 'organic';
}

export const DashboardRevolutionary: React.FC<DashboardRevolutionaryProps> = ({
  className = '',
  onOrganClick,
  onPatientNodeClick,
  theme = 'organic'
}) => {
  // Estado del dashboard orgánico
  const [dashboardData, setDashboardData] = useState<DashboardOrganicData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedView, setSelectedView] = useState<'overview' | 'patients' | 'analytics'>('overview');
  const [systemRespiration, setSystemRespiration] = useState(1.0);
  const [realTimeUpdate, setRealTimeUpdate] = useState(0);

  // Cargar datos iniciales del dashboard
  const loadDashboardData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const data = await dashboardService.getOrganicDashboard();
      setDashboardData(data);
      
      // Calcular respiración del sistema basada en actividad
      const activityLevel = Object.values(data.organic_system).reduce(
        (sum, organ) => sum + organ.activity_level, 0
      ) / Object.values(data.organic_system).length;
      
      setSystemRespiration(activityLevel);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
      console.error('Error loading dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Efecto para cargar datos iniciales
  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Efecto para actualizaciones en tiempo real
  useEffect(() => {
    const handleRealTimeUpdate = (data: DashboardOrganicData) => {
      setDashboardData(data);
      setRealTimeUpdate(prev => prev + 1);
    };

    dashboardService.startRealTimeUpdates(handleRealTimeUpdate);

    return () => {
      dashboardService.stopRealTimeUpdates();
    };
  }, []);

  // Manejar clic en órganos
  const handleOrganClick = (organId: string) => {
    const organ = dashboardData?.organic_system[organId];
    if (organ) {
      onOrganClick?.(organId);
      
      // Actualizar respiración basada en interacción
      const newRespiration = Math.min(1.5, systemRespiration * 1.1);
      setSystemRespiration(newRespiration);
      
      // Restaurar respiración gradualmente
      setTimeout(() => setSystemRespiration(1.0), 3000);
    }
  };

  // Calcular color temático basado en salud del sistema
  const getThemeColors = () => {
    if (!dashboardData) return {
      primary: '#10B981',
      secondary: '#3B82F6', 
      accent: '#F59E0B',
      background: '#F8FAFC',
      surface: '#FFFFFF',
      text: '#1F2937'
    };

    const healthScore = dashboardData.predictive_analytics.system_health_score;
    const emotion = dashboardData.organic_insights.system_emotion;

    if (emotion === 'stressed') {
      return {
        primary: '#EF4444',
        secondary: '#F59E0B',
        accent: '#DC2626', 
        background: '#FEF2F2',
        surface: '#FFFFFF',
        text: '#1F2937'
      };
    } else if (emotion === 'focused') {
      return {
        primary: '#3B82F6',
        secondary: '#6366F1',
        accent: '#F59E0B',
        background: '#EFF6FF', 
        surface: '#FFFFFF',
        text: '#1F2937'
      };
    } else {
      return {
        primary: '#10B981',
        secondary: '#059669',
        accent: '#3B82F6',
        background: '#F0FDF4',
        surface: '#FFFFFF', 
        text: '#1F2937'
      };
    }
  };

  const colors = getThemeColors();

  // Componente de loading orgánico
  const OrganicLoading = () => (
    <motion.div 
      className="flex items-center justify-center h-96"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <motion.div
        className="relative"
        animate={{
          scale: [1, 1.2, 1],
          rotate: [0, 360]
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      >
        <Heart className="w-16 h-16" style={{ color: colors.primary }} />
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ border: `2px solid ${colors.primary}`, opacity: 0.3 }}
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.3, 0, 0.3]
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      </motion.div>
    </motion.div>
  );

  // Componente de error orgánico
  const OrganicError = ({ message }: { message: string }) => (
    <motion.div 
      className="flex items-center justify-center h-96 bg-red-50 rounded-2xl"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="text-center">
        <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-red-700 mb-2">Sistema en Recuperación</h3>
        <p className="text-red-600">{message}</p>
        <motion.button
          onClick={loadDashboardData}
          className="mt-4 px-6 py-2 bg-red-500 text-white rounded-full hover:bg-red-600"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Reanimar Sistema
        </motion.button>
      </div>
    </motion.div>
  );

  if (isLoading) {
    return (
      <div className={`dashboard-revolutionary ${className}`}>
        <OrganicLoading />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`dashboard-revolutionary ${className}`}>
        <OrganicError message={error} />
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className={`dashboard-revolutionary ${className}`}>
        <div className="text-center text-gray-500">
          No hay datos del sistema orgánico disponibles
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`dashboard-revolutionary min-h-screen ${className}`}
      style={{ 
        background: `linear-gradient(135deg, ${colors.background} 0%, ${colors.surface} 100%)`,
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      {/* Motor de animaciones orgánicas */}
      <OrganicDashboardEngine 
        data={dashboardData}
        respiration={systemRespiration}
        theme={theme}
        colors={colors}
      />

      {/* Header del Dashboard */}
      <motion.header 
        className="p-6 mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ backgroundColor: colors.surface }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2" style={{ color: colors.text }}>
              {dashboardData.dashboard_narrative.title}
            </h1>
            <p className="text-lg opacity-75" style={{ color: colors.text }}>
              {dashboardData.dashboard_narrative.subtitle}
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <motion.div
              className="flex items-center space-x-2 px-4 py-2 rounded-full"
              style={{ backgroundColor: `${colors.primary}20` }}
              animate={{
                scale: [1, 1.05, 1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <div 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: colors.primary }}
              />
              <span className="font-semibold" style={{ color: colors.text }}>
                {dashboardData.predictive_analytics.system_health_score.toFixed(1)}%
              </span>
              <span className="text-sm opacity-75">Salud del Sistema</span>
            </motion.div>
            
            <div className="flex items-center space-x-2">
              <motion.button
                onClick={() => setSelectedView('overview')}
                className={`p-2 rounded-full transition-all ${
                  selectedView === 'overview' ? 'shadow-lg' : 'opacity-60'
                }`}
                style={{ 
                  backgroundColor: selectedView === 'overview' ? colors.primary : 'transparent',
                  color: selectedView === 'overview' ? 'white' : colors.text
                }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                <Eye className="w-5 h-5" />
              </motion.button>
              
              <motion.button
                onClick={() => setSelectedView('patients')}
                className={`p-2 rounded-full transition-all ${
                  selectedView === 'patients' ? 'shadow-lg' : 'opacity-60'
                }`}
                style={{ 
                  backgroundColor: selectedView === 'patients' ? colors.secondary : 'transparent',
                  color: selectedView === 'patients' ? 'white' : colors.text
                }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                <Users className="w-5 h-5" />
              </motion.button>
              
              <motion.button
                onClick={() => setSelectedView('analytics')}
                className={`p-2 rounded-full transition-all ${
                  selectedView === 'analytics' ? 'shadow-lg' : 'opacity-60'
                }`}
                style={{ 
                  backgroundColor: selectedView === 'analytics' ? colors.accent : 'transparent',
                  color: selectedView === 'analytics' ? 'white' : colors.text
                }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                <TrendingUp className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Sistema Respiratorio Central */}
      <div className="px-6 mb-8">
        <RespiratorySystem 
          data={dashboardData}
          colors={colors}
          onOrganClick={handleOrganClick}
        />
      </div>

      {/* Contenido Principal */}
      <div className="px-6">
        <AnimatePresence mode="wait">
          {selectedView === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8"
            >
              {/* Sistema Nervioso - Alertas */}
              <NervousSystem 
                data={dashboardData}
                colors={colors}
                className="h-96"
              />
              
              {/* Nodos de Pacientes */}
              <PatientNodes 
                data={dashboardData}
                colors={colors}
                onPatientClick={onPatientNodeClick}
                className="h-96"
              />
            </motion.div>
          )}

          {selectedView === 'patients' && (
            <motion.div
              key="patients"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <PatientNodes 
                data={dashboardData}
                colors={colors}
                onPatientClick={onPatientNodeClick}
                expanded={true}
                className="h-[600px]"
              />
            </motion.div>
          )}

          {selectedView === 'analytics' && (
            <motion.div
              key="analytics"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {/* Predicciones */}
              {dashboardData.organic_insights.predicted_events.map((event, index) => (
                <motion.div
                  key={index}
                  className="p-6 rounded-2xl shadow-lg"
                  style={{ backgroundColor: colors.surface }}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="flex items-center mb-4">
                    <Sparkles className="w-6 h-6 mr-2" style={{ color: colors.accent }} />
                    <h3 className="font-bold text-lg" style={{ color: colors.text }}>
                      Predicción
                    </h3>
                  </div>
                  <p style={{ color: colors.text }}>{event.message}</p>
                </motion.div>
              ))}
              
              {/* Sugerencias */}
              {dashboardData.organic_insights.optimization_suggestions.map((suggestion, index) => (
                <motion.div
                  key={index}
                  className="p-6 rounded-2xl shadow-lg"
                  style={{ backgroundColor: colors.surface }}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="flex items-center mb-4">
                    <Zap className="w-6 h-6 mr-2" style={{ color: colors.secondary }} />
                    <h3 className="font-bold text-lg" style={{ color: colors.text }}>
                      Optimización
                    </h3>
                  </div>
                  <p style={{ color: colors.text }}>{suggestion.message}</p>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Narrativa del Sistema */}
      <motion.div 
        className="mx-6 mt-8 p-6 rounded-2xl"
        style={{ backgroundColor: `${colors.primary}10` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <div className="flex items-center mb-4">
          <Activity className="w-6 h-6 mr-2" style={{ color: colors.primary }} />
          <h3 className="font-bold text-lg" style={{ color: colors.text }}>
            Narrativa del Sistema
          </h3>
        </div>
        <p className="text-base leading-relaxed" style={{ color: colors.text }}>
          {dashboardData.organic_insights.narrative_flow}
        </p>
      </motion.div>

      {/* Footer con métricas en tiempo real */}
      <motion.footer 
        className="p-6 mt-8 border-t"
        style={{ borderColor: `${colors.primary}20` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
      >
        <div className="flex items-center justify-between text-sm opacity-75" style={{ color: colors.text }}>
          <div>
            Última actualización: {new Date(dashboardData.predictive_analytics.system_health_score * 1000).toLocaleTimeString()}
          </div>
          <div className="flex items-center space-x-4">
            <span>💓 Respiración: {systemRespiration.toFixed(2)}x</span>
            <span>⚡ Updates: {realTimeUpdate}</span>
            <span>🧠 IA Activa</span>
          </div>
        </div>
      </motion.footer>
    </div>
  );
};

export default DashboardRevolutionary;