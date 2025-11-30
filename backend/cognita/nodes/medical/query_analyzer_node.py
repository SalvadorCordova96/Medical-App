"""
Query Analyzer Node - Analiza la intención del usuario
Decide si la consulta es: nueva búsqueda, refinamiento, o cálculo
"""

from typing import Dict, Any
import anthropic
from cognita.states.medical_analytics_state import MedicalAnalyticsState
from cognita.config.settings import get_settings


class QueryAnalyzerNode:
    """
    Nodo Analizador de Consultas
    
    Analogía: Como un recepcionista que escucha tu pregunta y decide
    a qué departamento enviarte (búsqueda, filtros, o cálculos).
    
    Responsabilidades:
    1. Analizar la consulta del usuario
    2. Detectar la intención (nueva búsqueda / refinamiento / cálculo)
    3. Extraer filtros y parámetros
    4. Decidir el siguiente paso en el flujo
    """
    
    def __init__(self):
        self.settings = get_settings()
        self.anthropic_client = None
        
        if self.settings.ANTHROPIC_API_KEY:
            self.anthropic_client = anthropic.Anthropic(
                api_key=self.settings.ANTHROPIC_API_KEY
            )
    
    def __call__(self, state: MedicalAnalyticsState) -> Dict[str, Any]:
        """
        Analiza la consulta y decide el siguiente paso
        
        Args:
            state: Estado actual del subgrafo médico
            
        Returns:
            Actualización del estado con next_action y filtros detectados
        """
        query = state.get("query", "")
        current_results = state.get("current_results", [])
        has_previous_results = len(current_results) > 0
        
        print(f"🔍 QueryAnalyzer: Analizando '{query}'")
        print(f"   Resultados previos: {len(current_results)}")
        
        # Analizar intención usando LLM
        analysis = self._analyze_intent(query, has_previous_results)
        
        if not analysis:
            return {
                "next_action": "end",
                "error": "No pude analizar la consulta"
            }
        
        print(f"   Intención detectada: {analysis['intent']}")
        print(f"   Siguiente acción: {analysis['next_action']}")
        
        # Actualizar estado según el análisis
        updates = {
            "next_action": analysis["next_action"],
            "needs_calculation": analysis.get("needs_calculation", False)
        }
        
        # Agregar filtros si se detectaron
        if "filters" in analysis and analysis["filters"]:
            current_filters = state.get("accumulated_filters", {})
            current_filters.update(analysis["filters"])
            updates["accumulated_filters"] = current_filters
        
        return updates
    
    def _analyze_intent(
        self,
        query: str,
        has_previous_results: bool
    ) -> Dict[str, Any]:
        """
        Usa LLM para analizar la intención de la consulta
        
        Args:
            query: Consulta del usuario
            has_previous_results: Si hay resultados de búsquedas previas
            
        Returns:
            Dict con intent, next_action, filters, y needs_calculation
        """
        if not self.anthropic_client:
            # Fallback simple sin LLM
            return self._simple_intent_detection(query, has_previous_results)
        
        # Construir prompt para el LLM
        from datetime import datetime
        current_date = datetime.now().strftime("%Y-%m-%d")
        context = "CON resultados previos" if has_previous_results else "SIN resultados previos"
        
        prompt = f"""Eres un experto en analizar consultas sobre datos médicos.
        
FECHA ACTUAL DEL SISTEMA: {current_date}
IMPORTANTE: Si el usuario menciona un mes sin especificar año (ej: "Octubre"), ASUME EL AÑO ACTUAL ({datetime.now().year}).

CONTEXTO: El usuario está {context} de búsquedas anteriores.

CONSULTA: "{query}"

Tu tarea es analizar la intención y extraer información estructurada.

TIPOS DE INTENCIÓN:
1. "new_search": Nueva búsqueda desde cero
   Ejemplos: "Dame clientes de la semana pasada", "Busca pacientes con dolor"
   
2. "refine": Refinar/filtrar resultados existentes
   Ejemplos: "De esos, los que gastaron > $500", "Solo los de Agosto"
   Requiere: Que haya resultados previos
   
3. "calculate": Realizar cálculos sobre datos
   Ejemplos: "Sácame el 20%", "Cuál es el promedio", "Suma los montos"

EXTRACCIÓN DE FILTROS:
- Fechas: Detecta rangos (ej: "semana pasada", "Agosto", "entre X y Y")
  - Si dice "Octubre", debe ser {datetime.now().year}-10-01 a {datetime.now().year}-10-31
- Montos: Detecta rangos numéricos (ej: "> 500", "entre 100 y 1000")
- Campos: Detecta filtros por profesional, estado, motivo, etc.

CÁLCULOS:
- Detecta si pide: suma, promedio, porcentaje, crecimiento, etc.
- Extrae el porcentaje si lo menciona (ej: "20%", "el 15%")

Responde SOLO con JSON válido:
{{
  "intent": "new_search" | "refine" | "calculate",
  "next_action": "search" | "filter" | "calculate" | "end",
  "needs_calculation": true | false,
  "filters": {{
    "fecha_inicio": "YYYY-MM-DD" (opcional),
    "fecha_fin": "YYYY-MM-DD" (opcional),
    "monto_min": número (opcional),
    "monto_max": número (opcional),
    "profesional": "nombre" (opcional),
    "estado": "estado" (opcional)
  }},
  "calculation_type": "sum" | "average" | "percentage" | "growth" (opcional),
  "percentage_value": número (opcional, si pide porcentaje)
}}

JSON:"""

        try:
            response = self.anthropic_client.messages.create(
                model="claude-3-haiku-20240307",
                max_tokens=500,
                messages=[{"role": "user", "content": prompt}]
            )
            
            # Extraer JSON de la respuesta
            content = response.content[0].text.strip()
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0].strip()
            elif "{" not in content:
                return self._simple_intent_detection(query, has_previous_results)
            
            import json
            analysis = json.loads(content)
            return analysis
            
        except Exception as e:
            print(f"⚠️  Error en análisis LLM: {e}")
            return self._simple_intent_detection(query, has_previous_results)
    
    def _simple_intent_detection(
        self,
        query: str,
        has_previous_results: bool
    ) -> Dict[str, Any]:
        """
        Detección simple de intención sin LLM (fallback)
        
        Args:
            query: Consulta del usuario
            has_previous_results: Si hay resultados previos
            
        Returns:
            Dict con análisis básico
        """
        query_lower = query.lower()
        
        # Detectar cálculos
        calc_keywords = ["suma", "promedio", "porcentaje", "%", "total", "cuanto"]
        if any(kw in query_lower for kw in calc_keywords):
            return {
                "intent": "calculate",
                "next_action": "calculate",
                "needs_calculation": True,
                "filters": {}
            }
        
        # Detectar refinamiento
        refine_keywords = ["de esos", "de esas", "de los", "de las", "solo", "únicamente"]
        if has_previous_results and any(kw in query_lower for kw in refine_keywords):
            return {
                "intent": "refine",
                "next_action": "filter",
                "needs_calculation": False,
                "filters": {}
            }
        
        # Por defecto, nueva búsqueda
        return {
            "intent": "new_search",
            "next_action": "search",
            "needs_calculation": False,
            "filters": {}
        }
