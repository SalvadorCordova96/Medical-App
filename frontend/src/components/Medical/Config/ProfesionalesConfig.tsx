/**
 * ProfesionalesConfig - Componente para gestión de profesionales de salud
 * Parte del sistema de configuraciones médicas
 */

import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, UserCheck, UserX } from 'lucide-react';

interface Profesional {
  id: number;
  nombre: string;
  especialidad?: string;
  email?: string;
  telefono?: string;
  activo: boolean;
  created_at: string;
  updated_at: string;
}

interface ProfesionalForm {
  nombre: string;
  especialidad?: string;
  email?: string;
  telefono?: string;
}

const ProfesionalesConfig: React.FC = () => {
  const [profesionales, setProfesionales] = useState<Profesional[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<ProfesionalForm>({
    nombre: '',
    especialidad: '',
    email: '',
    telefono: ''
  });

  // Cargar profesionales
  const loadProfesionales = async () => {
    try {
      setLoading(true);
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const response = await fetch(`${apiUrl}/api/v1/medical/profesionales?limit=100`);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Error desconocido' }));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }
      
      const data = await response.json();
      setProfesionales(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando profesionales');
    } finally {
      setLoading(false);
    }
  };

  // Crear o actualizar profesional
  const saveProfesional = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const url = editingId 
        ? `${apiUrl}/api/v1/medical/profesionales/${editingId}`
        : `${apiUrl}/api/v1/medical/profesionales`;
      
      const method = editingId ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Error desconocido' }));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }
      
      // Limpiar formulario y recargar
      setFormData({ nombre: '', especialidad: '', email: '', telefono: '' });
      setShowForm(false);
      setEditingId(null);
      await loadProfesionales();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error guardando profesional');
    }
  };

  // Eliminar profesional (soft delete)
  const deleteProfesional = async (id: number) => {
    if (!confirm('¿Está seguro de que desea desactivar este profesional?')) return;
    
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const response = await fetch(`${apiUrl}/api/v1/medical/profesionales/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Error desconocido' }));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }
      
      await loadProfesionales();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error eliminando profesional');
    }
  };

  // Editar profesional
  const editProfesional = (profesional: Profesional) => {
    setFormData({
      nombre: profesional.nombre,
      especialidad: profesional.especialidad || '',
      email: profesional.email || '',
      telefono: profesional.telefono || ''
    });
    setEditingId(profesional.id);
    setShowForm(true);
  };

  // Filtrar profesionales
  const filteredProfesionales = profesionales.filter(profesional =>
    profesional.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (profesional.especialidad && profesional.especialidad.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  useEffect(() => {
    loadProfesionales();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Cargando profesionales...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">
          Gestión de Profesionales
        </h3>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setEditingId(null);
            setFormData({ nombre: '', especialidad: '', email: '', telefono: '' });
          }}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4 mr-2" />
          Agregar Profesional
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Búsqueda */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar profesionales..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white p-6 border border-gray-200 rounded-lg shadow-sm">
          <h4 className="text-md font-medium mb-4">
            {editingId ? 'Editar Profesional' : 'Nuevo Profesional'}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre *
              </label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Dr. Juan Pérez"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Especialidad
              </label>
              <input
                type="text"
                value={formData.especialidad}
                onChange={(e) => setFormData({ ...formData, especialidad: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Cardiología, Medicina General..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="profesional@clinica.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                value={formData.telefono}
                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="+52 55 1234-5678"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-2 mt-4">
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setFormData({ nombre: '', especialidad: '', email: '', telefono: '' });
              }}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={saveProfesional}
              disabled={!formData.nombre.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {editingId ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </div>
      )}

      {/* Lista de profesionales */}
      <div className="space-y-3">
        {filteredProfesionales.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {searchTerm ? 'No se encontraron profesionales' : 'No hay profesionales registrados'}
          </div>
        ) : (
          filteredProfesionales.map((profesional) => (
            <div
              key={profesional.id}
              className="bg-white p-4 border border-gray-200 rounded-lg shadow-sm"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h4 className="text-lg font-medium text-gray-900">
                      {profesional.nombre}
                    </h4>
                    {profesional.activo ? (
                      <UserCheck className="h-4 w-4 text-green-500" title="Activo" />
                    ) : (
                      <UserX className="h-4 w-4 text-red-500" title="Inactivo" />
                    )}
                  </div>
                  {profesional.especialidad && (
                    <p className="text-gray-600 text-sm mt-1">
                      Especialidad: {profesional.especialidad}
                    </p>
                  )}
                  <div className="flex space-x-4 text-sm text-gray-500 mt-2">
                    {profesional.email && (
                      <span>Email: {profesional.email}</span>
                    )}
                    {profesional.telefono && (
                      <span>Tel: {profesional.telefono}</span>
                    )}
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => editProfesional(profesional)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Editar"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteProfesional(profesional.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Desactivar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ProfesionalesConfig;