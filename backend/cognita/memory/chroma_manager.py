"""
Gestor de ChromaDB para búsqueda vectorial semántica
"""

import chromadb
from chromadb.config import Settings
from typing import List, Dict, Any, Optional
from sentence_transformers import SentenceTransformer  # type: ignore
from cognita.config import settings


class ChromaManager:
    """Gestor de ChromaDB para embeddings y búsqueda semántica"""

    def __init__(self):
        self.client: Optional[chromadb.Client] = None
        self.embedding_model = None
        self.collections = {}

    async def initialize(self):
        """Inicializa ChromaDB y modelo de embeddings"""
        try:
            # Cliente persistente local
            self.client = chromadb.PersistentClient(
                path=settings.CHROMA_PATH,  # type: ignore
                settings=Settings(anonymized_telemetry=False, allow_reset=True),
            )

            # Modelo de embeddings ligero
            self.embedding_model = SentenceTransformer("all-MiniLM-L6-v2")

            # Crear colecciones por defecto
            collection_names = ["semantic", "episodic", "procedural"]
            for name in collection_names:
                try:
                    # Usar get_or_create_collection que existe
                    self.collections[name] = self.client.get_or_create_collection(  # type: ignore
                        name=name, metadata={"hnsw:space": "cosine"}
                    )
                except Exception as e:
                    print(f"Advertencia creando colección {name}: {e}")

            print(f"OK: ChromaDB inicializado: {settings.CHROMA_PATH}")
        except Exception as e:
            print(f"ERROR: Error inicializando ChromaDB: {e}")
            self.client = None

    def _generate_embedding(self, text: str) -> List[float]:
        """
        Genera embedding vectorial de texto

        Args:
            text: Texto a vectorizar

        Returns:
            Vector de embeddings
        """
        if not self.embedding_model:
            return []

        try:
            embedding = self.embedding_model.encode(text, normalize_embeddings=True)
            return embedding.tolist()
        except Exception as e:
            print(f"Error generando embedding: {e}")
            return []

    async def add_document(
        self,
        collection_name: str,
        document_id: str,
        text: str,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> bool:
        """
        Añade documento a colección

        Args:
            collection_name: Nombre de la colección
            document_id: ID único del documento
            text: Texto del documento
            metadata: Metadatos adicionales

        Returns:
            bool: True si se añadió correctamente
        """
        if not self.client or collection_name not in self.collections:
            return False

        try:
            collection = self.collections[collection_name]

            # Generar embedding
            embedding = self._generate_embedding(text)
            if not embedding:
                return False

            # Añadir a colección
            collection.add(
                ids=[document_id],
                embeddings=[embedding],
                documents=[text],
                metadatas=[metadata or {}],
            )

            return True
        except Exception as e:
            print(f"Error añadiendo documento: {e}")
            return False

    async def query(
        self,
        collection_name: str,
        query_text: str,
        n_results: int = 5,
        where: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Búsqueda semántica en colección

        Args:
            collection_name: Nombre de la colección
            query_text: Texto de búsqueda
            n_results: Número de resultados
            where: Filtros de metadatos

        Returns:
            Lista de resultados con documentos y metadatos
        """
        if not self.client or collection_name not in self.collections:
            return []

        try:
            collection = self.collections[collection_name]

            # Generar embedding de query
            query_embedding = self._generate_embedding(query_text)
            if not query_embedding:
                return []

            # Realizar búsqueda
            results = collection.query(
                query_embeddings=[query_embedding],
                n_results=n_results,
                where=where,
                include=["documents", "metadatas", "distances"],
            )

            # Formatear resultados
            formatted_results = []
            if results and results["ids"] and len(results["ids"]) > 0:
                for i in range(len(results["ids"][0])):
                    formatted_results.append(
                        {
                            "id": results["ids"][0][i],
                            "document": results["documents"][0][i],
                            "metadata": results["metadatas"][0][i],
                            "distance": results["distances"][0][i],
                            "similarity": 1
                            - results["distances"][0][
                                i
                            ],  # Convertir distancia a similitud
                        }
                    )

            return formatted_results
        except Exception as e:
            print(f"Error en búsqueda semántica: {e}")
            return []

    async def delete_document(self, collection_name: str, document_id: str) -> bool:
        """Elimina documento de colección"""
        if not self.client or collection_name not in self.collections:
            return False

        try:
            collection = self.collections[collection_name]
            collection.delete(ids=[document_id])
            return True
        except Exception as e:
            print(f"Error eliminando documento: {e}")
            return False

    async def get_collection_count(self, collection_name: str) -> int:
        """Obtiene número de documentos en colección"""
        if not self.client or collection_name not in self.collections:
            return 0

        try:
            collection = self.collections[collection_name]
            return collection.count()
        except Exception as e:
            print(f"Error obteniendo conteo: {e}")
            return 0

    async def reset_collection(self, collection_name: str) -> bool:
        """Limpia todos los documentos de una colección"""
        if not self.client or collection_name not in self.collections:
            return False

        try:
            # Eliminar todos los documentos de la colección
            collection = self.collections[collection_name]
            # Obtener todos los IDs y eliminar
            try:
                results = collection.get(include=["ids"])
                if results and results["ids"]:
                    collection.delete(ids=results["ids"])
            except Exception:
                # Si falla delete, recrear colección
                pass

            # Recrear colección usando get_or_create_collection
            self.collections[collection_name] = self.client.get_or_create_collection(  # type: ignore
                name=collection_name, metadata={"hnsw:space": "cosine"}
            )

            return True
        except Exception as e:
            print(f"Error reseteando colección: {e}")
            return False
