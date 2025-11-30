"""
Gestor de Redis para caché ultra-rápido
"""

import redis.asyncio as redis
from typing import Optional, Any
from cognita.config import settings


class RedisManager:
    """Gestor de conexión Redis para caché de baja latencia"""

    def __init__(self):
        self.client: Optional[redis.Redis] = None
        self.host = settings.REDIS_HOST  # type: ignore
        self.port = settings.REDIS_PORT  # type: ignore
        self.db = settings.REDIS_DB  # type: ignore
        self.password = settings.REDIS_PASSWORD  # type: ignore

    async def initialize(self):
        """Inicializa conexión a Redis"""
        try:
            self.client = await redis.Redis(
                host=self.host,
                port=self.port,
                db=self.db,
                password=self.password,
                decode_responses=True,
                socket_connect_timeout=5,
            )
            # Verificar conexión
            await self.client.ping()
            print(f"OK: Redis conectado en {self.host}:{self.port}")
        except Exception as e:
            print(f"ERROR: Error conectando a Redis: {e}")
            print("  Consejo: Asegúrate de que Redis esté ejecutándose")
            print("  Ejecuta: redis-server")
            self.client = None

    async def set(self, key: str, value: Any, ttl: Optional[int] = None) -> bool:
        """
        Almacena valor en Redis

        Args:
            key: Clave
            value: Valor a almacenar
            ttl: Tiempo de vida en segundos

        Returns:
            bool: True si se almacenó correctamente
        """
        if not self.client:
            return False

        try:
            if ttl:
                await self.client.setex(key, ttl, value)
            else:
                await self.client.set(key, value)
            return True
        except Exception as e:
            print(f"Error en Redis SET: {e}")
            return False

    async def get(self, key: str) -> Optional[str]:
        """
        Recupera valor de Redis

        Args:
            key: Clave a buscar

        Returns:
            Valor o None si no existe
        """
        if not self.client:
            return None

        try:
            value = await self.client.get(key)
            return value
        except Exception as e:
            print(f"Error en Redis GET: {e}")
            return None

    async def delete(self, key: str) -> bool:
        """Elimina clave de Redis"""
        if not self.client:
            return False

        try:
            await self.client.delete(key)
            return True
        except Exception as e:
            print(f"Error en Redis DELETE: {e}")
            return False

    async def exists(self, key: str) -> bool:
        """Verifica si existe una clave"""
        if not self.client:
            return False

        try:
            result = await self.client.exists(key)
            return bool(result)
        except Exception as e:
            print(f"Error en Redis EXISTS: {e}")
            return False

    async def flush_all(self) -> bool:
        """Limpia toda la base de datos (usar con precaución)"""
        if not self.client:
            return False

        try:
            await self.client.flushdb()
            return True
        except Exception as e:
            print(f"Error en Redis FLUSHDB: {e}")
            return False

    async def close(self):
        """Cierra conexión a Redis"""
        if self.client:
            await self.client.close()
            print("Redis desconectado")
