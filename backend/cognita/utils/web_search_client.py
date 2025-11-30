"""
Cliente de Búsqueda Web - Optimizado con Tavily
Usa Tavily API optimizada para aplicaciones de IA
"""

from typing import Dict, Any, List
from tavily import TavilyClient
from cognita.config.settings import get_settings


class WebSearchClient:
    """Cliente flexible para búsqueda web usando Tavily"""

    def __init__(self):
        """Inicializa el cliente con API key desde .env"""
        try:
            settings = get_settings()
            self.tavily_client = TavilyClient(
                api_key=settings.TAVILY_API_KEY
            ) if settings.TAVILY_API_KEY else None
        except Exception as e:
            print(f"Error inicializando Tavily: {e}")
            self.tavily_client = None

    def search(
        self,
        query: str,
        num_results: int = 5,
        metadata: Dict[str, Any] = None
    ) -> List[Dict[str, Any]]:
        """
        Busca información en la web usando Tavily con análisis inteligente

        Args:
            query: Consulta de búsqueda
            num_results: Número de resultados deseados
            metadata: Metadatos del análisis de consulta (opcional)
                      Incluye: search_type, needs_recent, suggested_domains, search_depth, refined_query

        Returns:
            Lista de resultados con título, snippet, URL, source
        """
        if not self.tavily_client:
            return self._create_error_response(
                query,
                "API key de Tavily no configurada"
            )

        try:
            # Usar query refinada si está disponible
            search_query = metadata.get("refined_query", query) if metadata else query

            # Ajustar parámetros según el análisis
            search_params = {
                "query": search_query,
                "max_results": num_results,
                "include_raw_content": False  # Solo snippets limpios
            }

            # Agregar dominios sugeridos si están disponibles
            if metadata and metadata.get("suggested_domains"):
                search_params["include_domains"] = metadata["suggested_domains"]

            # Búsqueda con Tavily usando parámetros optimizados
            response = self.tavily_client.search(**search_params)

            # Formatear resultados al formato estándar
            results = []
            for result in response.get("results", []):
                results.append({
                    "title": result.get("title", ""),
                    "snippet": result.get("content", ""),
                    "url": result.get("url", ""),
                    "source": result.get("source", "Web")
                })

            return results if results else self._create_no_results_response(query)

        except Exception as e:
            print(f"Error en búsqueda Tavily: {e}")
            return self._create_error_response(query, str(e))

    def _create_no_results_response(self, query: str) -> List[Dict[str, Any]]:
        """Respuesta cuando no hay resultados"""
        return [{
            "title": f"No se encontraron resultados para: {query}",
            "snippet": "Intenta reformular tu búsqueda o usar términos más específicos.",
            "url": "",
            "source": "Sistema"
        }]

    def _create_error_response(self, query: str, error: str) -> List[Dict[str, Any]]:
        """Respuesta cuando hay un error"""
        return [{
            "title": f"Error en búsqueda: {query}",
            "snippet": f"No se pudo completar la búsqueda: {error}",
            "url": "",
            "source": "Sistema"
        }]
