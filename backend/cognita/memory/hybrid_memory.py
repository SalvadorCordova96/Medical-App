"""
Sistema de Memoria Híbrida de Cognita AI
Combina Redis (ultra-rápido) + SQLite (persistente) + ChromaDB (vectorial)
"""

import json
import hashlib
from typing import Dict, Any, Optional, List
from datetime import datetime
import uuid

from cognita.memory.redis_manager import RedisManager
from cognita.memory.sqlite_manager import SQLiteManager
from cognita.memory.chroma_manager import ChromaManager
from cognita.config import settings


class HybridMemory:
    """
    Sistema de memoria híbrida tri-capa:
    - Redis: Caché ultra-rápido (<1ms)
    - SQLite: Persistencia local
    - ChromaDB: Búsqueda vectorial semántica
    """

    def __init__(self):
        self.redis = RedisManager()
        self.sqlite = SQLiteManager()
        self.chroma = ChromaManager()

        # Tipos de memoria
        self.SEMANTIC = "semantic"  # Hechos y preferencias
        self.EPISODIC = "episodic"  # Historial de interacciones
        self.PROCEDURAL = "procedural"  # Estrategias aprendidas

    async def initialize(self):
        """Inicializa todos los componentes de memoria"""
        await self.redis.initialize()
        await self.sqlite.initialize()
        await self.chroma.initialize()

    async def store_semantic_memory(
        self, user_id: str, key: str, data: Dict[str, Any]
    ) -> bool:
        """
        Almacena memoria semántica (hechos, preferencias)

        Args:
            user_id: ID del usuario
            key: Clave única del hecho/preferencia
            data: Datos a almacenar

        Returns:
            bool: True si se almacenó correctamente
        """
        try:
            # Almacenar en Redis (caché rápido)
            cache_key = f"semantic:{user_id}:{key}"
            await self.redis.set(cache_key, json.dumps(data), ttl=settings.CACHE_TTL)

            # Persistir en SQLite
            await self.sqlite.insert_memory(
                user_id=user_id, memory_type=self.SEMANTIC, key=key, data=data
            )

            # Vectorizar en ChromaDB para búsqueda semántica
            if "text" in data:
                await self.chroma.add_document(
                    collection_name=self.SEMANTIC,
                    document_id=f"{user_id}:{key}",
                    text=data["text"],
                    metadata={
                        "user_id": user_id,
                        "key": key,
                        "timestamp": datetime.utcnow().isoformat(),
                    },
                )

            return True
        except Exception as e:
            print(f"Error almacenando memoria semántica: {e}")
            return False

    async def store_episodic_memory(
        self, user_id: str, interaction: Dict[str, Any], thread_id: Optional[str] = None
    ) -> bool:
        """
        Registra episodio de interacción

        Args:
            user_id: ID del usuario
            interaction: Datos de la interacción
            thread_id: ID de la sesión/conversación (opcional)

        Returns:
            bool: True si se registró correctamente
        """
        try:
            episode_id = hashlib.md5(
                f"{user_id}:{datetime.utcnow().isoformat()}".encode()
            ).hexdigest()

            episode_data = {
                "episode_id": episode_id,
                "thread_id": thread_id or "default",  # ← Agregar thread_id
                "timestamp": datetime.utcnow().isoformat(),
                "query": interaction.get("query", ""),
                "response": interaction.get("response", ""),
                "agents_used": interaction.get("agents", []),
                "outcome": interaction.get("outcome", ""),
                "confidence": interaction.get("confidence", 0.0),
            }

            # Almacenar en SQLite
            await self.sqlite.insert_memory(
                user_id=user_id,
                memory_type=self.EPISODIC,
                key=episode_id,
                data=episode_data,
            )

            # Vectorizar query para recuperación semántica
            if episode_data["query"]:
                await self.chroma.add_document(
                    collection_name=self.EPISODIC,
                    document_id=f"{user_id}:{episode_id}",
                    text=episode_data["query"],
                    metadata={
                        "user_id": user_id,
                        "episode_id": episode_id,
                        "thread_id": thread_id or "default",
                        "timestamp": episode_data["timestamp"],
                    },
                )

            return True
        except Exception as e:
            print(f"Error registrando episodio: {e}")
            return False

    async def store_procedural_memory(
        self, user_id: str, strategy: Dict[str, Any]
    ) -> bool:
        """
        Aprende estrategia exitosa

        Args:
            user_id: ID del usuario
            strategy: Datos de la estrategia

        Returns:
            bool: True si se almacenó correctamente
        """
        try:
            strategy_id = strategy.get(
                "id",
                hashlib.md5(
                    f"{user_id}:{datetime.utcnow().isoformat()}".encode()
                ).hexdigest(),
            )

            # Almacenar en SQLite
            await self.sqlite.insert_memory(
                user_id=user_id,
                memory_type=self.PROCEDURAL,
                key=strategy_id,
                data=strategy,
            )

            return True
        except Exception as e:
            print(f"Error almacenando estrategia: {e}")
            return False

    async def get_semantic_memory(
        self, user_id: str, key: str
    ) -> Optional[Dict[str, Any]]:
        """Recupera memoria semántica"""
        # Intentar desde caché Redis primero
        cache_key = f"semantic:{user_id}:{key}"
        cached = await self.redis.get(cache_key)
        if cached:
            return json.loads(cached)

        # Si no está en caché, buscar en SQLite
        memory = await self.sqlite.get_memory(
            user_id=user_id, memory_type=self.SEMANTIC, key=key
        )

        if memory:
            # Cachear para próximas consultas
            await self.redis.set(
                cache_key, json.dumps(memory["data"]), ttl=settings.CACHE_TTL
            )
            return memory["data"]

        return None

    async def semantic_search(
        self, user_id: str, query: str, memory_type: str = "semantic", top_k: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Búsqueda semántica en memoria

        Args:
            user_id: ID del usuario
            query: Consulta de búsqueda
            memory_type: Tipo de memoria (semantic, episodic, procedural)
            top_k: Número de resultados

        Returns:
            Lista de memorias relevantes
        """
        results = await self.chroma.query(
            collection_name=memory_type,
            query_text=query,
            n_results=top_k,
            where={"user_id": user_id},
        )

        return results

    async def get_conversation_history(
        self, user_id: str, thread_id: Optional[str] = None, limit: int = 10
    ) -> List[Dict[str, Any]]:
        """
        Obtiene historial de conversación reciente

        Args:
            user_id: ID del usuario
            thread_id: ID de la sesión (opcional, si None retorna últimas N globales)
            limit: Número máximo de interacciones

        Returns:
            Lista de interacciones recientes
        """
        memories = await self.sqlite.get_user_memories(
            user_id=user_id, memory_type=self.EPISODIC, limit=limit
        )

        # Filtrar por thread_id si se proporciona
        if thread_id:
            memories = [
                m for m in memories 
                if m.get("data", {}).get("thread_id") == thread_id
            ]

        return [m["data"] for m in memories]

    async def create_session(self, user_id: str) -> str:
        """
        Crea una nueva sesión de conversación

        Args:
            user_id: ID del usuario

        Returns:
            thread_id único para la sesión
        """
        thread_id = str(uuid.uuid4())
        
        # Cachear en Redis para acceso rápido
        session_key = f"session:{user_id}:current"
        await self.redis.set(session_key, thread_id, ttl=3600)  # 1 hora
        
        return thread_id

    async def get_current_session(self, user_id: str) -> Optional[str]:
        """
        Obtiene el thread_id de la sesión actual

        Args:
            user_id: ID del usuario

        Returns:
            thread_id o None si no hay sesión activa
        """
        session_key = f"session:{user_id}:current"
        thread_id = await self.redis.get(session_key)
        return thread_id

    async def clear_session(self, user_id: str) -> bool:
        """
        Limpia la sesión actual (útil para empezar conversación nueva)

        Args:
            user_id: ID del usuario

        Returns:
            bool: True si se limpió correctamente
        """
        try:
            session_key = f"session:{user_id}:current"
            await self.redis.delete(session_key)
            return True
        except Exception as e:
            print(f"Error limpiando sesión: {e}")
            return False

    async def cache_semantic_response(
        self, query: str, response: Dict[str, Any], confidence: float
    ) -> bool:
        """
        Cache inteligente de respuestas con alta confianza

        Args:
            query: Query original
            response: Respuesta a cachear
            confidence: Nivel de confianza (0-1)

        Returns:
            bool: True si se cacheó
        """
        if not settings.ENABLE_SEMANTIC_CACHE:
            return False

        if confidence < settings.SEMANTIC_CACHE_THRESHOLD:
            return False

        try:
            query_hash = hashlib.md5(query.encode()).hexdigest()
            cache_key = f"semantic_cache:{query_hash}"

            await self.redis.set(
                cache_key, json.dumps(response), ttl=settings.CACHE_TTL
            )

            return True
        except Exception as e:
            print(f"Error cacheando respuesta: {e}")
            return False

    async def get_cached_response(self, query: str) -> Optional[Dict[str, Any]]:
        """
        Recupera respuesta cacheada semánticamente

        Args:
            query: Query a buscar

        Returns:
            Respuesta cacheada o None
        """
        if not settings.ENABLE_SEMANTIC_CACHE:
            return None

        try:
            query_hash = hashlib.md5(query.encode()).hexdigest()
            cache_key = f"semantic_cache:{query_hash}"

            cached = await self.redis.get(cache_key)
            if cached:
                return json.loads(cached)

            return None
        except Exception as e:
            print(f"Error recuperando caché: {e}")
            return None

    async def cleanup_old_memories(self, days: int = 90) -> int:
        """
        Limpia memorias antiguas

        Args:
            days: Días de antigüedad para eliminar

        Returns:
            Número de memorias eliminadas
        """
        count = await self.sqlite.delete_old_memories(days=days)
        return count

    async def close(self):
        """Cierra todas las conexiones"""
        await self.redis.close()
        await self.sqlite.close()
        # ChromaDB se cierra automáticamente