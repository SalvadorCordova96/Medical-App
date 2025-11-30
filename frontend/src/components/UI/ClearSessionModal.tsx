// Modal de confirmación para limpiar sesión
import React, { useState } from 'react';
import { AlertTriangle, Trash2, Database, Settings, MessageSquare, Clock } from 'lucide-react';
import { Modal, ModalFooter } from '../UI/Modal';
import Button from '../UI/Button';
import { useChat } from '../../hooks/useChat';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../lib/utils';

interface ClearSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ClearSessionModal: React.FC<ClearSessionModalProps> = ({ isOpen, onClose }) => {
  const { getSessionStats, clearAllData, clearConversations } = useChat();
  const { success, error: showError } = useToast();
  const [selectedOption, setSelectedOption] = useState<'conversations' | 'all' | 'cancel'>('cancel');
  const [isClearing, setIsClearing] = useState(false);

  const sessionStats = getSessionStats();

  const handleConfirm = async () => {
    if (selectedOption === 'cancel') return;

    setIsClearing(true);
    
    try {
      let result;
      
      if (selectedOption === 'all') {
        result = await clearAllData();
        if (result.success) {
          success('Sesión completamente limpiada', 'Todos los datos han sido eliminados');
        }
      } else if (selectedOption === 'conversations') {
        result = await clearConversations();
        if (result.success) {
          success('Conversaciones limpiadas', 'Se han eliminado todas las conversaciones');
        }
      }

      if (result?.success) {
        onClose();
      } else {
        throw new Error(result?.message || 'Error desconocido');
      }
    } catch (err) {
      showError('Error al limpiar sesión', err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsClearing(false);
    }
  };

  const getOptionIcon = (option: string) => {
    switch (option) {
      case 'conversations':
        return <MessageSquare className="w-6 h-6 text-blue-500" />;
      case 'all':
        return <Database className="w-6 h-6 text-red-500" />;
      default:
        return null;
    }
  };

  const getOptionDescription = (option: string) => {
    switch (option) {
      case 'conversations':
        return `Elimina ${sessionStats.totalConversations} conversación${sessionStats.totalConversations !== 1 ? 'es' : ''} y ${sessionStats.totalMessages} mensaje${sessionStats.totalMessages !== 1 ? 's' : ''}. Las configuraciones se mantienen.`;
      case 'all':
        return `Elimina TODOS los datos incluyendo conversaciones, mensajes y configuraciones locales. Esta acción no se puede deshacer.`;
      default:
        return '';
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Limpiar Sesión"
      description="Selecciona qué datos deseas eliminar"
      size="md"
    >
      <div className="space-y-6">
        {/* Advertencia visual */}
        <div className="flex items-center space-x-3 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400 flex-shrink-0" />
          <div>
            <h4 className="text-sm font-semibold text-yellow-800 dark:text-yellow-200">
              Advertencia
            </h4>
            <p className="text-sm text-yellow-700 dark:text-yellow-300">
              Esta acción eliminará datos de forma permanente.
            </p>
          </div>
        </div>

        {/* Estadísticas actuales */}
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Datos actuales en la sesión
          </h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center space-x-2">
              <MessageSquare className="w-4 h-4 text-blue-500" />
              <span className="text-gray-600 dark:text-gray-400">
                {sessionStats.totalConversations} conversación{sessionStats.totalConversations !== 1 ? 'es' : ''}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-green-500" />
              <span className="text-gray-600 dark:text-gray-400">
                {sessionStats.totalMessages} mensaje{sessionStats.totalMessages !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Opciones de limpieza */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
            ¿Qué deseas eliminar?
          </h4>
          
          <div className="space-y-2">
            {/* Opción 1: Solo conversaciones */}
            <button
              onClick={() => setSelectedOption('conversations')}
              className={cn(
                'w-full p-4 border-2 rounded-lg text-left transition-all',
                selectedOption === 'conversations'
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
              )}
            >
              <div className="flex items-start space-x-3">
                {getOptionIcon('conversations')}
                <div className="flex-1">
                  <h5 className="font-medium text-gray-900 dark:text-white">
                    Solo conversaciones
                  </h5>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {getOptionDescription('conversations')}
                  </p>
                </div>
              </div>
            </button>

            {/* Opción 2: Todo */}
            <button
              onClick={() => setSelectedOption('all')}
              className={cn(
                'w-full p-4 border-2 rounded-lg text-left transition-all',
                selectedOption === 'all'
                  ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
              )}
            >
              <div className="flex items-start space-x-3">
                {getOptionIcon('all')}
                <div className="flex-1">
                  <h5 className="font-medium text-gray-900 dark:text-white">
                    Todos los datos
                  </h5>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {getOptionDescription('all')}
                  </p>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Información adicional */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <Settings className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <h5 className="text-sm font-medium text-blue-800 dark:text-blue-200">
                Sobre la limpieza
              </h5>
              <ul className="text-sm text-blue-700 dark:text-blue-300 mt-1 space-y-1">
                <li>• Los datos se eliminan del navegador local</li>
                <li>• Se creará una nueva conversación vacía</li>
                <li>• La conexión con el servidor no se ve afectada</li>
                <li>• Esta acción no se puede deshacer</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <ModalFooter>
        <Button
          variant="secondary"
          onClick={onClose}
          disabled={isClearing}
        >
          Cancelar
        </Button>
        <Button
          variant={selectedOption === 'all' ? 'danger' : 'primary'}
          onClick={handleConfirm}
          disabled={selectedOption === 'cancel' || isClearing}
          leftIcon={isClearing ? undefined : <Trash2 size={16} />}
        >
          {isClearing ? (
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Limpiando...</span>
            </div>
          ) : selectedOption === 'all' ? (
            'Eliminar Todo'
          ) : selectedOption === 'conversations' ? (
            'Eliminar Conversaciones'
          ) : (
            'Seleccionar Opción'
          )}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export default ClearSessionModal;