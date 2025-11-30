"""
Query Analyzer Agent - Analiza y optimiza consultas antes de buscar
Implementa Query Analysis/Query Routing para mejorar la precisión de búsquedas
"""

import json
import logging
from typing import Dict, Any, Optional
from cognita.states.state_padre import CognitaState
from cognita.utils import LLMClient

logger = logging.getLogger(__name__)


class QueryAnalyzerAgent:
    """
    Agente que analiza y clasifica consultas para optimización de búsqueda
    Determina tipo, dominios, profundidad y refina la query
    """

    def __init__(self):
        self.llm_client = LLMClient()
        self.system_prompt = """Analiza la consulta del usuario y determina:

1. **Tipo de búsqueda**:
   - "specific" (dato exacto, ej: "último episodio", "precio actual")
   - "general" (información amplia, ej: "qué es...", "historia de...")
   - "ambiguous" (poco clara, necesita clarificación)

2. **Requiere información actualizada**: true/false

3. **Dominios sugeridos**: Lista de dominios relevantes (ej: ["youtube.com", "wikipedia.org"])
   - "youtube.com" para videos
   - "wikipedia.org" para información general
   - "twitter.com" para tendencias
   - "reddit.com" para opiniones
   - "stackoverflow.com" para programación
   - etc.

4. **Profundidad de búsqueda**: "basic" o "advanced"

5. **Query refinada**: Query optimizada para búsqueda, más específica y clara

Responde ÚNICAMENTE con un objeto JSON válido con esta estructura exacta:
{
  "search_type": "specific|general|ambiguous",
  "needs_recent": true|false,
  "suggested_domains": ["domain1.com", "domain2.com"],
  "search_depth": "basic|advanced",
  "refined_query": "query optimizada para búsqueda",
  "confidence": 0.95
}

NO agregues texto adicional, comentarios o explicaciones. Solo el JSON."""

    async def __call__(self, state: CognitaState) -> Dict[str, Any]:
        """
        Analiza la consulta y retorna metadatos optimizados
        """
        try:
            query = state.get("query", "")

            # Analizar la consulta
            analysis = await self._analyze_query(query)

            # Log del análisis
            logger.info(f"QUERY ANALYSIS: '{query[:50]}...'")
            logger.info(f"  - Type: {analysis.get('search_type', 'unknown')}")
            logger.info(f"  - Recent: {analysis.get('needs_recent', False)}")
            logger.info(f"  - Domains: {analysis.get('suggested_domains', [])}")
            logger.info(f"  - Depth: {analysis.get('search_depth', 'basic')}")
            logger.info(f"  - Refined: {analysis.get('refined_query', query)}")

            return {
                "search_metadata": analysis,
                "nodes_executed": ["query_analyzer"]
            }

        except Exception as e:
            logger.error(f"Error en análisis de consulta: {e}")
            return {
                "search_metadata": {
                    "search_type": "general",
                    "needs_recent": False,
                    "suggested_domains": [],
                    "search_depth": "basic",
                    "refined_query": state.get("query", ""),
                    "confidence": 0.0
                },
                "nodes_executed": ["query_analyzer"]
            }

    async def _analyze_query(self, query: str) -> Dict[str, Any]:
        """
        Usa LLM para analizar la consulta
        """
        if not self.llm_client.is_available():
            return self._fallback_analysis(query)

        try:
            response = await self.llm_client.generate(
                system_prompt=self.system_prompt,
                prompt=f"Analiza esta consulta: {query}",
                max_tokens=300,
                temperature=0.3  # Baja temperatura para consistencia
            )

            # Extraer JSON de la respuesta
            if isinstance(response, dict):
                text = response.get('text') or response.get('content') or response.get('response')
            else:
                text = str(response)

            # Limpiar y parsear JSON
            try:
                # Buscar el JSON en la respuesta
                json_start = text.find('{')
                json_end = text.rfind('}') + 1

                if json_start >= 0 and json_end > json_start:
                    json_text = text[json_start:json_end]
                    analysis = json.loads(json_text)
                else:
                    logger.warning("No se encontró JSON válido en la respuesta del LLM")
                    return self._fallback_analysis(query)

                # Validar y completar campos requeridos
                return self._validate_and_complete_analysis(analysis)

            except json.JSONDecodeError as e:
                logger.error(f"Error parseando JSON del LLM: {e}")
                logger.error(f"Respuesta del LLM: {text[:500]}")
                return self._fallback_analysis(query)

        except Exception as e:
            logger.error(f"Error en _analyze_query: {e}")
            return self._fallback_analysis(query)

    def _fallback_analysis(self, query: str) -> Dict[str, Any]:
        """
        Análisis heurístico simple sin LLM
        """
        query_lower = query.lower()

        # Detectar si necesita información reciente
        recent_keywords = ['último', 'ultimo', 'actual', 'reciente', 'hoy', 'ahora']
        needs_recent = any(keyword in query_lower for keyword in recent_keywords)

        # Detectar tipo de búsqueda
        if any(word in query_lower for word in ['precio', 'cuánto', 'costo', 'fecha']):
            search_type = "specific"
        elif any(word in query_lower for word in ['qué es', 'como', 'por qué', 'cuándo']):
            search_type = "general"
        else:
            search_type = "general"

        # Detectar dominios sugeridos
        suggested_domains = []
        if 'youtube' in query_lower or 'video' in query_lower:
            suggested_domains.append("youtube.com")
        if 'wikipedia' in query_lower or 'definición' in query_lower:
            suggested_domains.append("wikipedia.org")
        if 'noticia' in query_lower or 'último' in query_lower:
            suggested_domains.extend(["bbc.com", "cnn.com"])

        return {
            "search_type": search_type,
            "needs_recent": needs_recent,
            "suggested_domains": suggested_domains,
            "search_depth": "basic",
            "refined_query": query,
            "confidence": 0.6
        }

    def _validate_and_complete_analysis(self, analysis: Dict[str, Any]) -> Dict[str, Any]:
        """
        Valida y completa el análisis con valores por defecto
        """
        required_fields = {
            "search_type": "general",
            "needs_recent": False,
            "suggested_domains": [],
            "search_depth": "basic",
            "refined_query": "",
            "confidence": 0.0
        }

        # Completar campos faltantes
        for field, default_value in required_fields.items():
            if field not in analysis:
                analysis[field] = default_value

        # Validar valores
        if analysis["search_type"] not in ["specific", "general", "ambiguous"]:
            analysis["search_type"] = "general"

        if analysis["search_depth"] not in ["basic", "advanced"]:
            analysis["search_depth"] = "basic"

        if not isinstance(analysis["suggested_domains"], list):
            analysis["suggested_domains"] = []

        return analysis
