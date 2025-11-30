// Componente de Notificaciones Médicas Inteligentes
import React, { useState, useEffect } from 'react';
import { Bell, AlertCircle, Calendar, Users, TrendingUp } from 'lucide-react';
import Button from '../UI/Button';
import { Card } from '../UI/Card';
import { medicalChatService } from '../../services/medicalChatService';
import { cn } from '../../lib/utils';

interface NotificationBellProps {
  onNotificationClick: () => void;
  className?: string;
}

interface NotificationBadge {
  count: number;
  type: 'notifications' | 'warnings' | 'info';
}

interface NotificationPreview {
  hasNotifications: boolean;
  totalPatientsToday: number;
  pendingFollowUps: number;
  riskPatients: number;
  hasImportantAlerts: boolean;
}

const NotificationBell: React.FC<NotificationBellProps> = ({
  onNotificationClick,
  className
}) => {
  const [badge, setBadge] = useState<NotificationBadge | null>(null);
  const [preview, setPreview] = useState<NotificationPreview | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Verificar notificaciones cada 30 segundos
  useEffect(() => {
    const checkNotifications = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Usar endpoint ligero que NO ejecuta el LLM
        // Solo cuenta las notificaciones pendientes
        const count = await medicalChatService.getNotificationCount();

        // Calcular badge
        const totalAlerts = count.risk_patients + count.pending_followups;

        let badgeType: 'notifications' | 'warnings' | 'info' = 'notifications';
        if (totalAlerts > 5) badgeType = 'warnings';
        else if (totalAlerts === 0) badgeType = 'info';

        setBadge({
          count: totalAlerts,
          type: badgeType
        });

      } catch (err) {
        console.error('Error verificando notificaciones:', err);
        setError('Error al cargar notificaciones');
        setBadge(null);
      } finally {
        setIsLoading(false);
      }
    };

    // Verificar inmediatamente
    checkNotifications();

    // Verificar cada 30 segundos
    const interval = setInterval(checkNotifications, 30000);

    return () => clearInterval(interval);
  }, []);

  const getBadgeColor = () => {
    if (!badge) return 'bg-gray-500';

    switch (badge.type) {
      case 'warnings':
        return 'bg-red-500';
      case 'notifications':
        return 'bg-blue-500';
      case 'info':
        return 'bg-green-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getBadgeText = () => {
    if (!badge) return '';
    if (badge.count === 0) return 'OK';
    if (badge.count > 99) return '99+';
    return badge.count.toString();
  };

  const handleClick = async () => {
    // Prevenir múltiples clics mientras se procesa
    if (isLoading) return;

    try {
      setIsLoading(true);

      // Llamar callback para activar el chat con el mensaje de notificaciones
      // NOTA: Solo llamamos una vez, el ChatContainer se encarga de enviar el mensaje
      onNotificationClick();

      console.log('Activando chat con notificaciones...');

    } catch (err) {
      console.error('Error procesando notificaciones:', err);
      setError('Error al procesar notificaciones');
    } finally {
      // Pequeño delay para evitar doble clic
      setTimeout(() => setIsLoading(false), 500);
    }
  };

  return (
    <div className={cn("relative", className)}>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleClick}
        disabled={isLoading}
        className="relative p-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        title="Consultar notificaciones en el chat"
      >
        {/* Icono de campana */}
        <div className="relative">
          <Bell
            className={cn(
              "w-5 h-5 transition-colors",
              badge?.count > 0
                ? "text-blue-600 dark:text-blue-400"
                : "text-gray-500 dark:text-gray-400"
            )}
          />

          {/* Badge de contador */}
          {badge && (
            <div className={cn(
              "absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full flex items-center justify-center text-xs font-bold text-white",
              getBadgeColor()
            )}>
              {getBadgeText()}
            </div>
          )}
        </div>
      </Button>
    </div>
  );
};

export default NotificationBell;
