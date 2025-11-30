/**
 * NewHistorialModal - Modal para crear/editar historiales clínicos
 * Acepta datos pre-llenados desde citas (flujo "En proceso")
 */

import React, { useState, useEffect } from 'react';
import { Modal, ModalFooter } from '../../UI/Modal';
import Button from '../../UI/Button';
import {
  User,
  Calendar,
  Phone,
  Mail,
  AlertCircle,
  Activity,
  Save,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { medicalHistoryService } from '../../../services/medicalHistoryService';
import {
  MedicalHistoryCreate
} from '../../../types/medicalHistory';

interface NewHistorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  prefilledData?: {
    nombre?: string;
    telefono?: string;
    email?: string;
  };
}

const NewHistorialModal: React.FC<NewHistorialModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  prefilledData
}) => {
  const [loading, setLoading] = useState(false);

  // Estados del formulario - Identificación
  const [pacienteNombre, setPacienteNombre] = useState('');
  const [edad, setEdad] = useState<number>(0);
  const [sexo, setSexo] = useState<'M' | 'F'>('M');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [estadoCivil, setEstadoCivil] = useState('');
  const [domicilio, setDomicilio] = useState('');

  // Datos Relevantes
  const [alergias, setAlergias] = useState(false);
  const [alergiasDescripcion, setAlergiasDescripcion] = useState('');
  const [peso, setPeso] = useState<number | ''>('');
  const [talla, setTalla] = useState<number | ''>('');
  const [imc, setIMC] = useState<number | ''>('');

  // Contacto
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');

  // Consulta
  const [motivoConsulta, setMotivoConsulta] = useState('');
  const [diagnostico, setDiagnostico] = useState('');
  const [tratamiento, setTratamiento] = useState('');

  // Secciones colapsables
  const [expandedSections, setExpandedSections] = useState({
    identificacion: true,
    datosRelevantes: true,
    consulta: true
  });

  // Cargar datos pre-llenados cuando se abre el modal
  useEffect(() => {
    if (isOpen && prefilledData) {
      if (prefilledData.nombre) setPacienteNombre(prefilledData.nombre);
      if (prefilledData.telefono) setTelefono(prefilledData.telefono);
      if (prefilledData.email) setCorreo(prefilledData.email);
    }
  }, [isOpen, prefilledData]);

  // Calcular edad cuando cambia fecha de nacimiento
  useEffect(() => {
    if (fechaNacimiento) {
      const calculatedAge = medicalHistoryService.calculateAge(fechaNacimiento);
      setEdad(calculatedAge);
    }
  }, [fechaNacimiento]);

  // Calcular IMC cuando cambian peso o talla
  useEffect(() => {
    if (peso && talla && typeof peso === 'number' && typeof talla === 'number') {
      const calculatedIMC = medicalHistoryService.calculateIMC(peso, talla);
      setIMC(calculatedIMC);
    }
  }, [peso, talla]);

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const resetForm = () => {
    setPacienteNombre('');
    setEdad(0);
    setSexo('M');
    setFechaNacimiento('');
    setEstadoCivil('');
    setDomicilio('');
    setAlergias(false);
    setAlergiasDescripcion('');
    setPeso('');
    setTalla('');
    setIMC('');
    setTelefono('');
    setCorreo('');
    setMotivoConsulta('');
    setDiagnostico('');
    setTratamiento('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validaciones básicas
    if (!pacienteNombre || !fechaNacimiento) {
      alert('Nombre y fecha de nacimiento son obligatorios');
      return;
    }

    // Crear objeto con estructura mínima para historial clínico
    const historyData: MedicalHistoryCreate = {
      paciente_nombre: pacienteNombre,
      edad,
      sexo,
      fecha_nacimiento: fechaNacimiento,
      estado_civil: estadoCivil || undefined,
      domicilio: domicilio || undefined,
      alergias,
      alergias_descripcion: alergiasDescripcion || undefined,
      peso: typeof peso === 'number' ? peso : undefined,
      talla: typeof talla === 'number' ? talla : undefined,
      imc: typeof imc === 'number' ? imc : undefined,
      telefono: telefono || undefined,
      correo: correo || undefined,
      
      // Antecedentes con estructura mínima
      antecedentes_heredofamiliares: {
        hipertension: false,
        diabetes: false,
        cancer: false,
        enf_tiroideas: false,
        enf_cardiacas: false
      },
      antecedentes_patologicos: {
        tuberculosis: false,
        vih: false,
        hepatitis: false
      },
      antecedentes_no_patologicos: {},
      antecedentes_gineco_obstetricos: {
        no_aplica: sexo === 'M'
      },
      
      // Consulta
      motivo_consulta: motivoConsulta || undefined,
      diagnostico: diagnostico || undefined,
      tratamiento: tratamiento || undefined
    };

    try {
      setLoading(true);
      await medicalHistoryService.createHistory(historyData);
      alert('Historial clínico creado correctamente');
      resetForm();
      onClose();
      if (onSuccess) onSuccess();
    } catch (error: any) {
      console.error('Error guardando historial:', error);
      alert(`Error al guardar historial: ${error.message}`);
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
      title="Nuevo Historial Clínico"
      description="Complete la información del paciente para crear su historial médico"
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        {prefilledData && (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 text-sm text-blue-800 dark:text-blue-300">
            <AlertCircle className="w-4 h-4 inline mr-2" />
            Datos pre-llenados desde la cita. Complete el resto de la información.
          </div>
        )}

        {/* SECCIÓN 1: FICHA DE IDENTIFICACIÓN */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('identificacion')}
            className="w-full flex justify-between items-center p-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-700 dark:to-gray-600 hover:from-blue-100 hover:to-purple-100 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-colors"
          >
            <h3 className="text-base font-semibold text-gray-800 dark:text-white flex items-center gap-2">
              <User className="w-4 h-4" />
              Ficha de Identificación
            </h3>
            {expandedSections.identificacion ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {expandedSections.identificacion && (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  value={pacienteNombre}
                  onChange={(e) => setPacienteNombre(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Fecha de Nacimiento *
                </label>
                <input
                  type="date"
                  value={fechaNacimiento}
                  onChange={(e) => setFechaNacimiento(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Edad (calculada)
                </label>
                <input
                  type="number"
                  value={edad}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-600 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Sexo *
                </label>
                <select
                  value={sexo}
                  onChange={(e) => setSexo(e.target.value as 'M' | 'F')}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Estado Civil
                </label>
                <input
                  type="text"
                  value={estadoCivil}
                  onChange={(e) => setEstadoCivil(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Domicilio
                </label>
                <input
                  type="text"
                  value={domicilio}
                  onChange={(e) => setDomicilio(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          )}
        </div>

        {/* SECCIÓN 2: DATOS RELEVANTES */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('datosRelevantes')}
            className="w-full flex justify-between items-center p-3 bg-gradient-to-r from-green-50 to-teal-50 dark:from-gray-700 dark:to-gray-600 hover:from-green-100 hover:to-teal-100 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-colors"
          >
            <h3 className="text-base font-semibold text-gray-800 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Datos Relevantes
            </h3>
            {expandedSections.datosRelevantes ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {expandedSections.datosRelevantes && (
            <div className="p-4 space-y-4">
              <div className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                <input
                  type="checkbox"
                  id="alergias"
                  checked={alergias}
                  onChange={(e) => setAlergias(e.target.checked)}
                  className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="alergias" className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  Alergias a medicamentos o alimentos
                </label>
              </div>

              {alergias && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Descripción de alergias
                  </label>
                  <textarea
                    value={alergiasDescripcion}
                    onChange={(e) => setAlergiasDescripcion(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Peso (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={peso}
                    onChange={(e) => setPeso(e.target.value ? parseFloat(e.target.value) : '')}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Talla (cm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={talla}
                    onChange={(e) => setTalla(e.target.value ? parseFloat(e.target.value) : '')}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    IMC (calculado)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={imc}
                    readOnly
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-600 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SECCIÓN 3: MOTIVO DE CONSULTA Y TRATAMIENTO */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('consulta')}
            className="w-full flex justify-between items-center p-3 bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-gray-700 dark:to-gray-600 hover:from-indigo-100 hover:to-blue-100 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-colors"
          >
            <h3 className="text-base font-semibold text-gray-800 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Motivo de Consulta y Tratamiento
            </h3>
            {expandedSections.consulta ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {expandedSections.consulta && (
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Motivo de Consulta
                </label>
                <textarea
                  value={motivoConsulta}
                  onChange={(e) => setMotivoConsulta(e.target.value)}
                  rows={3}
                  placeholder="Describa el motivo principal de la consulta"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  IDX (Diagnóstico)
                </label>
                <input
                  type="text"
                  value={diagnostico}
                  onChange={(e) => setDiagnostico(e.target.value)}
                  placeholder="Diagnóstico médico"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tratamiento
                </label>
                <textarea
                  value={tratamiento}
                  onChange={(e) => setTratamiento(e.target.value)}
                  rows={3}
                  placeholder="Plan de tratamiento recomendado"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm text-gray-600 dark:text-gray-400">
          <p>Nota: Este es un formulario simplificado. Para completar el historial completo con antecedentes, utilice la sección de "Historiales Clínicos".</p>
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
                <Save className="w-4 h-4" />
                Guardar Historial
              </>
            )}
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
};

export default NewHistorialModal;
