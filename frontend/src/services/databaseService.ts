// Servicio de base de datos para Cognita AI (versión simplificada)
import { DatabaseItem, DBOperationRequest as AppDBRequest } from '../types/chat';
import { DBOperationRequest, DBOperationResponse } from '../types/api';
import { generateId, simulateDelay, validateForm } from '../utils/helpers';
import { MOCK_DATABASE_ITEMS } from '../utils/constants';

class DatabaseService {
  private items: DatabaseItem[] = [...MOCK_DATABASE_ITEMS];

  async executeOperation(request: AppDBRequest): Promise<DBOperationResponse> {
    await simulateDelay(300, 800);

    try {
      let result: any;

      switch (request.operation) {
        case 'save':
          result = await this.saveItem(request);
          break;
        case 'retrieve':
          result = await this.retrieveItem(request);
          break;
        case 'update':
          result = await this.updateItem(request);
          break;
        case 'delete':
          result = await this.deleteItem(request);
          break;
        default:
          throw new Error(`Operación no válida: ${request.operation}`);
      }

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Error desconocido',
      };
    }
  }

  private async saveItem(request: AppDBRequest): Promise<DatabaseItem> {
    if (!request.data) {
      throw new Error('Datos requeridos para guardar');
    }

    const { title, content, category, tags = [] } = request.data;

    const errors = validateForm(
      { title, content, category },
      ['title', 'content', 'category']
    );

    if (errors.length > 0) {
      throw new Error(errors.join(', '));
    }

    const newItem: DatabaseItem = {
      id: generateId(),
      title: title.trim(),
      content,
      category: category.trim(),
      tags: tags.map((tag: string) => tag.trim()),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      metadata: request.data.metadata || {},
    };

    this.items.unshift(newItem);
    return newItem;
  }

  private async retrieveItem(request: AppDBRequest): Promise<DatabaseItem | DatabaseItem[]> {
    if (request.query) {
      return this.searchItems(request.query);
    }

    if (request.collection) {
      return this.items.filter(item => 
        item.category.toLowerCase() === request.collection!.toLowerCase()
      );
    }

    if (request.data?.id) {
      const item = this.items.find(item => item.id === request.data!.id);
      if (!item) {
        throw new Error('Elemento no encontrado');
      }
      return item;
    }

    return [...this.items];
  }

  private async updateItem(request: AppDBRequest): Promise<DatabaseItem> {
    if (!request.data?.id) {
      throw new Error('ID requerido para actualizar');
    }

    const { id, ...updateData } = request.data;
    const itemIndex = this.items.findIndex(item => item.id === id);

    if (itemIndex === -1) {
      throw new Error('Elemento no encontrado');
    }

    const existingItem = this.items[itemIndex];
    
    const updatedItem: DatabaseItem = {
      ...existingItem,
      ...updateData,
      title: updateData.title?.trim() || existingItem.title,
      category: updateData.category?.trim() || existingItem.category,
      tags: updateData.tags?.map((tag: string) => tag.trim()) || existingItem.tags,
      updated_at: new Date().toISOString(),
    };

    this.items[itemIndex] = updatedItem;
    return updatedItem;
  }

  private async deleteItem(request: AppDBRequest): Promise<{ success: boolean; id: string }> {
    if (!request.data?.id) {
      throw new Error('ID requerido para eliminar');
    }

    const itemIndex = this.items.findIndex(item => item.id === request.data!.id);

    if (itemIndex === -1) {
      throw new Error('Elemento no encontrado');
    }

    this.items.splice(itemIndex, 1);
    return { success: true, id: request.data.id };
  }

  private searchItems(query: string): DatabaseItem[] {
    const searchTerm = query.toLowerCase();
    
    return this.items.filter(item => 
      item.title.toLowerCase().includes(searchTerm) ||
      item.content.toString().toLowerCase().includes(searchTerm) ||
      item.category.toLowerCase().includes(searchTerm) ||
      item.tags.some(tag => tag.toLowerCase().includes(searchTerm))
    );
  }

  // Métodos adicionales
  async getCategories(): Promise<string[]> {
    const categories = new Set(this.items.map(item => item.category));
    return Array.from(categories).sort();
  }

  async getAllTags(): Promise<string[]> {
    const tags = new Set(this.items.flatMap(item => item.tags));
    return Array.from(tags).sort();
  }

  async getDatabaseStats(): Promise<any> {
    return {
      total_items: this.items.length,
      recent_items: this.items.slice(0, 5),
    };
  }

  async importData(data: any[]): Promise<{ success: boolean; imported: number; errors: string[] }> {
    let imported = 0;
    const errors: string[] = [];

    for (const itemData of data) {
      try {
        if (!itemData.title || !itemData.content || !itemData.category) {
          errors.push(`Elemento sin estructura válida: ${itemData.title || 'Sin título'}`);
          continue;
        }

        const newItem: DatabaseItem = {
          id: generateId(),
          title: itemData.title,
          content: itemData.content,
          category: itemData.category,
          tags: itemData.tags || [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          metadata: itemData.metadata || {},
        };

        this.items.unshift(newItem);
        imported++;
      } catch (error) {
        errors.push(`Error importando "${itemData.title || 'Elemento sin título'}": ${error}`);
      }
    }

    return {
      success: imported > 0,
      imported,
      errors,
    };
  }

  async exportData(format: 'json' | 'csv' = 'json'): Promise<{ success: boolean; data: any; message: string }> {
    return {
      success: true,
      data: this.items,
      message: `Datos exportados en formato ${format}`,
    };
  }

  async clearDatabase(): Promise<{ success: boolean; message: string }> {
    this.items = [...MOCK_DATABASE_ITEMS];
    
    return {
      success: true,
      message: 'Base de datos limpiada correctamente',
    };
  }

  async validateData(): Promise<{ is_valid: boolean; issues: string[]; stats: any }> {
    const issues: string[] = [];
    let validItems = 0;

    this.items.forEach((item, index) => {
      if (!item.id) {
        issues.push(`Elemento ${index + 1}: ID faltante`);
      }
      if (!item.title || item.title.trim() === '') {
        issues.push(`Elemento ${item.id}: Título vacío`);
      }
      if (!item.content) {
        issues.push(`Elemento ${item.id}: Contenido faltante`);
      }
      if (!item.category || item.category.trim() === '') {
        issues.push(`Elemento ${item.id}: Categoría vacía`);
      }

      if (issues.length === 0 || !issues.some(issue => issue.includes(item.id))) {
        validItems++;
      }
    });

    return {
      is_valid: issues.length === 0,
      issues,
      stats: {
        total_items: this.items.length,
        valid_items: validItems,
        invalid_items: this.items.length - validItems,
      },
    };
  }
}

export const databaseService = new DatabaseService();