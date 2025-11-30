"""
Gestor de SQLite para persistencia local
"""

import aiosqlite
from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta
import json
from pathlib import Path
from cognita.config import settings


class SQLiteManager:
    """Gestor de base de datos SQLite para persistencia local"""

    def __init__(self):
        self.db_path = settings.DATABASE_URL.replace("sqlite:///", "")  # type: ignore
        self.db: Optional[aiosqlite.Connection] = None

    async def initialize(self):
        """Inicializa base de datos y crea tablas"""
        try:
            # Asegurar que el directorio existe
            Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)

            self.db = await aiosqlite.connect(self.db_path)
            self.db.row_factory = aiosqlite.Row

            # Crear tablas
            await self._create_tables()
            print(f"OK: SQLite inicializado: {self.db_path}")
        except Exception as e:
            print(f"ERROR: Error inicializando SQLite: {e}")
            self.db = None

    async def _create_tables(self):
        """Crea esquema de base de datos"""
        queries = [
            """
            CREATE TABLE IF NOT EXISTS memories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                memory_type TEXT NOT NULL,
                key TEXT NOT NULL,
                data TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, memory_type, key)
            )
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_user_type 
            ON memories(user_id, memory_type)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_created 
            ON memories(created_at)
            """,
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT UNIQUE NOT NULL,
                email TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                preferences TEXT
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS licenses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                license_key TEXT UNIQUE NOT NULL,
                user_id TEXT NOT NULL,
                plan TEXT NOT NULL,
                status TEXT DEFAULT 'active',
                expires_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(user_id)
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS user_data (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                category TEXT NOT NULL DEFAULT 'general',
                key TEXT NOT NULL,
                value TEXT NOT NULL,
                data_type TEXT DEFAULT 'string',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                deleted_at TIMESTAMP NULL,
                metadata TEXT,
                UNIQUE(user_id, category, key)
            )
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_user_data_user
            ON user_data(user_id, deleted_at)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_user_data_category
            ON user_data(user_id, category, deleted_at)
            """,
        ]

        for query in queries:
            await self.db.execute(query)

        await self.db.commit()

    async def insert_memory(
        self, user_id: str, memory_type: str, key: str, data: Dict[str, Any]
    ) -> bool:
        """
        Inserta o actualiza memoria

        Args:
            user_id: ID del usuario
            memory_type: Tipo de memoria (semantic, episodic, procedural)
            key: Clave única
            data: Datos a almacenar

        Returns:
            bool: True si se guardó correctamente
        """
        if not self.db:
            return False

        try:
            data_json = json.dumps(data, ensure_ascii=False)

            query = """
            INSERT INTO memories (user_id, memory_type, key, data, updated_at)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id, memory_type, key) 
            DO UPDATE SET data = ?, updated_at = CURRENT_TIMESTAMP
            """

            await self.db.execute(
                query, (user_id, memory_type, key, data_json, data_json)
            )
            await self.db.commit()
            return True
        except Exception as e:
            print(f"Error insertando memoria: {e}")
            return False

    async def get_memory(
        self, user_id: str, memory_type: str, key: str
    ) -> Optional[Dict[str, Any]]:
        """
        Recupera memoria específica

        Args:
            user_id: ID del usuario
            memory_type: Tipo de memoria
            key: Clave a buscar

        Returns:
            Datos de la memoria o None
        """
        if not self.db:
            return None

        try:
            query = """
            SELECT * FROM memories 
            WHERE user_id = ? AND memory_type = ? AND key = ?
            """

            async with self.db.execute(query, (user_id, memory_type, key)) as cursor:
                row = await cursor.fetchone()
                if row:
                    return {
                        "id": row[0],
                        "user_id": row[1],
                        "memory_type": row[2],
                        "key": row[3],
                        "data": json.loads(row[4]),
                        "created_at": row[5],
                        "updated_at": row[6],
                    }
            return None
        except Exception as e:
            print(f"Error recuperando memoria: {e}")
            return None

    async def get_user_memories(
        self, user_id: str, memory_type: Optional[str] = None, limit: int = 100
    ) -> List[Dict[str, Any]]:
        """
        Obtiene memorias de un usuario

        Args:
            user_id: ID del usuario
            memory_type: Filtrar por tipo (opcional)
            limit: Número máximo de resultados

        Returns:
            Lista de memorias
        """
        if not self.db:
            return []

        try:
            if memory_type:
                query = """
                SELECT * FROM memories
                WHERE user_id = ? AND memory_type = ?
                ORDER BY created_at DESC
                LIMIT ?
                """
                params: tuple = (user_id, memory_type, limit)
            else:
                query = """
                SELECT * FROM memories
                WHERE user_id = ?
                ORDER BY created_at DESC
                LIMIT ?
                """
                params = (user_id, limit)

            memories = []
            async with self.db.execute(query, params) as cursor:
                async for row in cursor:
                    memories.append(
                        {
                            "id": row[0],
                            "user_id": row[1],
                            "memory_type": row[2],
                            "key": row[3],
                            "data": json.loads(row[4]),
                            "created_at": row[5],
                            "updated_at": row[6],
                        }
                    )

            return memories
        except Exception as e:
            print(f"Error obteniendo memorias: {e}")
            return []

    async def delete_old_memories(self, days: int = 90) -> int:
        """
        Elimina memorias antiguas

        Args:
            days: Días de antigüedad

        Returns:
            Número de memorias eliminadas
        """
        if not self.db:
            return 0

        try:
            cutoff_date = datetime.utcnow() - timedelta(days=days)

            query = """
            DELETE FROM memories 
            WHERE created_at < ?
            """

            cursor = await self.db.execute(query, (cutoff_date.isoformat(),))
            await self.db.commit()

            return cursor.rowcount
        except Exception as e:
            print(f"Error eliminando memorias antiguas: {e}")
            return 0

    async def create_user(
        self,
        user_id: str,
        email: Optional[str] = None,
        preferences: Optional[Dict] = None,
    ) -> bool:
        """Crea o actualiza usuario"""
        if not self.db:
            return False

        try:
            prefs_json = json.dumps(preferences) if preferences else "{}"

            query = """
            INSERT INTO users (user_id, email, preferences, last_active)
            VALUES (?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id) 
            DO UPDATE SET last_active = CURRENT_TIMESTAMP
            """

            await self.db.execute(query, (user_id, email, prefs_json))
            await self.db.commit()
            return True
        except Exception as e:
            print(f"Error creando usuario: {e}")
            return False

    async def close(self):
        """Cierra conexión a la base de datos"""
        if self.db:
            await self.db.close()
            print("SQLite cerrado")
