/**
 * Dashboard Integration Component - Punto de Integración
 * Componente que integra el Dashboard Revolucionario con el sistema de navegación
 */

import React from 'react';
import { DashboardRevolutionary } from './DashboardRevolutionary';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, 
  Zap, 
  Heart,
  Brain,
  Activity,
  TrendingUp,
  Users,
  Settings
} from 'lucide-react';

interface DashboardIntegrationProps {
  onPatientClick?: (patientId: number) => void;
  onOrganClick?: (organId: string) => void;
  className?: string;
}

export const DashboardIntegration: React.FC<DashboardIntegrationProps> = ({
  onPatientClick,
  onOrganClick,
  className = ''
}) => {
  
  // Manejar evento de clic en paciente
  const handlePatientClick = (patientId: number) => {
    console.log('🎯 Dashboard: Paciente clickeado:', patientId);
    onPatientClick?.(patientId);
    
    // Aquí puedes agregar lógica para navegar al paciente
    // Por ejemplo: abrir modal de detalles, navegar a página del paciente, etc.
  };

  // Manejar evento de clic en órgano
  const handleOrganClick = (organId: string) => {
    console.log('🫀 Dashboard: Órgano clickeado:', organId);
    onOrganClick?.(organId);
    
    // Aquí puedes agregar lógica para mostrar detalles del órgano
    // Por ejemplo: abrir panel de información detallada, estadísticas específicas, etc.
  };

  // Ejemplo de integración con el sistema de navegación
  const navigateToPatientDetails = (patientId: number) => {
    // Lógica de navegación a detalles del paciente
    window.history.pushState({}, '', `/patients/${patientId}`);
  };

  // Ejemplo de integración con sistema de alertas
  const triggerSystemAlert = (organId: string) => {
    // Lógica para activar alertas específicas del sistema
    console.log(`🚨 Alerta del sistema activada para: ${organId}`);
  };

  return (
    <div className={`dashboard-integration ${className}`}>
      
      {/* Header de navegación del dashboard */}
      <motion.div 
        className="mb-6 p-6 rounded-2xl"
        style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)' }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <motion.div
              animate={{
                rotate: [0, 360],
                scale: [1, 1.1, 1]
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <LayoutDashboard className="w-8 h-8" style={{ color: '#10B981' }} />
            </motion.div>
            <div>
              <h2 className="text-2xl font-bold" style={{ color: '#1F2937' }}>
                Dashboard Revolucionario
              </h2>
              <p className="text-sm opacity-75" style={{ color: '#6B7280' }}>
                Sistema cardiovascular médico orgánico que evoluciona en tiempo real
              </p>
            </div>
          </div>
          
          {/* Indicadores de estado del sistema */}
          <div className="flex items-center space-x-6">
            <div className="text-center">
              <motion.div
                className="text-2xl font-bold"
                style={{ color: '#10B981' }}
                animate={{
                  scale: [1, 1.05, 1]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                🫀
              </motion.div>
              <div className="text-xs opacity-75" style={{ color: '#6B7280' }}>
                Corazón Activo
              </div>
            </div>
            
            <div className="text-center">
              <motion.div
                className="text-2xl font-bold"
                style={{ color: '#3B82F6' }}
                animate={{
                  scale: [1, 1.05, 1]
                }}
                transition={{
                  duration: 2.5,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                🧠
              </motion.div>
              <div className="text-xs opacity-75" style={{ color: '#6B7280' }}>
                Cerebro Analítico
              </div>
            </div>
            
            <div className="text-center">
              <motion.div
                className="text-2xl font-bold"
                style={{ color: '#F59E0B' }}
                animate={{
                  scale: [1, 1.05, 1]
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                ⚡
              </motion.div>
              <div className="text-xs opacity-75" style={{ color: '#6B7280' }}>
                Sistema Nervioso
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Componente principal del dashboard */}
      <DashboardRevolutionary
        onPatientClick={(patientId) => {
          handlePatientClick(patientId);
          navigateToPatientDetails(patientId);
        }}
        onOrganClick={(organId) => {
          handleOrganClick(organId);
          triggerSystemAlert(organId);
        }}
        theme="organic"
      />

      {/* Panel de información adicional */}
      <motion.div 
        className="mt-6 p-6 rounded-2xl"
        style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <h3 className="text-lg font-bold mb-4" style={{ color: '#1F2937' }}>
          Características Revolucionarias
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex items-center space-x-3">
            <Heart className="w-5 h-5 text-red-500" />
            <span className="text-sm" style={{ color: '#374151' }}>
              Sistema cardiovascular que pulsa
            </span>
          </div>
          
          <div className="flex items-center space-x-3">
            <Brain className="w-5 h-5 text-blue-500" />
            <span className="text-sm" style={{ color: '#374151' }}>
              IA que aprende y predice
            </span>
          </div>
          
          <div className="flex items-center space-x-3">
            <Activity className="w-5 h-5 text-green-500" />
            <span className="text-sm" style={{ color: '#374151' }}>
              Datos que fluyen como energía
            </span>
          </div>
          
          <div className="flex items-center space-x-3">
            <Users className="w-5 h-5 text-purple-500" />
            <span className="text-sm" style={{ color: '#374151' }}>
              Nodos de pacientes interconectados
            </span>
          </div>
        </div>
      </motion.div>

      {/* Controles de configuración avanzada */}
      <motion.div 
        className="mt-6 p-4 rounded-xl border"
        style={{ borderColor: 'rgba(107, 114, 128, 0.2)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Settings className="w-5 h-5" style={{ color: '#6B7280' }} />
            <span className="text-sm font-medium" style={{ color: '#374151' }}>
              Configuración del Sistema Orgánico
            </span>
          </div>
          
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2 text-sm">
              <input type="checkbox" className="rounded" defaultChecked />
              <span style={{ color: '#374151' }}>Respiración automática</span>
            </label>
            
            <label className="flex items-center space-x-2 text-sm">
              <input type="checkbox" className="rounded" defaultChecked />
              <span style={{ color: '#374151' }}>Actualizaciones en tiempo real</span>
            </label>
            
            <label className="flex items-center space-x-2 text-sm">
              <input type="checkbox" className="rounded" defaultChecked />
              <span style={{ color: '#374151' }}>Predicciones IA</span>
            </label>
          </div>
        </div>
      </motion.div>

      {/* Footer informativo */}
      <motion.div 
        className="mt-6 text-center p-4 rounded-xl"
        style={{ backgroundColor: 'rgba(16, 185, 129, 0.05)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
      >
        <p className="text-sm" style={{ color: '#6B7280' }}>
          🚀 <strong>Dashboard Revolucionario:</strong> Un ecosistema médico orgánico que evoluciona contigo
          • Implementado con React, Framer Motion y IA avanzada
          • Integrado con LangGraph y PostgreSQL
        </p>
      </motion.div>
    </div>
  );
};

export default DashboardIntegration;