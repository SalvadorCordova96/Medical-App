"""
User Data Manager - Gestión de datos estructurados del usuario
Extensión de SQLite Manager para datos personales
"""

import logging
import json
import aiosqlite
from typing import Dict, Any, List, Optional
from datetime import datetime
from pathlib import Path

logger = logging.getLogger(__name__)


class UserDataManager:
    """Gestor de datos estructurados del usuario en SQLite"""

    def __init__(self, db_path: str = "./data/cognita.db"):
        self.db_path = db_path
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)

    async def initialize(self):
        """Inicializa la tabla user_data"""
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute("""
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
            """)
            
            await db.execute("""
                CREATE INDEX IF NOT EXISTS idx_user_data_user 
                ON user_data(user_id, deleted_at)
            """)
            
            await db.execute("""
                CREATE INDEX IF NOT EXISTS idx_user_data_category 
                ON user_data(user_id, category, deleted_at)
            """)
            
            await db.commit()
            logger.info("[OK] UserDataManager inicializado")

    # ==================== INSERT ====================
    
    async def save_data(
        self,
        user_id: str,
        data: Dict[str, Any],
        category: str = "general",
        metadata: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """
        Guarda datos del usuario (INSERT o REPLACE)
        
        Args:
            user_id: ID del usuario
            data: Diccionario con pares key-value
            category: Categoría/carpeta virtual
            metadata: Metadatos adicionales
            
        Returns:
            Resultado con IDs insertados
        """
        try:
            async with aiosqlite.connect(self.db_path) as db:
                inserted_ids = []
                
                for key, value in data.items():
                    # Detectar tipo de dato
                    data_type = type(value).__name__
                    
                    # Serializar valor
                    if isinstance(value, (dict, list)):
                        value_str = json.dumps(value)
                        data_type = "json"
                    else:
                        value_str = str(value)
                    
                    # Serializar metadata
                    metadata_str = json.dumps(metadata) if metadata else None
                    
                    # INSERT OR REPLACE
                    cursor = await db.execute("""
                        INSERT INTO user_data 
                        (user_id, category, key, value, data_type, metadata, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT(user_id, category, key) 
                        DO UPDATE SET 
                            value = excluded.value,
                            data_type = excluded.data_type,
                            metadata = excluded.metadata,
                            updated_at = CURRENT_TIMESTAMP
                    """, (user_id, category, key, value_str, data_type, metadata_str))
                    
                    inserted_ids.append(cursor.lastrowid)
                
                await db.commit()
                
                logger.info(f"[OK] Guardados {len(inserted_ids)} campos para user={user_id}, category={category}")
                
                return {
                    "success": True,
                    "affected_rows": len(inserted_ids),
                    "ids": inserted_ids,
                    "category": category
                }
                
        except Exception as e:
            logger.error(f"Error guardando datos: {e}")
            return {"success": False, "error": str(e), "affected_rows": 0}

    # ==================== SELECT ====================
    
    async def retrieve_data(
        self,
        user_id: str,
        category: Optional[str] = None,
        keys: Optional[List[str]] = None,
        limit: int = 100
    ) -> Dict[str, Any]:
        """
        Recupera datos del usuario
        
        Args:
            user_id: ID del usuario
            category: Filtrar por categoría (opcional)
            keys: Lista de keys específicas (opcional)
            limit: Máximo de resultados
            
        Returns:
            Diccionario con datos recuperados
        """
        try:
            async with aiosqlite.connect(self.db_path) as db:
                db.row_factory = aiosqlite.Row
                
                # Construir query
                query = """
                    SELECT id, category, key, value, data_type, 
                           created_at, updated_at, metadata
                    FROM user_data
                    WHERE user_id = ? AND deleted_at IS NULL
                """
                params = [user_id]
                
                if category:
                    query += " AND category = ?"
                    params.append(category)
                
                if keys:
                    placeholders = ",".join("?" * len(keys))
                    query += f" AND key IN ({placeholders})"
                    params.extend(keys)
                
                query += " ORDER BY updated_at DESC LIMIT ?"
                params.append(limit)
                
                cursor = await db.execute(query, params)
                rows = await cursor.fetchall()
                
                # Convertir a diccionario
                results = []
                data_dict = {}
                
                for row in rows:
                    # Deserializar valor
                    value = row["value"]
                    if row["data_type"] == "json":
                        value = json.loads(value)
                    elif row["data_type"] == "int":
                        value = int(value)
                    elif row["data_type"] == "float":
                        value = float(value)
                    elif row["data_type"] == "bool":
                        value = value.lower() == "true"
                    
                    # Deserializar metadata
                    metadata = json.loads(row["metadata"]) if row["metadata"] else None
                    
                    result_item = {
                        "id": row["id"],
                        "category": row["category"],
                        "key": row["key"],
                        "value": value,
                        "created_at": row["created_at"],
                        "updated_at": row["updated_at"],
                        "metadata": metadata
                    }
                    
                    results.append(result_item)
                    data_dict[row["key"]] = value
                
                logger.info(f"[OK] Recuperados {len(results)} campos para user={user_id}")
                
                return {
                    "success": True,
                    "count": len(results),
                    "results": results,
                    "data": data_dict  # Formato simplificado key-value
                }
                
        except Exception as e:
            logger.error(f"Error recuperando datos: {e}")
            return {"success": False, "error": str(e), "count": 0, "results": []}

    # ==================== UPDATE ====================
    
    async def update_data(
        self,
        user_id: str,
        data: Dict[str, Any],
        category: Optional[str] = None,
        keys: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Actualiza datos existentes
        
        Args:
            user_id: ID del usuario
            data: Nuevos valores
            category: Filtrar por categoría
            keys: Keys específicas a actualizar
            
        Returns:
            Resultado de la actualización
        """
        try:
            async with aiosqlite.connect(self.db_path) as db:
                affected_rows = 0
                
                for key, value in data.items():
                    # Validar que la key existe si se especificó filtro
                    if keys and key not in keys:
                        continue
                    
                    # Detectar tipo
                    data_type = type(value).__name__
                    if isinstance(value, (dict, list)):
                        value_str = json.dumps(value)
                        data_type = "json"
                    else:
                        value_str = str(value)
                    
                    # UPDATE
                    query = """
                        UPDATE user_data 
                        SET value = ?, data_type = ?, updated_at = CURRENT_TIMESTAMP
                        WHERE user_id = ? AND key = ? AND deleted_at IS NULL
                    """
                    params = [value_str, data_type, user_id, key]
                    
                    if category:
                        query += " AND category = ?"
                        params.append(category)
                    
                    cursor = await db.execute(query, params)
                    affected_rows += cursor.rowcount
                
                await db.commit()
                
                logger.info(f"[OK] Actualizados {affected_rows} campos para user={user_id}")
                
                return {
                    "success": True,
                    "affected_rows": affected_rows
                }
                
        except Exception as e:
            logger.error(f"Error actualizando datos: {e}")
            return {"success": False, "error": str(e), "affected_rows": 0}

    # ==================== DELETE ====================
    
    async def delete_data(
        self,
        user_id: str,
        category: Optional[str] = None,
        keys: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Elimina datos (soft delete)
        
        Args:
            user_id: ID del usuario
            category: Filtrar por categoría
            keys: Keys específicas a eliminar
            
        Returns:
            Resultado de la eliminación
        """
        try:
            # Validación de seguridad
            if not category and not keys:
                return {
                    "success": False,
                    "error": "Se requiere category o keys para DELETE (seguridad)",
                    "affected_rows": 0
                }
            
            async with aiosqlite.connect(self.db_path) as db:
                query = """
                    UPDATE user_data 
                    SET deleted_at = CURRENT_TIMESTAMP
                    WHERE user_id = ? AND deleted_at IS NULL
                """
                params = [user_id]
                
                if category:
                    query += " AND category = ?"
                    params.append(category)
                
                if keys:
                    placeholders = ",".join("?" * len(keys))
                    query += f" AND key IN ({placeholders})"
                    params.extend(keys)
                
                cursor = await db.execute(query, params)
                await db.commit()
                
                affected_rows = cursor.rowcount
                
                logger.info(f"[OK] Eliminados {affected_rows} campos para user={user_id}")
                
                return {
                    "success": True,
                    "affected_rows": affected_rows
                }
                
        except Exception as e:
            logger.error(f"Error eliminando datos: {e}")
            return {"success": False, "error": str(e), "affected_rows": 0}

    # ==================== UTILIDADES ====================
    
    async def get_categories(self, user_id: str) -> List[str]:
        """Obtiene todas las categorías del usuario"""
        try:
            async with aiosqlite.connect(self.db_path) as db:
                cursor = await db.execute("""
                    SELECT DISTINCT category 
                    FROM user_data 
                    WHERE user_id = ? AND deleted_at IS NULL
                    ORDER BY category
                """, (user_id,))
                
                rows = await cursor.fetchall()
                return [row[0] for row in rows]
                
        except Exception as e:
            logger.error(f"Error obteniendo categorías: {e}")
            return []

    async def count_data(self, user_id: str, category: Optional[str] = None) -> int:
        """Cuenta registros del usuario"""
        try:
            async with aiosqlite.connect(self.db_path) as db:
                query = "SELECT COUNT(*) FROM user_data WHERE user_id = ? AND deleted_at IS NULL"
                params = [user_id]
                
                if category:
                    query += " AND category = ?"
                    params.append(category)
                
                cursor = await db.execute(query, params)
                row = await cursor.fetchone()
                return row[0] if row else 0
                
        except Exception as e:
            logger.error(f"Error contando datos: {e}")
            return 0


# Exportar
__all__ = ["UserDataManager"]