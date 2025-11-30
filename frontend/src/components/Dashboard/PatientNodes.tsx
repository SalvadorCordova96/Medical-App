/**
 * Nodos de Pacientes - Ecosistema de Pacientes Orgánicos
 * Componente que visualiza los pacientes como nodos pulsantes en el ecosistema médico
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  Heart, 
  AlertTriangle, 
  Clock,
  User,
  Activity,
  TrendingUp,
  Zap,
  Eye,
  Filter,
  Search
} from 'lucide-react';

import { DashboardOrganicData } from '../../services/dashboardService';

interface PatientNode {
  id: number;
  name: string;
  urgency_level: 'critical' | 'high' | 'normal' | 'low';
  days_since_last: number;
  specialty?: string;
  pulse_rate: number;
  activity_level: number;
  x: number;
  y: number;
  connections: number[];
  status: 'active' | 'scheduled' | 'completed' | 'urgent';
}

interface PatientNodesProps {
  data: DashboardOrganicData;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
  };
  onPatientClick?: (patientId: number) => void;
  expanded?: boolean;
  className?: string;
}

export const PatientNodes: React.FC<PatientNodesProps> = ({
  data,
  colors,
  onPatientClick,
  expanded = false,
  className = ''
}) => {
  const [patients, setPatients] = useState<PatientNode[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientNode | null>(null);
  const [filterUrgency, setFilterUrgency] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [layoutMode, setLayoutMode] = useState<'organic' | 'grid' | 'cluster'>('organic');
  const svgRef = useRef<SVGSVGElement>(null);

  // Generar nodos de pacientes basados en datos reales
  useEffect(() => {
    const generatePatientNodes = () => {
      const urgentPatients = data.real_time_data.urgent_patients;
      const professionalActivity = data.real_time_data.professional_activity;
      
      // Combinar pacientes urgentes con algunos pacientes regulares simulados
      const allPatients: PatientNode[] = [
        ...urgentPatients.map((patient, index) => ({
          id: patient.id,
          name: patient.name,
          urgency_level: patient.urgency_level === 'critical' ? 'critical' : 'high',
          days_since_last: patient.days_since_last,
          pulse_rate: 60 + Math.random() * 40 + (patient.urgency_level === 'critical' ? 20 : 0),
          activity_level: 0.8 + Math.random() * 0.2,
          x: 0,
          y: 0,
          connections: [],
          status: patient.urgency_level === 'critical' ? 'urgent' : 'active'
        })),
        
        // Generar algunos pacientes adicionales para el ecosistema
        ...Array.from({ length: 12 }, (_, i) => ({
          id: 1000 + i,
          name: `Paciente ${String.fromCharCode(65 + i)}`,
          urgency_level: ['low', 'normal', 'normal', 'normal'][Math.floor(Math.random() * 4)] as any,
          days_since_last: Math.floor(Math.random() * 30),
          pulse_rate: 60 + Math.random() * 30,
          activity_level: 0.3 + Math.random() * 0.4,
          x: 0,
          y: 0,
          connections: [],
          status: ['active', 'scheduled', 'completed'][Math.floor(Math.random() * 3)] as any
        }))
      ];

      // Asignar posiciones basadas en el modo de layout
      assignLayoutPositions(allPatients, layoutMode);
      
      setPatients(allPatients);
    };

    generatePatientNodes();
  }, [data, layoutMode]);

  // Asignar posiciones según el modo de layout
  const assignLayoutPositions = (patientList: PatientNode[], mode: string) => {
    switch (mode) {
      case 'grid':
        const cols = Math.ceil(Math.sqrt(patientList.length));
        patientList.forEach((patient, index) => {
          patient.x = (index % cols) * (100 / cols) + (100 / cols / 2);
          patient.y = Math.floor(index / cols) * (100 / Math.ceil(patientList.length / cols)) + 5;
        });
        break;
        
      case 'cluster':
        const clusters = Math.min(4, Math.ceil(patientList.length / 4));
        patientList.forEach((patient, index) => {
          const cluster = Math.floor(index / (patientList.length / clusters));
          const clusterCenterX = 25 + (cluster % 2) * 50;
          const clusterCenterY = 25 + Math.floor(cluster / 2) * 50;
          const angle = (index % (patientList.length / clusters)) * (2 * Math.PI / (patientList.length / clusters));
          const radius = 15;
          
          patient.x = clusterCenterX + Math.cos(angle) * radius;
          patient.y = clusterCenterY + Math.sin(angle) * radius;
        });
        break;
        
      default: // organic
        patientList.forEach((patient, index) => {
          const angle = (index / patientList.length) * Math.PI * 2;
          const radius = 20 + Math.random() * 30;
          const centerX = 50;
          const centerY = 50;
          
          // Añadir algo de aleatoriedad para simular movimiento orgánico
          patient.x = centerX + Math.cos(angle) * radius + (Math.random() - 0.5) * 20;
          patient.y = centerY + Math.sin(angle) * radius + (Math.random() - 0.5) * 20;
        });
    }
  };

  // Filtrar pacientes
  const filteredPatients = patients.filter(patient => {
    const matchesUrgency = filterUrgency === 'all' || patient.urgency_level === filterUrgency;
    const matchesSearch = patient.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesUrgency && matchesSearch;
  });

  // Obtener color y tamaño del nodo basado en urgencia
  const getNodeStyle = (patient: PatientNode) => {
    let color, size, opacity;
    
    switch (patient.urgency_level) {
      case 'critical':
        color = colors.secondary;
        size = 8;
        opacity = 1;
        break;
      case 'high':
        color = colors.accent;
        size = 6;
        opacity = 0.9;
        break;
      case 'normal':
        color = colors.primary;
        size = 4;
        opacity = 0.7;
        break;
      default:
        color = '#6B7280';
        size = 3;
        opacity = 0.5;
    }
    
    return { color, size, opacity };
  };

  // Obtener icono del estado del paciente
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'urgent': return AlertTriangle;
      case 'active': return Heart;
      case 'scheduled': return Clock;
      case 'completed': return TrendingUp;
      default: return User;
    }
  };

  // Manejar clic en paciente
  const handlePatientClick = (patient: PatientNode) => {
    setSelectedPatient(selectedPatient?.id === patient.id ? null : patient);
    onPatientClick?.(patient.id);
  };

  // Estadísticas del ecosistema
  const ecosystemStats = {
    total: patients.length,
    critical: patients.filter(p => p.urgency_level === 'critical').length,
    high: patients.filter(p => p.urgency_level === 'high').length,
    active: patients.filter(p => p.status === 'active').length
  };

  return (
    <div 
      className={`relative rounded-2xl overflow-hidden ${className}`}
      style={{ backgroundColor: colors.surface }}
    >
      {/* Header del Ecosistema */}
      <motion.div 
        className="p-6 border-b"
        style={{ borderColor: `${colors.primary}20` }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <motion.div
              animate={{
                scale: [1, 1.2, 1],
                rotate: [0, 5, -5, 0]
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <Users className="w-8 h-8" style={{ color: colors.primary }} />
            </motion.div>
            <div>
              <h3 className="text-xl font-bold" style={{ color: colors.text }}>
                Ecosistema de Pacientes
              </h3>
              <p className="text-sm opacity-75" style={{ color: colors.text }}>
                {filteredPatients.length} pacientes en la red
              </p>
            </div>
          </div>

          {/* Controles de Layout */}
          <div className="flex items-center space-x-2">
            {(['organic', 'grid', 'cluster'] as const).map(mode => (
              <motion.button
                key={mode}
                onClick={() => {
                  setLayoutMode(mode);
                  assignLayoutPositions(patients, mode);
                }}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  layoutMode === mode ? 'shadow-lg' : 'opacity-60'
                }`}
                style={{ 
                  backgroundColor: layoutMode === mode ? colors.primary : 'transparent',
                  color: layoutMode === mode ? 'white' : colors.text
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {mode}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Filtros y Búsqueda */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4" style={{ color: colors.text }} />
            <select
              value={filterUrgency}
              onChange={(e) => setFilterUrgency(e.target.value)}
              className="text-sm px-3 py-1 rounded-full border-0"
              style={{ backgroundColor: colors.background, color: colors.text }}
            >
              <option value="all">Todas las urgencias</option>
              <option value="critical">Críticas</option>
              <option value="high">Altas</option>
              <option value="normal">Normales</option>
              <option value="low">Bajas</option>
            </select>
          </div>

          <div className="flex items-center space-x-2 flex-1 max-w-xs">
            <Search className="w-4 h-4" style={{ color: colors.text }} />
            <input
              type="text"
              placeholder="Buscar paciente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 text-sm px-3 py-1 rounded-full border-0 outline-none"
              style={{ backgroundColor: colors.background, color: colors.text }}
            />
          </div>
        </div>
      </motion.div>

      {/* Vista Principal del Ecosistema */}
      <div className="relative" style={{ height: expanded ? '500px' : '300px' }}>
        {/* SVG de conexiones y nodos */}
        <svg
          ref={svgRef}
          className="absolute inset-0 w-full h-full"
          style={{ background: `radial-gradient(ellipse at center, ${colors.background}40 0%, transparent 70%)` }}
        >
          {/* Conexiones entre nodos */}
          {filteredPatients.map((patient, index) => {
            const nearbyPatients = filteredPatients.filter((p, i) => 
              i !== index && 
              Math.sqrt(Math.pow(p.x - patient.x, 2) + Math.pow(p.y - patient.y, 2)) < 20
            );
            
            return nearbyPatients.map(nearbyPatient => (
              <motion.line
                key={`${patient.id}-${nearbyPatient.id}`}
                x1={`${patient.x}%`}
                y1={`${patient.y}%`}
                x2={`${nearbyPatient.x}%`}
                y2={`${nearbyPatient.y}%`}
                stroke={colors.primary}
                strokeWidth="1"
                strokeOpacity="0.2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1, delay: index * 0.1 }}
              />
            ));
          })}

          {/* Nodos de pacientes */}
          {filteredPatients.map((patient, index) => {
            const { color, size, opacity } = getNodeStyle(patient);
            const StatusIcon = getStatusIcon(patient.status);
            
            return (
              <motion.g key={patient.id}>
                {/* Pulso del nodo */}
                <motion.circle
                  cx={`${patient.x}%`}
                  cy={`${patient.y}%`}
                  r={size * 2}
                  fill="none"
                  stroke={color}
                  strokeWidth="2"
                  strokeOpacity="0.3"
                  animate={{
                    r: [size * 1.5, size * 2.5, size * 1.5],
                    opacity: [0.3, 0.6, 0.3]
                  }}
                  transition={{
                    duration: 2 / (patient.pulse_rate / 60),
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: index * 0.1
                  }}
                />
                
                {/* Nodo principal */}
                <motion.circle
                  cx={`${patient.x}%`}
                  cy={`${patient.y}%`}
                  r={size}
                  fill={color}
                  stroke={colors.surface}
                  strokeWidth="2"
                  opacity={opacity}
                  className="cursor-pointer"
                  onClick={() => handlePatientClick(patient)}
                  whileHover={{ scale: 1.3 }}
                  whileTap={{ scale: 0.9 }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                />
                
                {/* Indicador de estado */}
                <motion.circle
                  cx={`${patient.x + size * 0.6}%`}
                  cy={`${patient.y - size * 0.6}%`}
                  r="3"
                  fill={patient.status === 'urgent' ? colors.secondary : patient.status === 'active' ? colors.primary : colors.accent}
                  animate={{
                    scale: [1, 1.3, 1],
                    opacity: [0.7, 1, 0.7]
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                />
              </motion.g>
            );
          })}
        </svg>

        {/* Información emergente del paciente seleccionado */}
        <AnimatePresence>
          {selectedPatient && (
            <motion.div
              className="absolute top-4 left-4 p-4 rounded-2xl shadow-xl max-w-xs z-10"
              style={{ backgroundColor: colors.surface }}
              initial={{ opacity: 0, scale: 0.8, x: -20 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.8, x: -20 }}
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-bold" style={{ color: colors.text }}>
                  {selectedPatient.name}
                </h4>
                <button
                  onClick={() => setSelectedPatient(null)}
                  className="p-1 rounded-full hover:bg-gray-200"
                >
                  <span style={{ color: colors.text }}>✕</span>
                </button>
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span style={{ color: colors.text, opacity: 0.7 }}>Urgencia:</span>
                  <span 
                    className="px-2 py-1 rounded text-xs font-semibold"
                    style={{ 
                      backgroundColor: selectedPatient.urgency_level === 'critical' ? colors.secondary : 
                                     selectedPatient.urgency_level === 'high' ? colors.accent : colors.primary,
                      color: 'white'
                    }}
                  >
                    {selectedPatient.urgency_level}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span style={{ color: colors.text, opacity: 0.7 }}>Última visita:</span>
                  <span style={{ color: colors.text }}>
                    {selectedPatient.days_since_last} días
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span style={{ color: colors.text, opacity: 0.7 }}>Estado:</span>
                  <span style={{ color: colors.text }}>
                    {selectedPatient.status}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span style={{ color: colors.text, opacity: 0.7 }}>Pulso:</span>
                  <span style={{ color: colors.text }}>
                    {selectedPatient.pulse_rate.toFixed(0)} BPM
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer con estadísticas */}
      <motion.div 
        className="p-4 border-t"
        style={{ borderColor: `${colors.primary}20` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center">
            <motion.div
              className="text-lg font-bold mb-1"
              style={{ color: colors.text }}
              animate={{
                scale: [1, 1.1, 1]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              {ecosystemStats.total}
            </motion.div>
            <div className="text-xs opacity-75" style={{ color: colors.text }}>
              Total
            </div>
          </div>
          
          <div className="text-center">
            <motion.div
              className="text-lg font-bold mb-1"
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
              {ecosystemStats.critical}
            </motion.div>
            <div className="text-xs opacity-75" style={{ color: colors.text }}>
              Críticos
            </div>
          </div>
          
          <div className="text-center">
            <motion.div
              className="text-lg font-bold mb-1"
              style={{ color: colors.accent }}
              animate={{
                scale: [1, 1.1, 1]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              {ecosystemStats.high}
            </motion.div>
            <div className="text-xs opacity-75" style={{ color: colors.text }}>
              Altos
            </div>
          </div>
          
          <div className="text-center">
            <motion.div
              className="text-lg font-bold mb-1"
              style={{ color: colors.primary }}
              animate={{
                scale: [1, 1.1, 1]
              }}
              transition={{
                duration: 3.5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              {ecosystemStats.active}
            </motion.div>
            <div className="text-xs opacity-75" style={{ color: colors.text }}>
              Activos
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};