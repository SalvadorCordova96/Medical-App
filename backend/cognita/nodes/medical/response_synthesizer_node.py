"""
Response Synthesizer Node - Genera respuesta final
Formatea los resultados y cálculos en lenguaje natural
"""

from typing import Dict, Any
import anthropic
from cognita.states.medical_analytics_state import MedicalAnalyticsState
from cognita.config.settings import get_settings


class ResponseSynthesizerNode:
    """
    Nodo Sintetizador de Respuestas
    
    Analogía: Como un reportero que toma todos los datos y los
    convierte en un artículo fácil de entender.
    
    Responsabilidades:
    1. Tomar current_results y calculations
    2. Generar respuesta en lenguaje natural
    3. Incluir datos relevantes y contexto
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
        Genera respuesta final formateada
        
        Args:
            state: Estado actual del subgrafo médico
            
        Returns:
            Actualización del estado con final_response
        """
        query = state.get("query", "")
        current_results = state.get("current_results", [])
        calculations = state.get("calculations", {})
        search_history = state.get("search_history", [])
        
        print(f"📝 ResponseSynthesizer: Generando respuesta")
        
        # Generar respuesta
        if self.anthropic_client:
            response = self._synthesize_with_llm(
                query, current_results, calculations, search_history
            )
        else:
            response = self._synthesize_simple(
                query, current_results, calculations
            )
        
        # Preparar metadata
        metadata = {
            "total_results": len(current_results),
            "total_steps": len(search_history),
            "has_calculations": bool(calculations)
        }
        
        return {
            "final_response": response,
            "metadata": metadata,
            "next_action": "end"
        }
    
    def _synthesize_with_llm(
        self,
        query: str,
        results: list,
        calculations: dict,
        history: list
    ) -> str:
        """
        Genera respuesta usando LLM
        
        Args:
            query: Consulta original
            results: Resultados actuales
            calculations: Cálculos realizados
            history: Historial de pasos
            
        Returns:
            Respuesta formateada
        """
        # Preparar contexto
        context_parts = []
        
        if history:
            steps_summary = "\n".join([
                f"Paso {s['step']}: {s['description']} → {s['results_count']} resultados"
                for s in history
            ])
            context_parts.append(f"Pasos realizados:\n{steps_summary}")
        
        if calculations:
            import json
            calc_summary = json.dumps(calculations, indent=2, ensure_ascii=False)
            context_parts.append(f"Cálculos:\n{calc_summary}")
        
        if results:
            # Mostrar solo primeros 5 resultados
            sample = results[:5]
            results_summary = "\n".join([
                f"- {r.get('paciente', 'N/A')}: ${r.get('monto', 0)} ({r.get('fecha', 'N/A')})"
                for r in sample
            ])
            context_parts.append(f"Muestra de resultados ({len(results)} total):\n{results_summary}")
        
        context = "\n\n".join(context_parts)
        
        prompt = f"""Eres un asistente médico administrativo.

CONSULTA DEL USUARIO: "{query}"

DATOS DISPONIBLES:
{context}

INSTRUCCIONES:
- Responde de forma profesional y concisa
- Menciona los números importantes (totales, promedios, porcentajes)
- Si hay múltiples pasos, resume el proceso
- Usa formato claro con bullets si es necesario
- Máximo 4-5 líneas

Respuesta:"""

        try:
            response = self.anthropic_client.messages.create(
                model="claude-3-haiku-20240307",
                max_tokens=300,
                messages=[{"role": "user", "content": prompt}]
            )
            return response.content[0].text.strip()
        except Exception as e:
            print(f"⚠️  Error en síntesis LLM: {e}")
            return self._synthesize_simple(query, results, calculations)
    
    def _synthesize_simple(
        self,
        query: str,
        results: list,
        calculations: dict
    ) -> str:
        """
        Genera respuesta simple sin LLM (fallback)
        
        Args:
            query: Consulta original
            results: Resultados actuales
            calculations: Cálculos realizados
            
        Returns:
            Respuesta básica
        """
        parts = []
        
        # Resultados
        if results:
            parts.append(f"Encontré {len(results)} registros.")
        else:
            parts.append("No encontré registros que coincidan.")
        
        # Cálculos
        if "sum_monto" in calculations:
            parts.append(f"Total: ${calculations['sum_monto']:.2f}")
        
        if "avg_monto" in calculations:
            parts.append(f"Promedio: ${calculations['avg_monto']:.2f}")
        
        if "amount" in calculations and "percentage" in calculations:
            parts.append(
                f"El {calculations['percentage']}% de ${calculations['total']:.2f} "
                f"es ${calculations['amount']:.2f}"
            )
        
        if "by_profesional" in calculations:
            top_prof = sorted(
                calculations["by_profesional"].items(),
                key=lambda x: x[1],
                reverse=True
            )[:3]
            prof_summary = ", ".join([f"{p}: ${m:.2f}" for p, m in top_prof])
            parts.append(f"Top profesionales: {prof_summary}")
        
        return " ".join(parts)
