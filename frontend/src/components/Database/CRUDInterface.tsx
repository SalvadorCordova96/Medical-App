// Interfaz CRUD para la base de datos
import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Download, 
  Upload, 
  Edit, 
  Trash2, 
  Save,
  X,
  Database,
  Tag,
  Calendar,
  FileText
} from 'lucide-react';
import { useDatabase } from '../../hooks/useDatabase';
import { useToast } from '../../hooks/useToast';
import { DatabaseItem, FilterOptions } from '../../types/chat';
import { formatDate, getCategoryColor, truncateText } from '../../utils/helpers';
import { Card, CardHeader, CardContent, CardFooter } from '../UI/Card';
import Button from '../UI/Button';
import { Modal, ModalFooter } from '../UI/Modal';
import Input from '../UI/Input';
import { cn } from '../../lib/utils';

const CRUDInterface: React.FC = () => {
  const {
    items,
    categories,
    tags,
    isLoading,
    error,
    saveItem,
    updateItem,
    deleteItem,
    searchItems,
    filterItems,
    exportData,
    importData,
  } = useDatabase();

  const { success, error: showError } = useToast();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<DatabaseItem | null>(null);
  const [filteredItems, setFilteredItems] = useState<DatabaseItem[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  // Filtrar elementos cuando cambian los filtros
  useEffect(() => {
    const filters: FilterOptions = {
      search: searchQuery,
      category: selectedCategory,
      tags: selectedTags,
    };

    const filtered = filterItems(filters);
    setFilteredItems(filtered);
  }, [items, searchQuery, selectedCategory, selectedTags, filterItems]);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
  };

  const handleCreateItem = async (data: Partial<DatabaseItem>) => {
    try {
      await saveItem(data);
      setShowCreateModal(false);
      success('Elemento creado', 'El elemento se ha guardado correctamente');
    } catch (err) {
      showError('Error', 'No se pudo crear el elemento');
    }
  };

  const handleEditItem = async (data: Partial<DatabaseItem>) => {
    if (!editingItem) return;
    
    try {
      await updateItem(editingItem.id, data);
      setShowEditModal(false);
      setEditingItem(null);
      success('Elemento actualizado', 'Los cambios se han guardado correctamente');
    } catch (err) {
      showError('Error', 'No se pudo actualizar el elemento');
    }
  };

  const handleDeleteItem = async (item: DatabaseItem) => {
    if (confirm(`¿Estás seguro de que deseas eliminar "${item.title}"?`)) {
      try {
        await deleteItem(item.id);
        success('Elemento eliminado', 'El elemento se ha eliminado correctamente');
      } catch (err) {
        showError('Error', 'No se pudo eliminar el elemento');
      }
    }
  };

  const handleExport = (format: 'json' | 'csv') => {
    try {
      exportData(format);
      success('Exportación completada', `Datos exportados en formato ${format.toUpperCase()}`);
    } catch (err) {
      showError('Error', 'No se pudieron exportar los datos');
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        let data: any[];
        
        if (file.name.endsWith('.json')) {
          data = JSON.parse(content);
        } else {
          // Manejo básico de CSV
          const lines = content.split('\n');
          data = lines.slice(1).map((line, index) => {
            const [id, title, category, tags, created_at, updated_at] = line.split(',');
            return {
              id: id || `import-${Date.now()}-${index}`,
              title: title?.replace(/"/g, '') || `Elemento ${index + 1}`,
              content: { imported: true },
              category: category?.replace(/"/g, '') || 'importado',
              tags: tags?.replace(/"/g, '').split(',').filter(Boolean) || [],
              created_at: created_at || new Date().toISOString(),
              updated_at: updated_at || new Date().toISOString(),
            };
          });
        }
        
        await importData(data);
        event.target.value = '';
      } catch (err) {
        showError('Error', 'No se pudo importar el archivo');
      }
    };
    reader.readAsText(file);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  if (isLoading && items.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Cargando datos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Header con controles */}
      <div className="bg-white/80 dark:bg-gray-800/80 border-b border-gray-200/50 dark:border-gray-700/50 backdrop-blur-lg p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <Database className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Gestión de Base de Datos
            </h2>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCreateModal(true)}
              leftIcon={<Plus size={16} />}
            >
              Nuevo
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              leftIcon={<Filter size={16} />}
            >
              Filtros
            </Button>
          </div>
        </div>

        {/* Barra de búsqueda */}
        <div className="flex items-center space-x-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Buscar en la base de datos..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport('json')}
              leftIcon={<Download size={16} />}
              title="Exportar JSON"
            >
              JSON
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport('csv')}
              leftIcon={<Download size={16} />}
              title="Exportar CSV"
            >
              CSV
            </Button>
            
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".json,.csv"
                onChange={handleImport}
                className="hidden"
              />
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Upload size={16} />}
                title="Importar datos"
              >
                Importar
              </Button>
            </label>
          </div>
        </div>

        {/* Filtros */}
        {showFilters && (
          <div className="mt-4 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg space-y-3">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Categorías:
              </span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              >
                <option value="">Todas</option>
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
                Tags:
              </span>
              <div className="flex flex-wrap gap-2">
                {tags.map(tag => (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={cn(
                      'px-2 py-1 text-xs rounded-full border transition-colors',
                      selectedTags.includes(tag)
                        ? 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700'
                    )}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Lista de elementos */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredItems.length === 0 ? (
          <div className="text-center py-12">
            <Database className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              {searchQuery || selectedCategory || selectedTags.length > 0 
                ? 'No se encontraron elementos' 
                : 'No hay elementos en la base de datos'
              }
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {searchQuery || selectedCategory || selectedTags.length > 0 
                ? 'Intenta ajustar los filtros de búsqueda'
                : 'Comienza creando tu primer elemento'
              }
            </p>
            <Button
              onClick={() => setShowCreateModal(true)}
              leftIcon={<Plus size={16} />}
            >
              Crear Primer Elemento
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => (
              <Card key={item.id} variant="glass" hover>
                <CardContent className="p-4">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white line-clamp-2">
                      {item.title}
                    </h3>
                    <div className="flex items-center space-x-1 ml-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingItem(item);
                          setShowEditModal(true);
                        }}
                        className="p-1 h-8 w-8"
                        title="Editar"
                      >
                        <Edit size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteItem(item)}
                        className="p-1 h-8 w-8 text-red-600 hover:text-red-700"
                        title="Eliminar"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>

                  {/* Contenido */}
                  <div className="mb-3">
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
                      {typeof item.content === 'string' 
                        ? truncateText(item.content, 100)
                        : truncateText(JSON.stringify(item.content), 100)
                      }
                    </p>
                  </div>

                  {/* Metadata */}
                  <div className="space-y-2">
                    {/* Categoría */}
                    <div className="flex items-center space-x-2">
                      <Tag className="w-4 h-4 text-gray-400" />
                      <span className={cn(
                        'px-2 py-1 text-xs rounded-full font-medium',
                        getCategoryColor(item.category)
                      )}>
                        {item.category}
                      </span>
                    </div>

                    {/* Tags */}
                    {item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {item.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded dark:bg-gray-700 dark:text-gray-300"
                          >
                            {tag}
                          </span>
                        ))}
                        {item.tags.length > 3 && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            +{item.tags.length - 3} más
                          </span>
                        )}
                      </div>
                    )}

                    {/* Fecha */}
                    <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(item.created_at)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Modales se implementarán en componentes separados por brevedad */}
      
      {/* Modal de Crear */}
      {showCreateModal && (
        <Modal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          title="Crear Nuevo Elemento"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget as HTMLFormElement);
              const data = {
                title: formData.get('title') as string,
                content: { description: formData.get('content') as string },
                category: formData.get('category') as string,
                tags: (formData.get('tags') as string).split(',').map(tag => tag.trim()).filter(Boolean)
              };
              handleCreateItem(data);
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Título
              </label>
              <Input
                id="title"
                name="title"
                type="text"
                placeholder="Ingresa el título del elemento"
                required
              />
            </div>
            
            <div>
              <label htmlFor="content" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Descripción
              </label>
              <textarea
                id="content"
                name="content"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
                rows={3}
                placeholder="Ingresa la descripción del elemento"
                required
              />
            </div>
            
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Categoría
              </label>
              <select
                id="category"
                name="category"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
                required
              >
                <option value="">Selecciona una categoría</option>
                <option value="documentos">Documentos</option>
                <option value="código">Código</option>
                <option value="notas">Notas</option>
                <option value="configuración">Configuración</option>
              </select>
            </div>
            
            <div>
              <label htmlFor="tags" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Etiquetas (separadas por comas)
              </label>
              <Input
                id="tags"
                name="tags"
                type="text"
                placeholder="ejemplo: react, typescript, frontend"
              />
            </div>
            
            <ModalFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">
                <Save className="w-4 h-4 mr-2" />
                Crear Elemento
              </Button>
            </ModalFooter>
          </form>
        </Modal>
      )}
      
      {/* Modal de Editar */}
      {showEditModal && editingItem && (
        <Modal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setEditingItem(null);
          }}
          title="Editar Elemento"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget as HTMLFormElement);
              const data = {
                title: formData.get('title') as string,
                content: { description: formData.get('content') as string },
                category: formData.get('category') as string,
                tags: (formData.get('tags') as string).split(',').map(tag => tag.trim()).filter(Boolean)
              };
              handleEditItem(data);
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="edit-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Título
              </label>
              <Input
                id="edit-title"
                name="title"
                type="text"
                defaultValue={editingItem.title}
                placeholder="Ingresa el título del elemento"
                required
              />
            </div>
            
            <div>
              <label htmlFor="edit-content" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Descripción
              </label>
              <textarea
                id="edit-content"
                name="content"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
                rows={3}
                defaultValue={editingItem.content?.description || ''}
                placeholder="Ingresa la descripción del elemento"
                required
              />
            </div>
            
            <div>
              <label htmlFor="edit-category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Categoría
              </label>
              <select
                id="edit-category"
                name="category"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
                defaultValue={editingItem.category}
                required
              >
                <option value="">Selecciona una categoría</option>
                <option value="documentos">Documentos</option>
                <option value="código">Código</option>
                <option value="notas">Notas</option>
                <option value="configuración">Configuración</option>
              </select>
            </div>
            
            <div>
              <label htmlFor="edit-tags" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Etiquetas (separadas por comas)
              </label>
              <Input
                id="edit-tags"
                name="tags"
                type="text"
                defaultValue={editingItem.tags.join(', ')}
                placeholder="ejemplo: react, typescript, frontend"
              />
            </div>
            
            <ModalFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingItem(null);
                }}
              >
                Cancelar
              </Button>
              <Button type="submit">
                <Save className="w-4 h-4 mr-2" />
                Guardar Cambios
              </Button>
            </ModalFooter>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default CRUDInterface;