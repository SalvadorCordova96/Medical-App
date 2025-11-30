/**
 * ServiciosConfig - Componente para gestión de servicios/tratamientos médicos
 * Parte del sistema de configuraciones médicas
 */

import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, CheckCircle, XCircle, DollarSign } from 'lucide-react';

interface Servicio {
  id: number;
  nombre: string;
  precio: number;
  descripcion?: string;
  activo: boolean;
  created_at?: string;
  updated_at?: string;
}

interface ServicioForm {
  nombre: string;
  precio: number;
  descripcion?: string;
}

const ServiciosConfig: React.FC = () => {
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<ServicioForm>({
    nombre: '',
    precio: 0,
    descripcion: ''
  });

  // Cargar servicios
  const loadServicios = async () => {
    try {
      setLoading(true);
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const response = await fetch(`${apiUrl}/api/v1/medical/servicios`);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Error desconocido' }));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }
      
      const data = await response.json();
      setServicios(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando servicios');
    } finally {
      setLoading(false);
    }
  };

  // Crear o actualizar servicio
  const saveServicio = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const url = editingId 
        ? `${apiUrl}/api/v1/medical/servicios/${editingId}`
        : `${apiUrl}/api/v1/medical/servicios`;
      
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
      setFormData({ nombre: '', precio: 0, descripcion: '' });
      setShowForm(false);
      setEditingId(null);
      await loadServicios();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error guardando servicio');
    }
  };

  // Eliminar servicio (soft delete)
  const deleteServicio = async (id: number) => {
    if (!confirm('¿Está seguro de que desea desactivar este servicio?')) return;
    
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const response = await fetch(`${apiUrl}/api/v1/medical/servicios/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Error desconocido' }));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }
      
      await loadServicios();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error eliminando servicio');
    }
  };

  // Editar servicio
  const editServicio = (servicio: Servicio) => {
    setFormData({
      nombre: servicio.nombre,
      precio: typeof servicio.precio === 'string' ? parseFloat(servicio.precio) : servicio.precio,
      descripcion: servicio.descripcion || ''
    });
    setEditingId(servicio.id);
    setShowForm(true);
  };

  // Filtrar servicios
  const filteredServicios = servicios.filter(servicio =>
    servicio.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (servicio.descripcion && servicio.descripcion.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  useEffect(() => {
    loadServicios();
  }, []);

  // Formatear precio
  const formatPrice = (precio: number): string => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(precio);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Cargando servicios...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">
          Gestión de Servicios/Tratamientos
        </h3>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setEditingId(null);
            setFormData({ nombre: '', precio: 0, descripcion: '' });
          }}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4 mr-2" />
          Agregar Servicio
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
          placeholder="Buscar servicios..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white p-6 border border-gray-200 rounded-lg shadow-sm">
          <h4 className="text-md font-medium mb-4">
            {editingId ? 'Editar Servicio' : 'Nuevo Servicio'}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre del Servicio *
              </label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Consulta General, Limpieza Dental..."
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Precio *
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.precio}
                  onChange={(e) => setFormData({ ...formData, precio: parseFloat(e.target.value) || 0 })}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0.00"
                  required
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descripción
              </label>
              <textarea
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Descripción del servicio o tratamiento..."
                rows={3}
              />
            </div>
          </div>
          <div className="flex justify-end space-x-2 mt-4">
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setFormData({ nombre: '', precio: 0, descripcion: '' });
              }}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={saveServicio}
              disabled={!formData.nombre.trim() || formData.precio <= 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {editingId ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </div>
      )}

      {/* Lista de servicios */}
      <div className="space-y-3">
        {filteredServicios.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {searchTerm ? 'No se encontraron servicios' : 'No hay servicios registrados'}
          </div>
        ) : (
          filteredServicios.map((servicio) => (
            <div
              key={servicio.id}
              className="bg-white p-4 border border-gray-200 rounded-lg shadow-sm"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h4 className="text-lg font-medium text-gray-900">
                      {servicio.nombre}
                    </h4>
                    {servicio.activo ? (
                      <CheckCircle className="h-4 w-4 text-green-500" title="Activo" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" title="Inactivo" />
                    )}
                  </div>
                  <div className="flex items-center space-x-4 mt-2">
                    <span className="text-lg font-semibold text-green-600">
                      {formatPrice(typeof servicio.precio === 'string' ? parseFloat(servicio.precio) : servicio.precio)}
                    </span>
                  </div>
                  {servicio.descripcion && (
                    <p className="text-gray-600 text-sm mt-2">
                      {servicio.descripcion}
                    </p>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => editServicio(servicio)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Editar"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteServicio(servicio.id)}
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

export default ServiciosConfig;