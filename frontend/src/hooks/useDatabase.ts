// Hook personalizado para manejo de base de datos
import { useState, useCallback, useEffect } from 'react';
import { DatabaseItem, FilterOptions, DBOperationRequest } from '../types/chat';
import { apiService } from '../services/api';
import { useToast } from './useToast';

export const useDatabase = () => {
  const [items, setItems] = useState<DatabaseItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);

  const { success, error: showError } = useToast();

  // Cargar datos iniciales
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Cargar todas las categorías
      const categoriesData = await apiService.getDatabaseCategories();
      setCategories(categoriesData);

      // Cargar todos los tags
      const tagsData = await apiService.getAllTags();
      setTags(tagsData);

      // Cargar estadísticas
      const statsData = await apiService.getDatabaseStats();
      setStats(statsData);

      // Cargar elementos (operación retrieve sin filtros)
      const request: DBOperationRequest = {
        operation: 'retrieve',
        user_id: 'default-user',
      };

      const response = await apiService.executeDatabaseOperation(request);

      if (response.success && response.data) {
        // Asegurar que data es un array
        const dataArray = Array.isArray(response.data) ? response.data : [];
        setItems(dataArray);
      } else {
        // Si no hay datos, inicializar con array vacío
        setItems([]);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error desconocido';
      setError(errorMessage);
      showError('Error de carga', errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  // Cargar datos al inicializar
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Guardar nuevo elemento
  const saveItem = useCallback(async (data: Partial<DatabaseItem>) => {
    setIsLoading(true);
    setError(null);

    try {
      const request: DBOperationRequest = {
        operation: 'save',
        user_id: 'default-user',
        data: {
          title: data.title,
          content: data.content,
          category: data.category,
          tags: data.tags || [],
          metadata: data.metadata || {},
        },
      };

      const response = await apiService.executeDatabaseOperation(request);

      if (response.success) {
        setItems(prev => [response.data, ...prev]);
        success('Elemento guardado', `El elemento "${data.title}" se ha guardado correctamente`);
        return response.data;
      } else {
        throw new Error(response.error || 'Error guardando elemento');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error guardando elemento';
      setError(errorMessage);
      showError('Error de guardado', errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [success, showError]);

  // Actualizar elemento
  const updateItem = useCallback(async (id: string, data: Partial<DatabaseItem>) => {
    setIsLoading(true);
    setError(null);

    try {
      const request: DBOperationRequest = {
        operation: 'update',
        user_id: 'default-user',
        data: {
          id,
          ...data,
        },
      };

      const response = await apiService.executeDatabaseOperation(request);

      if (response.success) {
        setItems(prev => prev.map(item =>
          item.id === id ? response.data : item
        ));
        success('Elemento actualizado', `El elemento "${data.title || 'elemento'}" se ha actualizado correctamente`);
        return response.data;
      } else {
        throw new Error(response.error || 'Error actualizando elemento');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error actualizando elemento';
      setError(errorMessage);
      showError('Error de actualización', errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [success, showError]);

  // Eliminar elemento
  const deleteItem = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const itemToDelete = items.find(item => item.id === id);

      const request: DBOperationRequest = {
        operation: 'delete',
        user_id: 'default-user',
        data: { id },
      };

      const response = await apiService.executeDatabaseOperation(request);

      if (response.success) {
        setItems(prev => prev.filter(item => item.id !== id));
        success('Elemento eliminado', `El elemento "${itemToDelete?.title || 'elemento'}" se ha eliminado correctamente`);
        return true;
      } else {
        throw new Error(response.error || 'Error eliminando elemento');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error eliminando elemento';
      setError(errorMessage);
      showError('Error de eliminación', errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [items, success, showError]);

  // Buscar elementos
  const searchItems = useCallback(async (query: string) => {
    if (!query.trim()) {
      return items;
    }

    setIsLoading(true);
    setError(null);

    try {
      const request: DBOperationRequest = {
        operation: 'retrieve',
        user_id: 'default-user',
        query: query.trim(),
      };

      const response = await apiService.executeDatabaseOperation(request);

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error || 'Error en búsqueda');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error en búsqueda';
      setError(errorMessage);

      // Búsqueda local como fallback
      return items.filter(item =>
        item.title.toLowerCase().includes(query.toLowerCase()) ||
        item.content.toString().toLowerCase().includes(query.toLowerCase()) ||
        item.category.toLowerCase().includes(query.toLowerCase()) ||
        item.tags.some(tag => tag.toLowerCase().includes(query.toLowerCase()))
      );
    } finally {
      setIsLoading(false);
    }
  }, [items]);

  // Filtrar elementos
  const filterItems = useCallback((filters: FilterOptions) => {
    let filtered = [...items];

    // Filtrar por búsqueda
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(searchTerm) ||
        item.content.toString().toLowerCase().includes(searchTerm) ||
        item.category.toLowerCase().includes(searchTerm) ||
        item.tags.some(tag => tag.toLowerCase().includes(searchTerm))
      );
    }

    // Filtrar por categoría
    if (filters.category) {
      filtered = filtered.filter(item => item.category === filters.category);
    }

    // Filtrar por tags
    if (filters.tags && filters.tags.length > 0) {
      filtered = filtered.filter(item =>
        filters.tags!.some(tag => item.tags.includes(tag))
      );
    }

    // Filtrar por rango de fechas
    if (filters.dateRange) {
      const { start, end } = filters.dateRange;
      const startDate = new Date(start);
      const endDate = new Date(end);

      filtered = filtered.filter(item => {
        const createdAt = new Date(item.created_at);
        return createdAt >= startDate && createdAt <= endDate;
      });
    }

    return filtered;
  }, [items]);

  // Obtener elemento por ID
  const getItem = useCallback((id: string) => {
    return items.find(item => item.id === id);
  }, [items]);

  // Exportar datos
  const exportData = useCallback(async (format: 'json' | 'csv' = 'json') => {
    try {
      const response = await apiService.exportDatabaseData(format);

      if (response.success) {
        // Crear y descargar archivo
        const timestamp = new Date().toISOString().split('T')[0];
        const filename = `cognita-database-${timestamp}.${format}`;

        const content = format === 'json'
          ? JSON.stringify(response.data, null, 2)
          : convertToCSV(response.data);

        const blob = new Blob([content], {
          type: format === 'json' ? 'application/json' : 'text/csv'
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        success('Datos exportados', `Los datos se han exportado en formato ${format.toUpperCase()}`);
      } else {
        throw new Error(response.error || 'Error exportando datos');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error exportando datos';
      showError('Error de exportación', errorMessage);
    }
  }, [success, showError]);

  // Convertir datos a CSV
  const convertToCSV = (data: DatabaseItem[]): string => {
    if (!data.length) return '';

    const headers = ['ID', 'Título', 'Categoría', 'Tags', 'Creado', 'Actualizado'];
    const rows = data.map(item => [
      item.id,
      `"${item.title}"`,
      item.category,
      `"${item.tags.join(', ')}"`,
      item.created_at,
      item.updated_at,
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  };

  // Importar datos
  const importData = useCallback(async (data: any[]) => {
    try {
      const response = await apiService.importDatabaseData(data);

      if (response.success) {
        success('Datos importados', `Se importaron ${response.data.imported} elementos correctamente`);

        if (response.data.errors.length > 0) {
          showError('Errores de importación', `Se encontraron ${response.data.errors.length} errores`);
        }

        // Recargar datos
        await loadData();
      } else {
        throw new Error('Error en importación');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error importando datos';
      showError('Error de importación', errorMessage);
    }
  }, [success, showError, loadData]);

  // Limpiar base de datos
  const clearDatabase = useCallback(async () => {
    try {
      const response = await apiService.clearDatabase();

      if (response.success) {
        success('Base de datos limpiada', response.data.message);
        await loadData();
      } else {
        throw new Error(response.error || 'Error limpiando base de datos');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error limpiando base de datos';
      showError('Error de limpieza', errorMessage);
    }
  }, [success, showError, loadData]);

  // Validar datos
  const validateData = useCallback(async () => {
    try {
      const response = await apiService.validateDatabaseData();

      if (response.success) {
        const { stats } = response.data;
        success('Validación completada',
          `${stats.valid_items} de ${stats.total_items} elementos son válidos`
        );
        return response.data;
      } else {
        showError('Error de validación', response.error || 'Error desconocido');
        return null;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error validando datos';
      showError('Error de validación', errorMessage);
      return null;
    }
  }, [success, showError]);

  return {
    // Estado
    items,
    categories,
    tags,
    isLoading,
    error,
    stats,

    // Operaciones CRUD
    saveItem,
    updateItem,
    deleteItem,
    getItem,

    // Búsqueda y filtrado
    searchItems,
    filterItems,

    // Utilidades
    loadData,
    exportData,
    importData,
    clearDatabase,
    validateData,

    // Estado management
    setError,
    setItems,
  };
};