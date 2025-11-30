import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  User,
  Calendar,
  Phone,
  Mail,
  AlertCircle,
  Activity,
  FileText,
  Plus,
  Search,
  Edit,
  Trash2,
  Save,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { medicalHistoryService } from '../../../services/medicalHistoryService';
import {
  MedicalHistory,
  MedicalHistoryCreate,
  AntecedentesHeredofamiliares,
  AntecedentesPatologicos,
  AntecedentesNoPatologicos,
  AntecedentesGinecoObstetricos
} from '../../../types/medicalHistory';

const MedicalHistoryManager: React.FC = () => {
  // Estados principales
  const [histories, setHistories] = useState<MedicalHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingHistory, setEditingHistory] = useState<MedicalHistory | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Estados del formulario - Identificación
  const [pacienteNombre, setPacienteNombre] = useState('');
  const [edad, setEdad] = useState<number>(0);
  const [sexo, setSexo] = useState<'M' | 'F'>('M');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [estadoCivil, setEstadoCivil] = useState('');
  const [domicilio, setDomicilio] = useState('');
  const [escolaridad, setEscolaridad] = useState('');
  const [ocupacion, setOcupacion] = useState('');
  const [religion, setReligion] = useState('');
  const [comoSupo, setComoSupo] = useState('');

  // Datos Relevantes
  const [alergias, setAlergias] = useState(false);
  const [alergiasDescripcion, setAlergiasDescripcion] = useState('');
  const [peso, setPeso] = useState<number | ''>('');
  const [talla, setTalla] = useState<number | ''>('');
  const [imc, setIMC] = useState<number | ''>('');

  // Contacto
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');

  // Antecedentes Heredofamiliares
  const [ahDescripcion, setAhDescripcion] = useState('');
  const [ahHipertension, setAhHipertension] = useState(false);
  const [ahHipertensionInicio, setAhHipertensionInicio] = useState('');
  const [ahHipertensionTratamiento, setAhHipertensionTratamiento] = useState('');
  const [ahDiabetes, setAhDiabetes] = useState(false);
  const [ahDiabetesInicio, setAhDiabetesInicio] = useState('');
  const [ahDiabetesTratamiento, setAhDiabetesTratamiento] = useState('');
  const [ahCancer, setAhCancer] = useState(false);
  const [ahCancerInicio, setAhCancerInicio] = useState('');
  const [ahCancerTratamiento, setAhCancerTratamiento] = useState('');
  const [ahEnfTiroideas, setAhEnfTiroideas] = useState(false);
  const [ahEnfTiroideasInicio, setAhEnfTiroideasInicio] = useState('');
  const [ahEnfTiroideasTratamiento, setAhEnfTiroideasTratamiento] = useState('');
  const [ahEnfCardiacas, setAhEnfCardiacas] = useState(false);
  const [ahEnfCardiacasInicio, setAhEnfCardiacasInicio] = useState('');
  const [ahEnfCardiacasTratamiento, setAhEnfCardiacasTratamiento] = useState('');
  const [ahOtros, setAhOtros] = useState('');

  // Antecedentes Patológicos
  const [apTuberculosis, setApTuberculosis] = useState(false);
  const [apTuberculosisInicio, setApTuberculosisInicio] = useState('');
  const [apTuberculosisTratamiento, setApTuberculosisTratamiento] = useState('');
  const [apVih, setApVih] = useState(false);
  const [apVihInicio, setApVihInicio] = useState('');
  const [apVihTratamiento, setApVihTratamiento] = useState('');
  const [apHepatitis, setApHepatitis] = useState(false);
  const [apHepatitisInicio, setApHepatitisInicio] = useState('');
  const [apHepatitisTratamiento, setApHepatitisTratamiento] = useState('');
  const [apOtros, setApOtros] = useState('');

  // Antecedentes No Patológicos
  const [anpDescripcion, setAnpDescripcion] = useState('');
  const [anpDietaRestringida, setAnpDietaRestringida] = useState('');
  const [anpSuplementos, setAnpSuplementos] = useState('');
  const [anpEjercicio, setAnpEjercicio] = useState('');
  const [anpInmunizacionesCompletas, setAnpInmunizacionesCompletas] = useState<boolean | null>(null);
  const [anpAlcohol, setAnpAlcohol] = useState('');
  const [anpToxicomanias, setAnpToxicomanias] = useState('');
  const [anpTabaquismo, setAnpTabaquismo] = useState('');

  // Antecedentes Gineco-Obstétricos
  const [agoNoAplica, setAgoNoAplica] = useState(false);
  const [agoDescripcion, setAgoDescripcion] = useState('');
  const [agoMenarca, setAgoMenarca] = useState('');
  const [agoRitmo, setAgoRitmo] = useState('');
  const [agoFechaUltimaMenstruacion, setAgoFechaUltimaMenstruacion] = useState('');
  const [agoGestas, setAgoGestas] = useState<number | ''>('');
  const [agoPartos, setAgoPartos] = useState<number | ''>('');
  const [agoCesareas, setAgoCesareas] = useState<number | ''>('');
  const [agoAbortos, setAgoAbortos] = useState<number | ''>('');
  const [agoAnticonceptivo, setAgoAnticonceptivo] = useState('');

  // Consulta
  const [motivoConsulta, setMotivoConsulta] = useState('');
  const [diagnostico, setDiagnostico] = useState('');
  const [tratamiento, setTratamiento] = useState('');
  const [firmaPaciente, setFirmaPaciente] = useState('');
  const [firmaProfesional, setFirmaProfesional] = useState('');

  // Secciones colapsables
  const [expandedSections, setExpandedSections] = useState({
    identificacion: true,
    datosRelevantes: true,
    heredofamiliares: false,
    patologicos: false,
    noPatologicos: false,
    ginecoObstetricos: false,
    consulta: true
  });

  // Cargar historiales al montar
  useEffect(() => {
    loadHistories();
  }, [page, searchTerm]);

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

  const loadHistories = async () => {
    try {
      setLoading(true);
      const response = await medicalHistoryService.getHistories({
        page,
        page_size: 10,
        search: searchTerm || undefined
      });
      setHistories(response.items);
      setTotalPages(response.total_pages);
    } catch (error) {
      console.error('Error cargando historiales:', error);
      alert('Error al cargar historiales');
    } finally {
      setLoading(false);
    }
  };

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
    setEscolaridad('');
    setOcupacion('');
    setReligion('');
    setComoSupo('');
    setAlergias(false);
    setAlergiasDescripcion('');
    setPeso('');
    setTalla('');
    setIMC('');
    setTelefono('');
    setCorreo('');

    // Reset antecedentes heredofamiliares
    setAhDescripcion('');
    setAhHipertension(false);
    setAhHipertensionInicio('');
    setAhHipertensionTratamiento('');
    setAhDiabetes(false);
    setAhDiabetesInicio('');
    setAhDiabetesTratamiento('');
    setAhCancer(false);
    setAhCancerInicio('');
    setAhCancerTratamiento('');
    setAhEnfTiroideas(false);
    setAhEnfTiroideasInicio('');
    setAhEnfTiroideasTratamiento('');
    setAhEnfCardiacas(false);
    setAhEnfCardiacasInicio('');
    setAhEnfCardiacasTratamiento('');
    setAhOtros('');

    // Reset antecedentes patológicos
    setApTuberculosis(false);
    setApTuberculosisInicio('');
    setApTuberculosisTratamiento('');
    setApVih(false);
    setApVihInicio('');
    setApVihTratamiento('');
    setApHepatitis(false);
    setApHepatitisInicio('');
    setApHepatitisTratamiento('');
    setApOtros('');

    // Reset antecedentes no patológicos
    setAnpDescripcion('');
    setAnpDietaRestringida('');
    setAnpSuplementos('');
    setAnpEjercicio('');
    setAnpInmunizacionesCompletas(null);
    setAnpAlcohol('');
    setAnpToxicomanias('');
    setAnpTabaquismo('');

    // Reset antecedentes gineco-obstétricos
    setAgoNoAplica(false);
    setAgoDescripcion('');
    setAgoMenarca('');
    setAgoRitmo('');
    setAgoFechaUltimaMenstruacion('');
    setAgoGestas('');
    setAgoPartos('');
    setAgoCesareas('');
    setAgoAbortos('');
    setAgoAnticonceptivo('');

    // Reset consulta
    setMotivoConsulta('');
    setDiagnostico('');
    setTratamiento('');
    setFirmaPaciente('');
    setFirmaProfesional('');

    setEditingHistory(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validaciones básicas
    if (!pacienteNombre || !fechaNacimiento) {
      alert('Nombre y fecha de nacimiento son obligatorios');
      return;
    }

    const historyData: MedicalHistoryCreate = {
      paciente_nombre: pacienteNombre,
      edad,
      sexo,
      fecha_nacimiento: fechaNacimiento,
      estado_civil: estadoCivil || undefined,
      domicilio: domicilio || undefined,
      escolaridad: escolaridad || undefined,
      ocupacion: ocupacion || undefined,
      religion: religion || undefined,
      como_supo: comoSupo || undefined,
      alergias,
      alergias_descripcion: alergiasDescripcion || undefined,
      peso: typeof peso === 'number' ? peso : undefined,
      talla: typeof talla === 'number' ? talla : undefined,
      imc: typeof imc === 'number' ? imc : undefined,
      telefono: telefono || undefined,
      correo: correo || undefined,
      antecedentes_heredofamiliares: {
        descripcion: ahDescripcion || undefined,
        hipertension: ahHipertension,
        hipertension_inicio: ahHipertensionInicio || undefined,
        hipertension_tratamiento: ahHipertensionTratamiento || undefined,
        diabetes: ahDiabetes,
        diabetes_inicio: ahDiabetesInicio || undefined,
        diabetes_tratamiento: ahDiabetesTratamiento || undefined,
        cancer: ahCancer,
        cancer_inicio: ahCancerInicio || undefined,
        cancer_tratamiento: ahCancerTratamiento || undefined,
        enf_tiroideas: ahEnfTiroideas,
        enf_tiroideas_inicio: ahEnfTiroideasInicio || undefined,
        enf_tiroideas_tratamiento: ahEnfTiroideasTratamiento || undefined,
        enf_cardiacas: ahEnfCardiacas,
        enf_cardiacas_inicio: ahEnfCardiacasInicio || undefined,
        enf_cardiacas_tratamiento: ahEnfCardiacasTratamiento || undefined,
        otros: ahOtros || undefined
      },
      antecedentes_patologicos: {
        tuberculosis: apTuberculosis,
        tuberculosis_inicio: apTuberculosisInicio || undefined,
        tuberculosis_tratamiento: apTuberculosisTratamiento || undefined,
        vih: apVih,
        vih_inicio: apVihInicio || undefined,
        vih_tratamiento: apVihTratamiento || undefined,
        hepatitis: apHepatitis,
        hepatitis_inicio: apHepatitisInicio || undefined,
        hepatitis_tratamiento: apHepatitisTratamiento || undefined,
        otros: apOtros || undefined
      },
      antecedentes_no_patologicos: {
        descripcion: anpDescripcion || undefined,
        dieta_restringida: anpDietaRestringida || undefined,
        suplementos: anpSuplementos || undefined,
        ejercicio: anpEjercicio || undefined,
        inmunizaciones_completas: anpInmunizacionesCompletas ?? undefined,
        alcohol: anpAlcohol || undefined,
        toxicomanias: anpToxicomanias || undefined,
        tabaquismo: anpTabaquismo || undefined
      },
      antecedentes_gineco_obstetricos: {
        no_aplica: agoNoAplica,
        descripcion: agoDescripcion || undefined,
        menarca: agoMenarca || undefined,
        ritmo: agoRitmo || undefined,
        fecha_ultima_menstruacion: agoFechaUltimaMenstruacion || undefined,
        gestas: typeof agoGestas === 'number' ? agoGestas : undefined,
        partos: typeof agoPartos === 'number' ? agoPartos : undefined,
        cesareas: typeof agoCesareas === 'number' ? agoCesareas : undefined,
        abortos: typeof agoAbortos === 'number' ? agoAbortos : undefined,
        anticonceptivo: agoAnticonceptivo || undefined
      },
      motivo_consulta: motivoConsulta || undefined,
      diagnostico: diagnostico || undefined,
      tratamiento: tratamiento || undefined,
      firma_paciente: firmaPaciente || undefined,
      firma_profesional: firmaProfesional || undefined
    };

    try {
      if (editingHistory?.id) {
        await medicalHistoryService.updateHistory(editingHistory.id, historyData);
        alert('Historial actualizado correctamente');
      } else {
        await medicalHistoryService.createHistory(historyData);
        alert('Historial creado correctamente');
      }

      resetForm();
      setShowForm(false);
      loadHistories();
    } catch (error: any) {
      console.error('Error guardando historial:', error);
      alert(`Error al guardar historial: ${error.message}`);
    }
  };

  const handleEdit = (history: MedicalHistory) => {
    setEditingHistory(history);

    // Cargar datos en el formulario
    setPacienteNombre(history.paciente_nombre);
    setEdad(history.edad);
    setSexo(history.sexo);
    setFechaNacimiento(history.fecha_nacimiento);
    setEstadoCivil(history.estado_civil || '');
    setDomicilio(history.domicilio || '');
    setEscolaridad(history.escolaridad || '');
    setOcupacion(history.ocupacion || '');
    setReligion(history.religion || '');
    setComoSupo(history.como_supo || '');
    setAlergias(history.alergias);
    setAlergiasDescripcion(history.alergias_descripcion || '');
    setPeso(history.peso || '');
    setTalla(history.talla || '');
    setIMC(history.imc || '');
    setTelefono(history.telefono || '');
    setCorreo(history.correo || '');

    // Cargar antecedentes heredofamiliares
    const ah = history.antecedentes_heredofamiliares;
    if (ah) {
      setAhDescripcion(ah.descripcion || '');
      setAhHipertension(ah.hipertension);
      setAhHipertensionInicio(ah.hipertension_inicio || '');
      setAhHipertensionTratamiento(ah.hipertension_tratamiento || '');
      setAhDiabetes(ah.diabetes);
      setAhDiabetesInicio(ah.diabetes_inicio || '');
      setAhDiabetesTratamiento(ah.diabetes_tratamiento || '');
      setAhCancer(ah.cancer);
      setAhCancerInicio(ah.cancer_inicio || '');
      setAhCancerTratamiento(ah.cancer_tratamiento || '');
      setAhEnfTiroideas(ah.enf_tiroideas);
      setAhEnfTiroideasInicio(ah.enf_tiroideas_inicio || '');
      setAhEnfTiroideasTratamiento(ah.enf_tiroideas_tratamiento || '');
      setAhEnfCardiacas(ah.enf_cardiacas);
      setAhEnfCardiacasInicio(ah.enf_cardiacas_inicio || '');
      setAhEnfCardiacasTratamiento(ah.enf_cardiacas_tratamiento || '');
      setAhOtros(ah.otros || '');
    }

    // Cargar antecedentes patológicos
    const ap = history.antecedentes_patologicos;
    if (ap) {
      setApTuberculosis(ap.tuberculosis);
      setApTuberculosisInicio(ap.tuberculosis_inicio || '');
      setApTuberculosisTratamiento(ap.tuberculosis_tratamiento || '');
      setApVih(ap.vih);
      setApVihInicio(ap.vih_inicio || '');
      setApVihTratamiento(ap.vih_tratamiento || '');
      setApHepatitis(ap.hepatitis);
      setApHepatitisInicio(ap.hepatitis_inicio || '');
      setApHepatitisTratamiento(ap.hepatitis_tratamiento || '');
      setApOtros(ap.otros || '');
    }

    // Cargar antecedentes no patológicos
    const anp = history.antecedentes_no_patologicos;
    if (anp) {
      setAnpDescripcion(anp.descripcion || '');
      setAnpDietaRestringida(anp.dieta_restringida || '');
      setAnpSuplementos(anp.suplementos || '');
      setAnpEjercicio(anp.ejercicio || '');
      setAnpInmunizacionesCompletas(anp.inmunizaciones_completas ?? null);
      setAnpAlcohol(anp.alcohol || '');
      setAnpToxicomanias(anp.toxicomanias || '');
      setAnpTabaquismo(anp.tabaquismo || '');
    }

    // Cargar antecedentes gineco-obstétricos
    const ago = history.antecedentes_gineco_obstetricos;
    if (ago) {
      setAgoNoAplica(ago.no_aplica);
      setAgoDescripcion(ago.descripcion || '');
      setAgoMenarca(ago.menarca || '');
      setAgoRitmo(ago.ritmo || '');
      setAgoFechaUltimaMenstruacion(ago.fecha_ultima_menstruacion || '');
      setAgoGestas(ago.gestas || '');
      setAgoPartos(ago.partos || '');
      setAgoCesareas(ago.cesareas || '');
      setAgoAbortos(ago.abortos || '');
      setAgoAnticonceptivo(ago.anticonceptivo || '');
    }

    // Cargar consulta
    setMotivoConsulta(history.motivo_consulta || '');
    setDiagnostico(history.diagnostico || '');
    setTratamiento(history.tratamiento || '');
    setFirmaPaciente(history.firma_paciente || '');
    setFirmaProfesional(history.firma_profesional || '');

    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Está seguro de eliminar este historial médico?')) {
      return;
    }

    try {
      await medicalHistoryService.deleteHistory(id);
      alert('Historial eliminado correctamente');
      loadHistories();
    } catch (error) {
      console.error('Error eliminando historial:', error);
      alert('Error al eliminar historial');
    }
  };

  // Continuará en la siguiente parte...

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/50 dark:border-gray-700/50 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl shadow-lg">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
                Historiales Clínicos
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Gestión completa de historiales médicos
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all duration-200"
          >
            <Plus className="w-5 h-5" />
            Nuevo Historial
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-auto p-4 sm:p-6">
        {showForm ? (
          // Formulario (continuará...)
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                {editingHistory ? 'Editar Historial' : 'Nuevo Historial Clínico'}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">

              {/* SECCIÓN 1: FICHA DE IDENTIFICACIÓN */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('identificacion')}
                  className="w-full flex justify-between items-center p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-700 dark:to-gray-600 hover:from-blue-100 hover:to-purple-100 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-colors"
                >
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Ficha de Identificación
                  </h3>
                  {expandedSections.identificacion ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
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

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Escolaridad
                      </label>
                      <input
                        type="text"
                        value={escolaridad}
                        onChange={(e) => setEscolaridad(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Ocupación
                      </label>
                      <input
                        type="text"
                        value={ocupacion}
                        onChange={(e) => setOcupacion(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Religión
                      </label>
                      <input
                        type="text"
                        value={religion}
                        onChange={(e) => setReligion(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        ¿Cómo supo de nosotros?
                      </label>
                      <input
                        type="text"
                        value={comoSupo}
                        onChange={(e) => setComoSupo(e.target.value)}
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
                  className="w-full flex justify-between items-center p-4 bg-gradient-to-r from-green-50 to-teal-50 dark:from-gray-700 dark:to-gray-600 hover:from-green-100 hover:to-teal-100 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-colors"
                >
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
                    <Activity className="w-5 h-5" />
                    Datos Relevantes
                  </h3>
                  {expandedSections.datosRelevantes ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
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
                        <AlertCircle className="w-5 h-5 text-amber-500" />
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

              {/* SECCIÓN 3: ANTECEDENTES HEREDOFAMILIARES */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('heredofamiliares')}
                  className="w-full flex justify-between items-center p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-gray-700 dark:to-gray-600 hover:from-purple-100 hover:to-pink-100 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-colors"
                >
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                    Antecedentes Heredofamiliares
                  </h3>
                  {expandedSections.heredofamiliares ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </button>

                {expandedSections.heredofamiliares && (
                  <div className="p-4 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Descripción general
                      </label>
                      <textarea
                        value={ahDescripcion}
                        onChange={(e) => setAhDescripcion(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    {/* Hipertensión */}
                    <div className="border-l-4 border-red-400 pl-4">
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          id="ahHipertension"
                          checked={ahHipertension}
                          onChange={(e) => setAhHipertension(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <label htmlFor="ahHipertension" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Hipertensión
                        </label>
                      </div>
                      {ahHipertension && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                          <input
                            type="text"
                            placeholder="Cuándo inició"
                            value={ahHipertensionInicio}
                            onChange={(e) => setAhHipertensionInicio(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Tratamiento"
                            value={ahHipertensionTratamiento}
                            onChange={(e) => setAhHipertensionTratamiento(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                        </div>
                      )}
                    </div>

                    {/* Diabetes */}
                    <div className="border-l-4 border-orange-400 pl-4">
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          id="ahDiabetes"
                          checked={ahDiabetes}
                          onChange={(e) => setAhDiabetes(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <label htmlFor="ahDiabetes" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Diabetes Mellitus
                        </label>
                      </div>
                      {ahDiabetes && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                          <input
                            type="text"
                            placeholder="Cuándo inició"
                            value={ahDiabetesInicio}
                            onChange={(e) => setAhDiabetesInicio(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Tratamiento"
                            value={ahDiabetesTratamiento}
                            onChange={(e) => setAhDiabetesTratamiento(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                        </div>
                      )}
                    </div>

                    {/* Cáncer */}
                    <div className="border-l-4 border-purple-400 pl-4">
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          id="ahCancer"
                          checked={ahCancer}
                          onChange={(e) => setAhCancer(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <label htmlFor="ahCancer" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Cáncer
                        </label>
                      </div>
                      {ahCancer && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                          <input
                            type="text"
                            placeholder="Cuándo inició"
                            value={ahCancerInicio}
                            onChange={(e) => setAhCancerInicio(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Tratamiento"
                            value={ahCancerTratamiento}
                            onChange={(e) => setAhCancerTratamiento(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                        </div>
                      )}
                    </div>

                    {/* Enfermedades Tiroideas */}
                    <div className="border-l-4 border-teal-400 pl-4">
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          id="ahEnfTiroideas"
                          checked={ahEnfTiroideas}
                          onChange={(e) => setAhEnfTiroideas(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <label htmlFor="ahEnfTiroideas" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Enfermedades Tiroideas
                        </label>
                      </div>
                      {ahEnfTiroideas && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                          <input
                            type="text"
                            placeholder="Cuándo inició"
                            value={ahEnfTiroideasInicio}
                            onChange={(e) => setAhEnfTiroideasInicio(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Tratamiento"
                            value={ahEnfTiroideasTratamiento}
                            onChange={(e) => setAhEnfTiroideasTratamiento(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                        </div>
                      )}
                    </div>

                    {/* Enfermedades Cardíacas */}
                    <div className="border-l-4 border-pink-400 pl-4">
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          id="ahEnfCardiacas"
                          checked={ahEnfCardiacas}
                          onChange={(e) => setAhEnfCardiacas(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <label htmlFor="ahEnfCardiacas" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Enfermedades Cardíacas
                        </label>
                      </div>
                      {ahEnfCardiacas && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                          <input
                            type="text"
                            placeholder="Cuándo inició"
                            value={ahEnfCardiacasInicio}
                            onChange={(e) => setAhEnfCardiacasInicio(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Tratamiento"
                            value={ahEnfCardiacasTratamiento}
                            onChange={(e) => setAhEnfCardiacasTratamiento(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Otros antecedentes
                      </label>
                      <textarea
                        value={ahOtros}
                        onChange={(e) => setAhOtros(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* SECCIÓN 4: ANTECEDENTES PATOLÓGICOS */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('patologicos')}
                  className="w-full flex justify-between items-center p-4 bg-gradient-to-r from-red-50 to-orange-50 dark:from-gray-700 dark:to-gray-600 hover:from-red-100 hover:to-orange-100 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-colors"
                >
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                    Antecedentes Personales Patológicos
                  </h3>
                  {expandedSections.patologicos ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </button>

                {expandedSections.patologicos && (
                  <div className="p-4 space-y-4">
                    {/* Tuberculosis */}
                    <div className="border-l-4 border-red-500 pl-4">
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          id="apTuberculosis"
                          checked={apTuberculosis}
                          onChange={(e) => setApTuberculosis(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <label htmlFor="apTuberculosis" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Tuberculosis
                        </label>
                      </div>
                      {apTuberculosis && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                          <input
                            type="text"
                            placeholder="Cuándo inició"
                            value={apTuberculosisInicio}
                            onChange={(e) => setApTuberculosisInicio(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Tratamiento"
                            value={apTuberculosisTratamiento}
                            onChange={(e) => setApTuberculosisTratamiento(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                        </div>
                      )}
                    </div>

                    {/* VIH */}
                    <div className="border-l-4 border-purple-500 pl-4">
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          id="apVih"
                          checked={apVih}
                          onChange={(e) => setApVih(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <label htmlFor="apVih" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          VIH
                        </label>
                      </div>
                      {apVih && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                          <input
                            type="text"
                            placeholder="Cuándo inició"
                            value={apVihInicio}
                            onChange={(e) => setApVihInicio(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Tratamiento"
                            value={apVihTratamiento}
                            onChange={(e) => setApVihTratamiento(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                        </div>
                      )}
                    </div>

                    {/* Hepatitis */}
                    <div className="border-l-4 border-yellow-500 pl-4">
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          id="apHepatitis"
                          checked={apHepatitis}
                          onChange={(e) => setApHepatitis(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <label htmlFor="apHepatitis" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Hepatitis
                        </label>
                      </div>
                      {apHepatitis && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                          <input
                            type="text"
                            placeholder="Cuándo inició"
                            value={apHepatitisInicio}
                            onChange={(e) => setApHepatitisInicio(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Tratamiento"
                            value={apHepatitisTratamiento}
                            onChange={(e) => setApHepatitisTratamiento(e.target.value)}
                            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Otros antecedentes patológicos
                      </label>
                      <textarea
                        value={apOtros}
                        onChange={(e) => setApOtros(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* SECCIÓN 5: ANTECEDENTES NO PATOLÓGICOS */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('noPatologicos')}
                  className="w-full flex justify-between items-center p-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-gray-700 dark:to-gray-600 hover:from-green-100 hover:to-emerald-100 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-colors"
                >
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                    Antecedentes Personales No Patológicos
                  </h3>
                  {expandedSections.noPatologicos ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </button>

                {expandedSections.noPatologicos && (
                  <div className="p-4 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Descripción general
                      </label>
                      <textarea
                        value={anpDescripcion}
                        onChange={(e) => setAnpDescripcion(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Dieta o alimentación restringida
                        </label>
                        <input
                          type="text"
                          value={anpDietaRestringida}
                          onChange={(e) => setAnpDietaRestringida(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Suplementos o vitaminas
                        </label>
                        <input
                          type="text"
                          value={anpSuplementos}
                          onChange={(e) => setAnpSuplementos(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Ejercicio
                        </label>
                        <input
                          type="text"
                          value={anpEjercicio}
                          onChange={(e) => setAnpEjercicio(e.target.value)}
                          placeholder="Ej: 3 veces por semana"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Inmunizaciones completas
                        </label>
                        <select
                          value={anpInmunizacionesCompletas === null ? '' : anpInmunizacionesCompletas.toString()}
                          onChange={(e) => setAnpInmunizacionesCompletas(e.target.value === '' ? null : e.target.value === 'true')}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Seleccionar</option>
                          <option value="true">Sí</option>
                          <option value="false">No</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Alcohol
                        </label>
                        <input
                          type="text"
                          value={anpAlcohol}
                          onChange={(e) => setAnpAlcohol(e.target.value)}
                          placeholder="Ej: Ocasional, frecuente, nunca"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Toxicomanías
                        </label>
                        <input
                          type="text"
                          value={anpToxicomanias}
                          onChange={(e) => setAnpToxicomanias(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Tabaquismo
                        </label>
                        <input
                          type="text"
                          value={anpTabaquismo}
                          onChange={(e) => setAnpTabaquismo(e.target.value)}
                          placeholder="Ej: 5 cigarrillos/día, ex-fumador, nunca"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECCIÓN 6: ANTECEDENTES GINECO-OBSTÉTRICOS */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('ginecoObstetricos')}
                  className="w-full flex justify-between items-center p-4 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-gray-700 dark:to-gray-600 hover:from-pink-100 hover:to-rose-100 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-colors"
                >
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                    Antecedentes Gineco-Obstétricos
                  </h3>
                  {expandedSections.ginecoObstetricos ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </button>

                {expandedSections.ginecoObstetricos && (
                  <div className="p-4 space-y-4">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <input
                        type="checkbox"
                        id="agoNoAplica"
                        checked={agoNoAplica}
                        onChange={(e) => setAgoNoAplica(e.target.checked)}
                        className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                      />
                      <label htmlFor="agoNoAplica" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        No aplica (paciente masculino)
                      </label>
                    </div>

                    {!agoNoAplica && (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Descripción de importancia
                          </label>
                          <textarea
                            value={agoDescripcion}
                            onChange={(e) => setAgoDescripcion(e.target.value)}
                            rows={2}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Menarca (edad primera menstruación)
                            </label>
                            <input
                              type="text"
                              value={agoMenarca}
                              onChange={(e) => setAgoMenarca(e.target.value)}
                              placeholder="Ej: 12 años"
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Ritmo (duración del ciclo)
                            </label>
                            <input
                              type="text"
                              value={agoRitmo}
                              onChange={(e) => setAgoRitmo(e.target.value)}
                              placeholder="Ej: 28 días"
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Fecha última menstruación
                            </label>
                            <input
                              type="date"
                              value={agoFechaUltimaMenstruacion}
                              onChange={(e) => setAgoFechaUltimaMenstruacion(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Gestas
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={agoGestas}
                              onChange={(e) => setAgoGestas(e.target.value ? parseInt(e.target.value) : '')}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Partos
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={agoPartos}
                              onChange={(e) => setAgoPartos(e.target.value ? parseInt(e.target.value) : '')}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Cesáreas
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={agoCesareas}
                              onChange={(e) => setAgoCesareas(e.target.value ? parseInt(e.target.value) : '')}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Abortos
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={agoAbortos}
                              onChange={(e) => setAgoAbortos(e.target.value ? parseInt(e.target.value) : '')}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Método anticonceptivo
                          </label>
                          <input
                            type="text"
                            value={agoAnticonceptivo}
                            onChange={(e) => setAgoAnticonceptivo(e.target.value)}
                            placeholder="Ej: DIU, pastillas, ninguno"
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* SECCIÓN 7: MOTIVO DE CONSULTA Y TRATAMIENTO */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('consulta')}
                  className="w-full flex justify-between items-center p-4 bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-gray-700 dark:to-gray-600 hover:from-indigo-100 hover:to-blue-100 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-colors"
                >
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                    Motivo de Consulta y Tratamiento
                  </h3>
                  {expandedSections.consulta ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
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

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Firma del Paciente
                        </label>
                        <input
                          type="text"
                          value={firmaPaciente}
                          onChange={(e) => setFirmaPaciente(e.target.value)}
                          placeholder="Nombre completo"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Firma del Profesional
                        </label>
                        <input
                          type="text"
                          value={firmaProfesional}
                          onChange={(e) => setFirmaProfesional(e.target.value)}
                          placeholder="Nombre y cédula profesional"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Botones de acción */}
              <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2"
                >
                  <X className="w-4 h-4" />
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all duration-200 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  {editingHistory ? 'Actualizar' : 'Guardar'} Historial
                </button>
              </div>
            </form>
          </div>
        ) : (
          // Lista de historiales
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Buscar por nombre de paciente..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setPage(1);
                    }}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {loading ? (
              <div className="p-12 flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                  <p className="text-gray-600 dark:text-gray-400">Cargando historiales...</p>
                </div>
              </div>
            ) : histories.length === 0 ? (
              <div className="p-12 text-center">
                <FileText className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400">No hay historiales médicos registrados</p>
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-4 text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Crear el primer historial
                </button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-900">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Paciente
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Edad/Sexo
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Fecha Elaboración
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Contacto
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Diagnóstico
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {histories.map((history) => (
                        <tr key={history.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold">
                                {history.paciente_nombre.charAt(0).toUpperCase()}
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                  {history.paciente_nombre}
                                </div>
                                {history.alergias && (
                                  <div className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" />
                                    Alergias
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-300">
                            {history.edad} años / {history.sexo === 'M' ? 'M' : 'F'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {history.fecha_elaboracion ? format(new Date(history.fecha_elaboracion), 'dd/MM/yyyy', { locale: es }) : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900 dark:text-gray-300">
                              {history.telefono || '-'}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {history.correo || '-'}
                            </div>
                          </td>
                          <td className="px-6 py-4 max-w-xs truncate text-sm text-gray-500 dark:text-gray-400">
                            {history.diagnostico || 'Sin diagnóstico'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              onClick={() => handleEdit(history)}
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 mr-4"
                              title="Editar"
                            >
                              <Edit className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => handleDelete(history.id!)}
                              className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                              title="Eliminar"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Paginación */}
                {totalPages > 1 && (
                  <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <div className="text-sm text-gray-700 dark:text-gray-300">
                      Página {page} de {totalPages}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        Anterior
                      </button>
                      <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        Siguiente
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MedicalHistoryManager;
