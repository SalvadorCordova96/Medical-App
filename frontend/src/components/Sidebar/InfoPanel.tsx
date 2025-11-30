// Panel de información del sistema
import React, { useState, useEffect } from 'react';
import { 
  ChevronRight, 
  Brain, 
  Activity, 
  Clock, 
  TrendingUp, 
  Users, 
  Server, 
  Wifi,
  Database,
  BarChart3,
  Zap,
  CheckCircle,
  AlertCircle,
  XCircle,
  MessageSquare
} from 'lucide-react';
import { SystemStats, Agent } from '../../types/chat';
import { useChat } from '../../hooks/useChat';
import { Card, CardHeader, CardContent } from '../UI/Card';
import Button from '../UI/Button';
import { formatRelativeTime, getEmotionIcon } from '../../utils/helpers';
import { cn } from '../../lib/utils';

interface InfoPanelProps {
  onToggleCollapse: () => void;
}

const InfoPanel: React.FC<InfoPanelProps> = ({ onToggleCollapse }) => {
  const { systemStats, agents, isConnected, loadSystemStats, loadAgents } = useChat();
  const [activeTab, setActiveTab] = useState<'stats' | 'agents' | 'emotions'>('stats');
  const [lastEmotion, setLastEmotion] = useState<any>(null);

  // Cargar datos al montar
  useEffect(() => {
    // TEMPORALMENTE DESHABILITADO para evitar loop infinito
    // loadSystemStats();
    // loadAgents();
  }, [loadSystemStats, loadAgents]);

  // Simular última emoción detectada
  useEffect(() => {
    const emotions = [
      { name: 'curiosity', icon: '🔍', confidence: 0.85, color: 'blue' },
      { name: 'interest', icon: '✨', confidence: 0.90, color: 'purple' },
      { name: 'satisfaction', icon: '😊', confidence: 0.80, color: 'green' },
      { name: 'neutral', icon: '😐', confidence: 0.75, color: 'gray' },
    ];
    
    const randomEmotion = emotions[Math.floor(Math.random() * emotions.length)];
    setLastEmotion(randomEmotion);
  }, []);

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'healthy': return 'text-green-500';
      case 'warning': return 'text-yellow-500';
      case 'error': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getHealthIcon = (health: string) => {
    switch (health) {
      case 'healthy': return <CheckCircle size={16} className="text-green-500" />;
      case 'warning': return <AlertCircle size={16} className="text-yellow-500" />;
      case 'error': return <XCircle size={16} className="text-red-500" />;
      default: return <AlertCircle size={16} className="text-gray-500" />;
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <CardHeader className="p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Información del Sistema
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="p-1"
            title="Colapsar panel"
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </CardHeader>

      {/* Contenido simplificado por brevedad */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <Card variant="glass" className="p-4">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Estado del Sistema
          </h3>
          
          {systemStats && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Salud</span>
                <span className={cn('text-sm font-medium', getHealthColor(systemStats.system_health))}>
                  {systemStats.system_health}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Uptime</span>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {systemStats.uptime}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Versión</span>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  v{systemStats.version}
                </span>
              </div>
            </div>
          )}
        </Card>

        <Card variant="glass" className="p-4 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Wifi className={isConnected ? "text-green-500" : "text-red-500"} size={16} />
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                Conexión
              </span>
            </div>
            <span className={cn(
              'text-sm font-medium',
              isConnected ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
            )}>
              {isConnected ? 'Conectado' : 'Desconectado'}
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default InfoPanel;