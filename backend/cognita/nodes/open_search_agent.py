"""
OpenSearchAgent - Optimizado para LangGraph
Agente de búsqueda abierta y flexible sin restricciones estrictas
"""

from typing import Dict, Any, List, Optional
from cognita.states.state_padre import CognitaState
from cognita.utils.web_search_client import WebSearchClient
from cognita.utils import LLMClient


class OpenSearchAgent:
    """
    OpenSearchAgent - Compatible con LangGraph
    Búsqueda web flexible y exploratoria
    """

    def __init__(self):
        self.search_client = WebSearchClient()
        self.llm_client = LLMClient()
        self.max_results = 8

    async def __call__(self, state: CognitaState) -> Dict[str, Any]:
        """
        Nodo de búsqueda web - compatible con LangGraph
        Ahora usa metadata del análisis de consulta para optimizar búsquedas
        Retorna actualizaciones de estado directamente
        """
        try:
            query = state.get("query", "")
            search_metadata = state.get("search_metadata")

            # Ajustar número de resultados según el tipo de búsqueda
            num_results = self.max_results
            if search_metadata:
                if search_metadata.get("search_type") == "specific":
                    num_results = 8  # Más resultados para búsquedas específicas
                elif search_metadata.get("search_type") == "general":
                    num_results = 5  # Menos resultados para búsquedas generales
                elif search_metadata.get("search_type") == "ambiguous":
                    num_results = 6  # Número moderado para consultas ambiguas

            search_results = self.search_client.search(
                query,
                num_results=num_results,
                metadata=search_metadata
            )

            synthesis = await self._synthesize_results(query, search_results, search_metadata)

            return {
                "agent_results": {
                    "open_search": {
                        "search_results": search_results,
                        "synthesis": synthesis,
                        "num_sources": len(search_results)
                    }
                },
                "nodes_executed": ["open_search"]
            }

        except Exception as e:
            return {
                "agent_results": {
                    "open_search": {
                        "error": str(e),
                        "synthesis": "No pude realizar la búsqueda."
                    }
                },
                "nodes_executed": ["open_search"]
            }

    async def _synthesize_results(
        self,
        query: str,
        search_results: List[Dict[str, Any]],
        metadata: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Sintetiza resultados usando LLM con contexto del análisis
        Enfoque flexible y exploratorio
        """
        if not self.llm_client.is_available():
            return f"Encontré {len(search_results)} resultados para '{query}'"

        # Agregar contexto del análisis al prompt si está disponible
        analysis_context = ""
        if metadata:
            analysis_info = []
            if metadata.get("search_type"):
                analysis_info.append(f"tipo: {metadata['search_type']}")
            if metadata.get("needs_recent"):
                analysis_info.append("requiere info reciente")
            if metadata.get("suggested_domains"):
                analysis_info.append(f"dominios: {', '.join(metadata['suggested_domains'][:3])}")

            if analysis_info:
                analysis_context = f"\n\nContexto del análisis: {', '.join(analysis_info)}"

        system_prompt = f"""Eres un asistente de búsqueda flexible. Presenta información
de manera abierta y exploratoria, sin verificar ni hacer afirmaciones categóricas.{analysis_context}

INSTRUCCIONES:
- Presenta múltiples perspectivas encontradas
- NO hagas afirmaciones verificadas
- Menciona las fuentes consultadas
- Sé útil y organizado
- Indica que es información exploratoria
- Responde SOLO con texto plano, sin formato JSON"""

        user_prompt = self._build_prompt(query, search_results)

        try:
            response = await self.llm_client.generate(
                system_prompt=system_prompt,
                prompt=user_prompt,
                max_tokens=600,
                temperature=0.7
            )

            # ✅ EXTRAER SOLO EL TEXTO si es dict
            if isinstance(response, dict):
                # Intentar extraer texto de diferentes formatos posibles
                text = response.get('text') or response.get('content') or response.get('response')
                if text:
                    return str(text)
                # Si no hay campo de texto, convertir todo a string
                return str(response)

            # Si ya es string, retornar directamente
            return str(response)

        except Exception as e:
            import traceback
            print(f"Error en síntesis: {e}")
            print(f"Traceback: {traceback.format_exc()}")
            return f"Error en síntesis: {str(e)}"

    def _build_prompt(self, query: str, results: List[Dict[str, Any]]) -> str:
        """Construye prompt para síntesis"""
        formatted_results = "\n".join([
            f"{i+1}. {r.get('title', 'Sin título')}\n"
            f"   Fuente: {r.get('source', 'Unknown')}\n"
            f"   {(r.get('snippet') or '')[:200]}..."
            for i, r in enumerate(results[:5])
        ])

        return f"""Consulta: {query}

Resultados encontrados ({len(results)}):
{formatted_results}

Proporciona una síntesis clara y útil de esta información exploratoria."""
