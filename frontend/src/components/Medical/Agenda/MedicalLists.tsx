/**
 * Ventana de Listas - Vista unificada de pacientes
 * Con búsqueda en tiempo real y agrupación visual
 */
import React, { useState, useEffect, useMemo } from 'react';
import { Search, ChevronDown, ChevronUp, User, Phone, Calendar, FileText, Clock, UserCheck } from 'lucide-react';
import { medicalListsService, PatientListItem } from '../../../services/medicalListsService';
import { cn } from '../../../lib/utils';
import { useDebounce } from '../../../hooks/useDebounce';

const MedicalLists: React.FC = () => {
  const [patients, setPatients] = useState<PatientListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    total_pacientes: 0,
    con_historial: 0,
    solo_citas: 0,
    citas_pendientes: 0,
    proximas_citas: 0
  });

  // Estados de búsqueda y ordenamiento
  const [searchTerm, setSearchTerm] = useState('');
  const [orderBy, setOrderBy] = useState<'nombre' | 'ultima_cita' | 'proxima_cita'>('nombre');
  const [orderDir, setOrderDir] = useState<'asc' | 'desc'>('asc');

  // Estado de vista expandida
  const [expandedPatient, setExpandedPatient] = useState<string | null>(null);

  // Debounce para búsqueda (espera 300ms después de que usuario deja de escribir)
  const debouncedSearch = useDebounce(searchTerm, 300);

  // Cargar datos cuando cambia búsqueda o ordenamiento
  useEffect(() => {
    loadPatients();
    if (!debouncedSearch) {
      loadStats();
    }
  }, [debouncedSearch, orderBy, orderDir]);

  const loadPatients = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await medicalListsService.getPatientsList({
        search: debouncedSearch || undefined,
        order_by: orderBy,
        order_dir: orderDir,
      });

      setPatients(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando datos');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const statsData = await medicalListsService.getPatientsStats();
      setStats(statsData);
    } catch (err) {
      console.warn('No se pudieron cargar las estadísticas:', err);
    }
  };

  // Agrupar pacientes por si tienen historial o no
  const groupedPatients = useMemo(() => {
    const withHistory = patients.filter(p => p.tiene_historial);
    const withoutHistory = patients.filter(p => !p.tiene_historial);

    return { withHistory, withoutHistory };
  }, [patients]);

  const toggleSort = (column: typeof orderBy) => {
    if (orderBy === column) {
      setOrderDir(orderDir === 'asc' ? 'desc' : 'asc');
    } else {
      setOrderBy(column);
      setOrderDir('asc');
    }
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Header con búsqueda y estadísticas */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Lista de Pacientes
          </h2>
          
          {/* Estadísticas rápidas */}
          <div className="flex gap-4 text-sm">
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900 dark:text-white">{stats.total_pacientes}</div>
              <div className="text-gray-500 dark:text-gray-400">Total</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-green-600">{stats.con_historial}</div>
              <div className="text-gray-500 dark:text-gray-400">Con Historial</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-blue-600">{stats.solo_citas}</div>
              <div className="text-gray-500 dark:text-gray-400">Solo Citas</div>
            </div>
          </div>
        </div>

        {/* Barra de búsqueda */}
        <div className="relative">
          <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, teléfono, profesional..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                     bg-white dark:bg-gray-800 text-gray-900 dark:text-white
                     focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {loading && (
            <div className="absolute right-3 top-3">
              <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full" />
            </div>
          )}
        </div>

        {/* Contador de resultados */}
        {searchTerm && (
          <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {patients.length} paciente{patients.length !== 1 ? 's' : ''} encontrado{patients.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {/* Contenido principal */}
      <div className="flex-1 overflow-auto p-4">
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
            <p className="text-red-800 dark:text-red-200">{error}</p>
          </div>
        )}

        {/* Sección: Pacientes CON historial médico */}
        {groupedPatients.withHistory.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
              <FileText className="mr-2 h-5 w-5 text-green-500" />
              Con Historial Médico ({groupedPatients.withHistory.length})
            </h3>
            <PatientTable
              patients={groupedPatients.withHistory}
              orderBy={orderBy}
              orderDir={orderDir}
              onToggleSort={toggleSort}
              expandedPatient={expandedPatient}
              onToggleExpand={setExpandedPatient}
            />
          </div>
        )}

        {/* Sección: Pacientes SIN historial médico */}
        {groupedPatients.withoutHistory.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
              <User className="mr-2 h-5 w-5 text-gray-400" />
              Solo con Cita Agendada ({groupedPatients.withoutHistory.length})
            </h3>
            <PatientTable
              patients={groupedPatients.withoutHistory}
              orderBy={orderBy}
              orderDir={orderDir}
              onToggleSort={toggleSort}
              expandedPatient={expandedPatient}
              onToggleExpand={setExpandedPatient}
            />
          </div>
        )}

        {/* Mensaje cuando no hay resultados */}
        {patients.length === 0 && !loading && !error && (
          <div className="text-center py-12">
            <User className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              {searchTerm ? 'No se encontraron pacientes' : 'No hay pacientes registrados'}
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              {searchTerm 
                ? 'Intenta con otros términos de búsqueda'
                : 'Los pacientes aparecerán aquí cuando se agenden citas'
              }
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

// Componente de tabla reutilizable
const PatientTable: React.FC<{
  patients: PatientListItem[];
  orderBy: string;
  orderDir: 'asc' | 'desc';
  onToggleSort: (column: any) => void;
  expandedPatient: string | null;
  onToggleExpand: (id: string | null) => void;
}> = ({ patients, orderBy, orderDir, onToggleSort, expandedPatient, onToggleExpand }) => {

  const SortIcon = ({ column }: { column: string }) => {
    if (orderBy !== column) return null;
    return orderDir === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />;
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-800">
          <tr>
            <th
              onClick={() => onToggleSort('nombre')}
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <div className="flex items-center space-x-1">
                <span>Nombre</span>
                <SortIcon column="nombre" />
              </div>
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
              ID Historial
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
              Teléfono
            </th>
            <th onClick={() => onToggleSort('ultima_cita')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700">
              <div className="flex items-center space-x-1">
                <span>Última Cita</span>
                <SortIcon column="ultima_cita" />
              </div>
            </th>
            <th onClick={() => onToggleSort('proxima_cita')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700">
              <div className="flex items-center space-x-1">
                <span>Próxima Cita</span>
                <SortIcon column="proxima_cita" />
              </div>
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
              Profesional
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
              Estado
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
          {patients.map((patient, idx) => (
            <PatientRow
              key={`${patient.paciente_nombre}-${idx}`}
              patient={patient}
              isExpanded={expandedPatient === `${patient.paciente_nombre}-${idx}`}
              onToggle={() => onToggleExpand(
                expandedPatient === `${patient.paciente_nombre}-${idx}`
                  ? null
                  : `${patient.paciente_nombre}-${idx}`
              )}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Fila de paciente con vista expandida
const PatientRow: React.FC<{
  patient: PatientListItem;
  isExpanded: boolean;
  onToggle: () => void;
}> = ({ patient, isExpanded, onToggle }) => {
  return (
    <>
      <tr className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
          <div className="flex items-center">
            <User className="mr-2 h-4 w-4 text-gray-400" />
            {patient.paciente_nombre}
          </div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
          {patient.historial_id || '-'}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
          {patient.paciente_id || '-'}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
          {medicalListsService.formatDate(patient.ultima_cita_fecha)}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
          {medicalListsService.formatDate(patient.proxima_cita_fecha)}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
          {patient.profesional || '-'}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm">
          <span className={cn(
            "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
            medicalListsService.getEstadoColor(patient.estado_cita)
          )}>
            {medicalListsService.getEstadoText(patient.estado_cita)}
          </span>
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm">
          <button
            onClick={onToggle}
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            {isExpanded ? 'Cerrar' : 'Ver más'}
          </button>
        </td>
      </tr>

      {/* Fila expandida con todos los detalles */}
      {isExpanded && (
        <tr className="bg-blue-50 dark:bg-blue-900/20">
          <td colSpan={8} className="px-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Información de Contacto</h4>
                <div className="space-y-1">
                  <p><span className="font-medium">Teléfono:</span> {patient.paciente_id || 'No registrado'}</p>
                  <p><span className="font-medium">ID Paciente:</span> {patient.paciente_id || 'No asignado'}</p>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Historial de Citas</h4>
                <div className="space-y-1">
                  <p><span className="font-medium">Total de citas:</span> {patient.total_citas}</p>
                  <p><span className="font-medium">Total de sesiones:</span> {patient.total_sesiones}</p>
                  <p><span className="font-medium">Próxima sesión:</span> {medicalListsService.formatDate(patient.proxima_sesion_fecha)}</p>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Estado y Profesional</h4>
                <div className="space-y-1">
                  <p><span className="font-medium">Profesional:</span> {patient.profesional || 'No asignado'}</p>
                  <p><span className="font-medium">Estado:</span> {medicalListsService.getEstadoText(patient.estado_cita)}</p>
                  <p><span className="font-medium">Historial:</span> {patient.tiene_historial ? 'Sí' : 'No'}</p>
                </div>
              </div>
            </div>

            {/* Acciones adicionales */}
            <div className="mt-4 flex gap-2">
              <button className="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm font-medium">
                Ver historial médico completo →
              </button>
              <button className="text-green-600 hover:text-green-800 dark:text-green-400 text-sm font-medium">
                Agendar nueva cita →
              </button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default MedicalLists;