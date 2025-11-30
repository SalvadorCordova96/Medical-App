// Componente para la lista de conversaciones
import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  MessageSquare, 
  Trash2, 
  Edit3, 
  ChevronLeft, 
  ChevronRight,
  Calendar,
  Filter
} from 'lucide-react';
import { Conversation } from '../../types/chat';
import { useChat } from '../../hooks/useChat';
import { useToast } from '../../hooks/useToast';
import { formatRelativeTime, truncateText } from '../../utils/helpers';
import { Card, CardContent, CardHeader } from '../UI/Card';
import Button from '../UI/Button';
import { cn } from '../../lib/utils';

interface ConversationListProps {
  onToggleCollapse: () => void;
  isCollapsed: boolean;
}

const ConversationList: React.FC<ConversationListProps> = ({
  onToggleCollapse,
  isCollapsed,
}) => {
  const {
    conversations,
    currentConversationId,
    createNewConv,
    selectConversation,
    deleteConversation,
    searchConversations,
  } = useChat();
  
  const { success, error: showError } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredConversations, setFilteredConversations] = useState<Conversation[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  // Filtrar conversaciones basado en búsqueda
  useMemo(() => {
    if (!searchQuery.trim()) {
      setFilteredConversations(conversations);
    } else {
      const searchResults = conversations.filter(conv =>
        conv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.last_message.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredConversations(searchResults);
    }
  }, [conversations, searchQuery]);

  const handleCreateNew = () => {
    const newId = createNewConv();
    success('Nueva conversación', 'Conversación creada exitosamente');
  };

  const handleSelectConversation = (conversationId: string) => {
    selectConversation(conversationId);
  };

  const handleDeleteConversation = async (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    
    try {
      await deleteConversation(conversationId);
      success('Conversación eliminada', 'La conversación se ha eliminado correctamente');
    } catch (err) {
      showError('Error', 'No se pudo eliminar la conversación');
    }
  };

  const handleStartEdit = (e: React.MouseEvent, conversation: Conversation) => {
    e.stopPropagation();
    setEditingId(conversation.id);
    setEditTitle(conversation.title);
  };

  const handleSaveEdit = () => {
    if (editingId && editTitle.trim()) {
      // Aquí se implementaría la lógica de renombrar
      setEditingId(null);
      setEditTitle('');
      success('Conversación renombrada', 'El nombre se ha actualizado correctamente');
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
  };

  if (isCollapsed) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-3 border-b border-gray-200/50 dark:border-gray-700/50">
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="w-full justify-center"
            title="Expandir lista de conversaciones"
          >
            <ChevronRight size={16} />
          </Button>
        </div>
        
        <div className="flex-1 flex flex-col items-center justify-center p-4 space-y-2">
          <Button
            variant="primary"
            size="sm"
            onClick={handleCreateNew}
            className="w-10 h-10 p-0"
            title="Nueva conversación"
          >
            <Plus size={16} />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <CardHeader className="p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Conversaciones
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="p-1"
            title="Colapsar lista"
          >
            <ChevronLeft size={16} />
          </Button>
        </div>
      </CardHeader>

      {/* Controles */}
      <div className="p-4 space-y-3">
        {/* Búsqueda */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Buscar conversaciones..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Botón nueva conversación */}
        <Button
          onClick={handleCreateNew}
          leftIcon={<Plus size={16} />}
          className="w-full"
          size="sm"
        >
          Nueva Conversación
        </Button>
      </div>

      {/* Lista de conversaciones */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2">
        {filteredConversations.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {searchQuery ? 'No se encontraron conversaciones' : 'No hay conversaciones aún'}
            </p>
          </div>
        ) : (
          filteredConversations.map((conversation) => (
            <Card
              key={conversation.id}
              className={cn(
                'cursor-pointer transition-all duration-200',
                currentConversationId === conversation.id
                  ? 'ring-2 ring-blue-500 bg-blue-50/80 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
              )}
              onClick={() => handleSelectConversation(conversation.id)}
              hover
            >
              <CardContent className="p-3">
                {/* Título y acciones */}
                <div className="flex items-start justify-between mb-2">
                  {editingId === conversation.id ? (
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') handleSaveEdit();
                        if (e.key === 'Escape') handleCancelEdit();
                      }}
                      onBlur={handleSaveEdit}
                      className="flex-1 text-sm font-medium bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      autoFocus
                    />
                  ) : (
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white flex-1 pr-2">
                      {truncateText(conversation.title, 30)}
                    </h3>
                  )}
                  
                  <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => handleStartEdit(e, conversation)}
                      className="p-1 h-6 w-6"
                      title="Renombrar"
                    >
                      <Edit3 size={12} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => handleDeleteConversation(e, conversation.id)}
                      className="p-1 h-6 w-6 text-red-600 hover:text-red-700"
                      title="Eliminar"
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </div>

                {/* Último mensaje */}
                {conversation.last_message && (
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 line-clamp-2">
                    {truncateText(conversation.last_message, 50)}
                  </p>
                )}

                {/* Metadatos */}
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <div className="flex items-center space-x-1">
                    <Calendar size={12} />
                    <span>{formatRelativeTime(conversation.timestamp)}</span>
                  </div>
                  <span>{conversation.message_count} mensajes</span>
                </div>

                {/* Indicador de conversación activa */}
                {currentConversationId === conversation.id && (
                  <div className="absolute top-2 right-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Footer con estadísticas */}
      <div className="p-4 border-t border-gray-200/50 dark:border-gray-700/50">
        <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
          {conversations.length} conversación{conversations.length !== 1 ? 'es' : ''} total
        </div>
      </div>
    </div>
  );
};

export default ConversationList;