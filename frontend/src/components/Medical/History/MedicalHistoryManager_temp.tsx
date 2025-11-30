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
              {/* La continuación del formulario va en el siguiente archivo... */}
            </form>
          </div>
        ) : (
          // Lista de historiales (continuará...)
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl overflow-hidden">
            {/* ... */}
          </div>
        )}
      </div>
    </div>
  );
};

export default MedicalHistoryManager;
