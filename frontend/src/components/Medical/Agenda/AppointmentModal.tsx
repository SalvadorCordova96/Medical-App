/**
 * AppointmentModal - Modal de detalles de cita con gestión de estados
 * Incluye flujo especial para "En proceso" que abre automáticamente el historial clínico
 */

import React, { useState } from 'react';
import { Modal, ModalFooter } from '../../UI/Modal';
import Button from '../../UI/Button';
import { Appointment, ESTADOS_VALIDOS } from '../../../types/medical';
import { 
  Calendar, 
  Clock, 
  User, 
  FileText, 
  DollarSign, 
  Phone, 
  Mail, 
  Stethoscope,
  AlertCircle,
  CreditCard
} from 'lucide-react';

interface AppointmentModalProps {
  appointment: Appointment | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusChange: (id: number, status: string) => Promise<void>;
  onReschedule: (appointment: Appointment) => void;
  onOpenHistorial?: (appointmentData: {
    nombre: string;
    telefono?: string;
    email?: string;
  }) => void; // Callback para abrir modal de historial con datos pre-llenados
  onOpenPago?: (appointment: Appointment) => void; // Callback para abrir modal de pago
}

const AppointmentModal: React.FC<AppointmentModalProps> = ({
  appointment,
  isOpen,
  onClose,
  onStatusChange,
  onReschedule,
  onOpenHistorial,
  onOpenPago
}) => {
  const [selectedEstado, setSelectedEstado] = useState<string>('');
  const [loading, setLoading] = useState(false);

  if (!appointment) return null;

  const handleEstadoChange = async (nuevoEstado: string) => {
    if (!appointment.id) return;

    try {
      setLoading(true);

      // Actualizar estado en el backend
      await onStatusChange(appointment.id, nuevoEstado);

      // Si el nuevo estado es "En proceso", abrir automáticamente el modal de historial
      if (nuevoEstado === 'En proceso' && onOpenHistorial) {
        onClose(); // Cerrar este modal primero
        
        // Abrir modal de historial con datos pre-llenados
        setTimeout(() => {
          onOpenHistorial({
            nombre: appointment.paciente,
            telefono: appointment.telefono,
            email: appointment.email
          });
        }, 300); // Pequeño delay para suavizar la transición
      }

      setSelectedEstado('');
    } catch (error) {
      console.error('Error cambiando estado:', error);
      alert('Error al cambiar el estado de la cita');
    } finally {
      setLoading(false);
    }
  };

  const getEstadoBadgeColor = (estado: string) => {
    const colors: Record<string, string> = {
      'Programada': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
      'Confirmada': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
      'En proceso': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
      'Completada': 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
      'Cancelada': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
      'No Asistió': 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
      'Reagendar': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
    };
    return colors[estado] || colors['Programada'];
  };

  const adeudo = typeof appointment.adelanto === 'number' && typeof appointment.monto === 'number'
    ? appointment.monto - appointment.adelanto
    : appointment.monto;

  const tieneAdeudo = typeof adeudo === 'number' && adeudo > 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Cita de ${appointment.paciente}`}
      description="Detalles de la consulta médica"
      size="lg"
    >
      <div className="space-y-6">
        {/* Header con estado actual */}
        <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 rounded-lg border border-blue-200 dark:border-gray-600">
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Estado actual</p>
            <span className={`inline-flex px-4 py-1.5 rounded-full text-sm font-bold uppercase ${getEstadoBadgeColor(appointment.estado)}`}>
              {appointment.estado}
            </span>
          </div>
          {appointment.servicio_nombre && (
            <div className="text-right">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Servicio</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{appointment.servicio_nombre}</p>
            </div>
          )}
        </div>

        {/* Fecha y Hora */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Fecha</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{appointment.fecha}</p>
              {appointment.dia_semana && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{appointment.dia_semana}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <Clock className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Hora</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{appointment.hora}</p>
              {appointment.duracion && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{appointment.duracion} min</p>
              )}
            </div>
          </div>
        </div>

        {/* Información de Contacto */}
        <div className="space-y-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <User className="w-4 h-4" />
            Información de Contacto
          </h3>

          {appointment.telefono && (
            <div className="flex items-center gap-2 text-sm">
              <Phone className="w-4 h-4 text-gray-500" />
              <span className="font-medium">Teléfono:</span>
              <span className="text-gray-600 dark:text-gray-400">
                {appointment.codigo_pais || ''} {appointment.telefono}
              </span>
            </div>
          )}

          {appointment.email && (
            <div className="flex items-center gap-2 text-sm">
              <Mail className="w-4 h-4 text-gray-500" />
              <span className="font-medium">Email:</span>
              <span className="text-gray-600 dark:text-gray-400">{appointment.email}</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm">
            <Stethoscope className="w-4 h-4 text-gray-500" />
            <span className="font-medium">Profesional:</span>
            <span className="text-gray-600 dark:text-gray-400">{appointment.profesional}</span>
          </div>
        </div>

        {/* Motivo de consulta */}
        {appointment.motivo && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
              <FileText className="w-4 h-4 text-gray-500" />
              Motivo de consulta
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
              {appointment.motivo}
            </div>
          </div>
        )}

        {/* Notas */}
        {appointment.notas && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
              <FileText className="w-4 h-4 text-gray-500" />
              Notas
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
              {appointment.notas}
            </div>
          </div>
        )}

        {/* Información Financiera */}
        <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
                <span className="font-semibold text-gray-900 dark:text-white">Monto Total:</span>
              </div>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">${appointment.monto.toFixed(2)}</span>
            </div>

            {typeof appointment.adelanto === 'number' && appointment.adelanto > 0 && (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Adelanto pagado:</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">${appointment.adelanto.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-sm pt-2 border-t border-green-200 dark:border-green-800">
                  <span className="text-gray-600 dark:text-gray-400">Adeudo:</span>
                  <span className={`font-bold ${tieneAdeudo ? 'text-orange-600 dark:text-orange-400' : 'text-green-600 dark:text-green-400'}`}>
                    ${typeof adeudo === 'number' ? adeudo.toFixed(2) : '0.00'}
                  </span>
                </div>
              </>
            )}

            {tieneAdeudo && onOpenPago && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onOpenPago(appointment)}
                className="w-full mt-2 flex items-center justify-center gap-2 bg-white dark:bg-gray-800 hover:bg-green-50 dark:hover:bg-green-900/30"
              >
                <CreditCard className="w-4 h-4" />
                Registrar Pago
              </Button>
            )}
          </div>
        </div>

        {/* Selector de Estado */}
        <div className="space-y-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-900 dark:text-blue-300">
            <AlertCircle className="w-4 h-4" />
            Cambiar Estado
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ESTADOS_VALIDOS.map((estado) => (
              <button
                key={estado}
                type="button"
                onClick={() => handleEstadoChange(estado)}
                disabled={loading || appointment.estado === estado}
                className={`
                  px-3 py-2 rounded-lg text-sm font-medium transition-all
                  ${appointment.estado === estado 
                    ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed' 
                    : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white hover:shadow-md hover:scale-105'
                  }
                  ${loading ? 'opacity-50 cursor-wait' : ''}
                  border border-gray-300 dark:border-gray-600
                `}
              >
                {estado}
              </button>
            ))}
          </div>

          {appointment.estado !== 'En proceso' && (
            <div className="text-xs text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/30 p-2 rounded">
              💡 Tip: Al seleccionar "En proceso" se abrirá automáticamente el formulario de Historial Clínico
            </div>
          )}
        </div>
      </div>

      <ModalFooter>
        <div className="flex gap-3 w-full justify-end flex-wrap">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            Cerrar
          </Button>
          
          {appointment.estado !== 'Cancelada' && appointment.estado !== 'Completada' && (
            <>
              <Button
                variant="secondary"
                className="text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/30"
                onClick={() => onReschedule(appointment)}
                disabled={loading}
              >
                Reagendar
              </Button>
              
              {appointment.estado !== 'Cancelada' && (
                <Button
                  variant="secondary"
                  className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                  onClick={() => handleEstadoChange('Cancelada')}
                  disabled={loading}
                >
                  Cancelar Cita
                </Button>
              )}
            </>
          )}
        </div>
      </ModalFooter>
    </Modal>
  );
};

export default AppointmentModal;
