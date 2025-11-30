"""
Medical Knowledge Node - RAG Médico
Consulta base de conocimientos vectorial (ChromaDB) para responder preguntas médicas complejas
"""

import logging
from typing import Dict, Any, List
from datetime import datetime
from cognita.states.state_padre import CognitaState
from cognita.memory.chroma_manager import ChromaManager
from cognita.config.settings import get_settings
import anthropic

logger = logging.getLogger(__name__)

class MedicalKnowledgeNode:
    """
    Nodo de Conocimiento Médico (RAG)
    
    Responsabilidades:
    1. Recibir consulta médica compleja (protocolos, guías, dudas clínicas)
    2. Buscar documentos relevantes en ChromaDB (colección 'medical_knowledge')
    3. Sintetizar respuesta usando LLM + Contexto recuperado
    """
    
    def __init__(self):
        self.chroma_manager = ChromaManager()
        self.settings = get_settings()
        self.collection_name = "medical_knowledge"
        
    async def _ensure_initialized(self):
        """Asegura que ChromaManager esté inicializado"""
        if not self.chroma_manager.client:
            await self.chroma_manager.initialize()
            
            # Asegurar que existe la colección médica
            if self.collection_name not in self.chroma_manager.collections:
                try:
                    self.chroma_manager.collections[self.collection_name] = \
                        self.chroma_manager.client.get_or_create_collection(
                            name=self.collection_name,
                            metadata={"hnsw:space": "cosine"}
                        )
                except Exception as e:
                    logger.error(f"Error creando colección {self.collection_name}: {e}")

    async def __call__(self, state: CognitaState) -> Dict[str, Any]:
        """
        Procesa la consulta con RAG
        """
        await self._ensure_initialized()
        
        query = state.get("query", "")
        user_id = state.get("context", {}).get("user_id", "default")
        
        logger.info(f"🧠 MedicalKnowledge: Procesando '{query}'")
        
        try:
            # 1. Recuperar documentos relevantes
            results = await self.chroma_manager.query(
                collection_name=self.collection_name,
                query_text=query,
                n_results=5
            )
            
            # 2. Formatear contexto
            context_text = ""
            sources = []
            
            if results:
                for i, res in enumerate(results):
                    doc_content = res.get("document", "")
                    metadata = res.get("metadata", {})
                    source = metadata.get("source", "Desconocido")
                    relevance = res.get("similarity", 0)
                    
                    context_text += f"\n[Documento {i+1} - Fuente: {source} - Relevancia: {relevance:.2f}]\n{doc_content}\n"
                    sources.append(source)
            else:
                context_text = "No se encontraron documentos médicos específicos en la base de conocimiento."
                
            # 3. Generar respuesta con LLM
            response = await self._synthesize_response(query, context_text)
            
            # 4. Retornar resultado
            return {
                "agent_results": {
                    "medical_knowledge": {
                        "response": response,
                        "sources": list(set(sources)),
                        "context_used": bool(results),
                        "timestamp": datetime.now().isoformat()
                    }
                },
                "nodes_executed": ["medical_knowledge"]
            }
            
        except Exception as e:
            logger.error(f"Error en MedicalKnowledgeNode: {e}")
            return {
                "agent_results": {
                    "medical_knowledge": {
                        "error": str(e),
                        "response": "Lo siento, hubo un error consultando la base de conocimiento médico."
                    }
                },
                "nodes_executed": ["medical_knowledge_error"]
            }

    async def _synthesize_response(self, query: str, context: str) -> str:
        """Genera respuesta usando Anthropic"""
        try:
            client = anthropic.Anthropic(api_key=self.settings.ANTHROPIC_API_KEY)
            
            prompt = f"""Eres un Asistente Médico Avanzado (Cognita Med).
            
CONTEXTO RECUPERADO DE LA BASE DE CONOCIMIENTO:
{context}

CONSULTA DEL USUARIO:
"{query}"

INSTRUCCIONES:
1. Responde la consulta basándote PRINCIPALMENTE en el contexto proporcionado.
2. Si el contexto es insuficiente, usa tu conocimiento general pero indícalo claramente.
3. Cita las fuentes si están disponibles en el contexto (ej: "Según la guía X...").
4. Mantén un tono profesional, clínico y preciso.
5. Si la información es crítica, añade un disclaimer estándar.

RESPUESTA:"""

            message = client.messages.create(
                model="claude-3-haiku-20240307",
                max_tokens=1000,
                messages=[{"role": "user", "content": prompt}]
            )
            
            return message.content[0].text.strip()
            
        except Exception as e:
            logger.error(f"Error sintetizando respuesta: {e}")
            return "No pude generar una respuesta sintética en este momento."
