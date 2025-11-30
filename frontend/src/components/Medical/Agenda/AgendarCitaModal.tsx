/**
 * AgendarCitaModal - Modal completo para agendar nuevas citas
 * Con selector de servicios, autocomplete de profesionales, email, adelanto, etc.
 */

import React, { useState, useEffect } from 'react';
import { Modal, ModalFooter } from '../../UI/Modal';
import Button from '../../UI/Button';
import {
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  DollarSign,
  FileText,
  Stethoscope,
  Search,
  X
} from 'lucide-react';
import { Appointment, Servicio, AutocompleteOption } from '../../../types/medical';
import { medicalService } from '../../../services/medicalService';

interface AgendarCitaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (appointment: Appointment) => void;
  initialDate?: string; // YYYY-MM-DD
  initialTime?: string; // HH:MM
}

const AgendarCitaModal: React.FC<AgendarCitaModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialDate,
  initialTime
}) => {
  // Estados del formulario
  const [loading, setLoading] = useState(false);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [profesionales, setProfesionales] = useState<AutocompleteOption[]>([]);

  // Datos del formulario
  const [fecha, setFecha] = useState(initialDate || '');
  const [hora, setHora] = useState(initialTime || '');
  const [paciente, setPaciente] = useState('');
  const [telefono, setTelefono] = useState('');
  const [codigoPais, setCodigoPais] = useState('+52');
  const [email, setEmail] = useState('');
  const [profesional, setProfesional] = useState('');
  const [servicioId, setServicioId] = useState<number | ''>('');
  const [motivo, setMotivo] = useState('');
  const [monto, setMonto] = useState<number | ''>('');
  const [adelanto, setAdelanto] = useState<number | ''>(0);
  const [duracion, setDuracion] = useState<number>(60);
  const [notas, setNotas] = useState('');

  // Autocomplete de profesionales
  const [profesionalQuery, setProfesionalQuery] = useState('');
  const [showProfesionalesDropdown, setShowProfesionalesDropdown] = useState(false);

  // Cargar servicios al montar
  useEffect(() => {
    if (isOpen) {
      loadServicios();
      loadProfesionales();
    }
  }, [isOpen]);

  // Actualizar fecha y hora inicial
  useEffect(() => {
    if (initialDate) setFecha(initialDate);
    if (initialTime) setHora(initialTime);
  }, [initialDate, initialTime]);

  // Auto-actualizar monto y duración cuando se selecciona un servicio
  useEffect(() => {
    if (servicioId) {
      const servicio = servicios.find(s => s.id === servicioId);
      if (servicio) {
        setMonto(servicio.precio_base);
        setDuracion(servicio.duracion_minutos);
      }
    }
  }, [servicioId, servicios]);

  const loadServicios = async () => {
    try {
      const data = await medicalService.getServicesConfig();
      // Adaptar respuesta del backend al tipo Servicio
      const serviciosAdaptados = data.map((s: any) => ({
        id: s.id,
        nombre: s.label,
        precio_base: s.precio,
        duracion_minutos: s.duracion,
        num_sesiones: 1 // Default por ahora
      }));
      setServicios(serviciosAdaptados);
    } catch (error) {
      console.error('Error cargando servicios:', error);
    }
  };

  const loadProfesionales = async (query?: string) => {
    try {
      // Usar la configuración de profesionales para la lista inicial
      const data = await medicalService.getProfessionalsConfig();
      setProfesionales(data);
    } catch (error) {
      console.error('Error cargando profesionales:', error);
    }
  };

  const handleProfesionalQueryChange = (value: string) => {
    setProfesionalQuery(value);
    setProfesional(value);
    setShowProfesionalesDropdown(true);
    if (value.length >= 2) {
      loadProfesionales(value);
    }
  };

  const handleSelectProfesional = (option: AutocompleteOption) => {
    setProfesional(option.label);
    setProfesionalQuery(option.label);
    setShowProfesionalesDropdown(false);
  };

  const resetForm = () => {
    setFecha(initialDate || '');
    setHora(initialTime || '');
    setPaciente('');
    setTelefono('');
    setCodigoPais('+52');
    setEmail('');
    setProfesional('');
    setProfesionalQuery('');
    setServicioId('');
    setMotivo('');
    setMonto('');
    setAdelanto(0);
    setDuracion(60);
    setNotas('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validaciones
    if (!fecha || !hora || !paciente || !profesional || !monto) {
      alert('Por favor complete los campos obligatorios: Fecha, Hora, Paciente, Profesional y Monto');
      return;
    }

    if (typeof adelanto === 'number' && typeof monto === 'number' && adelanto > monto) {
      alert('El adelanto no puede ser mayor al monto total');
      return;
    }

    const appointmentData: Omit<Appointment, 'id' | 'created_at'> = {
      fecha,
      hora: hora + ':00', // Agregar segundos
      paciente,
      profesional,
      motivo: motivo || 'Consulta general',
      telefono: telefono || undefined,
      codigo_pais: codigoPais,
      email: email || undefined,
      monto: Number(monto),
      adelanto: adelanto ? Number(adelanto) : 0,
      servicio_id: servicioId || undefined,
      duracion,
      estado: 'Programada',
      notas: notas || undefined
    };

    try {
      setLoading(true);
      const newAppointment = await medicalService.createAppointment(appointmentData);
      onSuccess(newAppointment);
      resetForm();
      onClose();
    } catch (error: any) {
      console.error('Error creando cita:', error);
      alert(`Error al crear la cita: ${error.message}`);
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
      title="Agendar Nueva Cita"
      description="Complete el formulario para agendar una nueva cita médica"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Fecha y Hora */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Calendar className="w-4 h-4" />
              Fecha *
            </label>
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              required
              className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Clock className="w-4 h-4" />
              Hora *
            </label>
            <input
              type="time"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              required
              className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
        </div>

        {/* Datos del Paciente */}
        <div className="space-y-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-300 flex items-center gap-2">
            <User className="w-4 h-4" />
            Datos del Paciente
          </h3>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              Nombre Completo *
            </label>
            <input
              type="text"
              value={paciente}
              onChange={(e) => setPaciente(e.target.value)}
              placeholder="Ej: Juan Pérez García"
              required
              className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                Código País
              </label>
              <select
                value={codigoPais}
                onChange={(e) => setCodigoPais(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              >
                <option value="+52">+52 (México)</option>
                <option value="+1">+1 (USA)</option>
                <option value="+34">+34 (España)</option>
                <option value="+54">+54 (Argentina)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Phone className="w-4 h-4" />
                Teléfono
              </label>
              <input
                type="tel"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Ej: 3331234567"
                className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Mail className="w-4 h-4" />
              Correo Electrónico
              <span className="text-xs text-gray-500 dark:text-gray-400">(Opcional)</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ejemplo@correo.com"
              className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
        </div>

        {/* Profesional y Servicio */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Stethoscope className="w-4 h-4" />
              Profesional *
            </label>
            <div className="relative">
              <input
                type="text"
                value={profesionalQuery}
                onChange={(e) => handleProfesionalQueryChange(e.target.value)}
                onFocus={() => setShowProfesionalesDropdown(true)}
                placeholder="Buscar profesional..."
                required
                className="w-full px-4 py-2.5 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            </div>

            {showProfesionalesDropdown && profesionales.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                {profesionales.map((option, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectProfesional(option)}
                    className="w-full px-4 py-2 text-left hover:bg-blue-50 dark:hover:bg-blue-900/30 text-gray-900 dark:text-white transition-colors"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <FileText className="w-4 h-4" />
              Servicio/Tratamiento
            </label>
            <select
              value={servicioId}
              onChange={(e) => setServicioId(e.target.value ? Number(e.target.value) : '')}
              className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            >
              <option value="">Sin servicio específico</option>
              {servicios.map((servicio) => (
                <option key={servicio.id} value={servicio.id}>
                  {servicio.nombre} - ${servicio.precio_base} ({servicio.num_sesiones} sesiones)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Motivo */}
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
            Motivo de Consulta
          </label>
          <textarea
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Describe brevemente el motivo de la consulta..."
            rows={2}
            className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
          />
        </div>

        {/* Monto, Adelanto y Duración */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <DollarSign className="w-4 h-4" />
              Monto Total *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={monto}
              onChange={(e) => setMonto(e.target.value ? parseFloat(e.target.value) : '')}
              placeholder="0.00"
              required
              className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              Adelanto
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={adelanto}
              onChange={(e) => setAdelanto(e.target.value ? parseFloat(e.target.value) : 0)}
              placeholder="0.00"
              className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Clock className="w-4 h-4" />
              Duración (min)
            </label>
            <input
              type="number"
              min="15"
              step="15"
              value={duracion}
              onChange={(e) => setDuracion(parseInt(e.target.value))}
              className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          {typeof adelanto === 'number' && typeof monto === 'number' && adelanto > 0 && (
            <div className="md:col-span-3 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                <span className="font-semibold">Adeudo:</span> ${(monto - adelanto).toFixed(2)}
              </p>
            </div>
          )}
        </div>

        {/* Notas */}
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
            Notas Adicionales
          </label>
          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Notas, observaciones o instrucciones especiales..."
            rows={2}
            className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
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
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Guardando...
              </>
            ) : (
              <>
                <Calendar className="w-4 h-4" />
                Agendar Cita
              </>
            )}
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
};

export default AgendarCitaModal;
