"""
Gestión de memoria de usuarios usando LangGraph Store con namespaces.
Permite almacenar y recuperar memorias segmentadas por usuario.
"""
from typing import Optional, List, Dict, Any, Tuple
from langgraph.store.base import BaseStore
from langgraph.store.memory import InMemoryStore
import uuid


class UserMemoryStore:
    """
    Gestor de memoria de usuarios usando namespaces para segmentación.
    Cada usuario tiene su propio namespace: (user_id, "memories")
    """
    
    def __init__(self, store: Optional[BaseStore] = None):
        """
        Inicializa el store de usuarios.
        
        Args:
            store: BaseStore opcional. Si no se proporciona, usa InMemoryStore.
        """
        self.store = store or InMemoryStore()
    
    def _get_namespace(self, user_id: str, context: str = "memories") -> Tuple[str, str]:
        """
        Crea el namespace para un usuario.
        
        Args:
            user_id: ID del usuario
            context: Contexto adicional (por defecto "memories")
            
        Returns:
            Tupla (user_id, context) como namespace
        """
        return (user_id, context)
    
    def save_memory(
        self, 
        user_id: str, 
        memory_data: Dict[str, Any],
        memory_id: Optional[str] = None,
        context: str = "memories"
    ) -> str:
        """
        Guarda una memoria para un usuario.
        
        Args:
            user_id: ID del usuario
            memory_data: Datos de la memoria a guardar
            memory_id: ID opcional de la memoria. Si no se proporciona, se genera uno.
            context: Contexto del namespace
            
        Returns:
            ID de la memoria guardada
        """
        namespace = self._get_namespace(user_id, context)
        memory_id = memory_id or str(uuid.uuid4())
        self.store.put(namespace, memory_id, memory_data)
        return memory_id
    
    def get_memory(
        self, 
        user_id: str, 
        memory_id: str,
        context: str = "memories"
    ) -> Optional[Dict[str, Any]]:
        """
        Recupera una memoria específica de un usuario.
        
        Args:
            user_id: ID del usuario
            memory_id: ID de la memoria
            context: Contexto del namespace
            
        Returns:
            Datos de la memoria o None si no existe
        """
        namespace = self._get_namespace(user_id, context)
        item = self.store.get(namespace, memory_id)
        return item.value if item else None
    
    def search_memories(
        self,
        user_id: str,
        query: str,
        limit: int = 3,
        context: str = "memories",
        filter_dict: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Busca memorias de un usuario usando búsqueda semántica.
        
        Args:
            user_id: ID del usuario
            query: Consulta de búsqueda
            limit: Número máximo de resultados
            context: Contexto del namespace
            filter_dict: Filtros adicionales opcionales
            
        Returns:
            Lista de memorias encontradas
        """
        namespace = self._get_namespace(user_id, context)
        results = self.store.search(
            namespace,
            query=query,
            limit=limit,
            filter=filter_dict
        )
        return [{"id": r.key, "data": r.value} for r in results]
    
    def delete_memory(
        self,
        user_id: str,
        memory_id: str,
        context: str = "memories"
    ) -> bool:
        """
        Elimina una memoria específica.
        
        Args:
            user_id: ID del usuario
            memory_id: ID de la memoria
            context: Contexto del namespace
            
        Returns:
            True si se eliminó correctamente
        """
        namespace = self._get_namespace(user_id, context)
        self.store.delete(namespace, memory_id)
        return True
    
    def list_memories(
        self,
        user_id: str,
        context: str = "memories",
        limit: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """
        Lista todas las memorias de un usuario.
        
        Args:
            user_id: ID del usuario
            context: Contexto del namespace
            limit: Límite opcional de resultados
            
        Returns:
            Lista de todas las memorias del usuario
        """
        namespace = self._get_namespace(user_id, context)
        items = self.store.list(namespace, limit=limit)
        return [{"id": item.key, "data": item.value} for item in items]