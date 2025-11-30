/**
 * PagoModal - Modal para registrar pagos de citas y adeudos
 * Soporta múltiples métodos de pago y conceptos
 */

import React, { useState, useEffect } from 'react';
import { Modal, ModalFooter } from '../../UI/Modal';
import Button from '../../UI/Button';
import { 
  DollarSign, 
  CreditCard, 
  Banknote, 
  Building2,
  FileText,
  Calendar,
  X,
  CheckCircle
} from 'lucide-react';
import { Appointment, Pago, PagoCreate } from '../../../types/medical';
import { medicalService } from '../../../services/medicalService';

interface PagoModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointment?: Appointment; // Si se pasa una cita, se calculan valores automáticamente
  onSuccess?: (pago: Pago) => void;
}

const METODOS_PAGO = [
  { value: 'efectivo', label: 'Efectivo', icon: Banknote },
  { value: 'tarjeta', label: 'Tarjeta', icon: CreditCard },
  { value: 'transferencia', label: 'Transferencia', icon: Building2 },
  { value: 'otro', label: 'Otro', icon: FileText }
] as const;

const PagoModal: React.FC<PagoModalProps> = ({
  isOpen,
  onClose,
  appointment,
  onSuccess
}) => {
  const [loading, setLoading] = useState(false);
  const [monto, setMonto] = useState<number | ''>('');
  const [metodoPago, setMetodoPago] = useState<'efectivo' | 'tarjeta' | 'transferencia' | 'otro'>('efectivo');
  const [concepto, setConcepto] = useState('');
  const [fecha, setFecha] = useState('');
  const [notas, setNotas] = useState('');

  // Calcular adeudo si hay appointment
  const adeudo = appointment && typeof appointment.adelanto === 'number' && typeof appointment.monto === 'number'
    ? appointment.monto - appointment.adelanto
    : 0;

  // Inicializar valores cuando se abre el modal
  useEffect(() => {
    if (isOpen) {
      const today = new Date().toISOString().split('T')[0];
      setFecha(today);
      
      if (appointment) {
        // Si hay adeudo, sugerirlo como monto
        if (adeudo > 0) {
          setMonto(adeudo);
          setConcepto(`Pago de adeudo - Cita ${appointment.fecha}`);
        } else {
          setMonto('');
          setConcepto(`Pago adicional - Cita ${appointment.fecha}`);
        }
      } else {
        setMonto('');
        setConcepto('');
      }
      
      setNotas('');
      setMetodoPago('efectivo');
    }
  }, [isOpen, appointment, adeudo]);

  const resetForm = () => {
    setMonto('');
    setMetodoPago('efectivo');
    setConcepto('');
    setFecha('');
    setNotas('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validaciones
    if (!monto || Number(monto) <= 0) {
      alert('Por favor ingrese un monto válido');
      return;
    }

    if (!concepto) {
      alert('Por favor ingrese un concepto para el pago');
      return;
    }

    if (!fecha) {
      alert('Por favor seleccione una fecha');
      return;
    }

    const pagoData: PagoCreate = {
      monto: Number(monto),
      metodo_pago: metodoPago,
      concepto,
      fecha,
      notas: notas || undefined,
      appointment_id: appointment?.id,
      paciente_id: appointment?.paciente_id
    };

    try {
      setLoading(true);
      const nuevoPago = await medicalService.createPago(pagoData);
      
      if (onSuccess) {
        onSuccess(nuevoPago);
      }
      
      alert('Pago registrado correctamente');
      resetForm();
      onClose();
    } catch (error: any) {
      console.error('Error registrando pago:', error);
      alert(`Error al registrar el pago: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Registrar Pago"
      description="Complete la información del pago realizado"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Información de la cita (si aplica) */}
        {appointment && (
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-3">
              Información de la Cita
            </h3>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Paciente:</span>
                <span className="font-semibold text-gray-900 dark:text-white">{appointment.paciente}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Fecha de cita:</span>
                <span className="font-semibold text-gray-900 dark:text-white">{appointment.fecha}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Monto total:</span>
                <span className="font-semibold text-gray-900 dark:text-white">${appointment.monto.toFixed(2)}</span>
              </div>
              {typeof appointment.adelanto === 'number' && appointment.adelanto > 0 && (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Adelanto pagado:</span>
                    <span className="text-green-600 dark:text-green-400 font-semibold">${appointment.adelanto.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-blue-200 dark:border-blue-800">
                    <span className="text-gray-600 dark:text-gray-400">Adeudo restante:</span>
                    <span className={`font-bold ${adeudo > 0 ? 'text-orange-600 dark:text-orange-400' : 'text-green-600 dark:text-green-400'}`}>
                      ${adeudo.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Monto del pago */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <DollarSign className="w-4 h-4" />
            Monto del Pago *
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={monto}
            onChange={(e) => setMonto(e.target.value ? parseFloat(e.target.value) : '')}
            placeholder="0.00"
            required
            className="w-full px-4 py-3 text-lg border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          />
          {appointment && adeudo > 0 && typeof monto === 'number' && (
            <div className="mt-2 space-y-1">
              {monto === adeudo && (
                <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" />
                  Este pago liquida el adeudo completo
                </p>
              )}
              {monto < adeudo && monto > 0 && (
                <p className="text-sm text-orange-600 dark:text-orange-400">
                  Adeudo restante después de este pago: ${(adeudo - monto).toFixed(2)}
                </p>
              )}
              {monto > adeudo && (
                <p className="text-sm text-blue-600 dark:text-blue-400">
                  Este monto excede el adeudo por: ${(monto - adeudo).toFixed(2)}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Método de pago */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            <CreditCard className="w-4 h-4" />
            Método de Pago *
          </label>
          <div className="grid grid-cols-2 gap-3">
            {METODOS_PAGO.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setMetodoPago(value)}
                className={`
                  flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all
                  ${metodoPago === value 
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300' 
                    : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:border-green-300 dark:hover:border-green-700'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Fecha del pago */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Calendar className="w-4 h-4" />
            Fecha del Pago *
          </label>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            required
            className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          />
        </div>

        {/* Concepto */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <FileText className="w-4 h-4" />
            Concepto *
          </label>
          <input
            type="text"
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
            placeholder="Ej: Pago de consulta, Abono a tratamiento..."
            required
            className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          />
        </div>

        {/* Notas */}
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
            Notas Adicionales
          </label>
          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Información adicional sobre el pago..."
            rows={2}
            className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-none"
          />
        </div>
      </form>

      <ModalFooter>
        <div className="flex gap-3 w-full justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <X className="w-4 h-4" />
            Cancelar
          </Button>
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={loading}
            className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Registrando...
              </>
            ) : (
              <>
                <DollarSign className="w-4 h-4" />
                Registrar Pago
              </>
            )}
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
};

export default PagoModal;
