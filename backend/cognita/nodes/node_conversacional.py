"""
Nodo Conversacional - Refactorizado para LangGraph moderno
Usa patrón funcional puro (sin clases con __call__)
"""

from typing import Dict, Any, AsyncGenerator
import anthropic
import logging
from functools import lru_cache
from cognita.states.state_padre import CognitaState
from cognita.config.settings import get_settings
from cognita.utils.routing_patterns import get_pattern_manager

logger = logging.getLogger(__name__)


# ============================================================================
# CLIENTE SINGLETON (caché de cliente Anthropic)
# ============================================================================

@lru_cache(maxsize=1)
def _get_anthropic_client() -> anthropic.Anthropic | None:
    """
    Obtiene cliente Anthropic singleton con caché
    
    VENTAJA: Solo se inicializa UNA VEZ durante toda la ejecución
    """
    try:
        settings = get_settings()
        api_key = settings.ANTHROPIC_API_KEY
        if not api_key:
            logger.warning("⚠️ ANTHROPIC_API_KEY no configurada")
            return None
        return anthropic.Anthropic(api_key=api_key)
    except Exception as e:
        logger.error(f"❌ Error inicializando Anthropic: {e}")
        return None


# ============================================================================
# FUNCIÓN PURA: Nodo Conversacional (reemplaza la clase)
# ============================================================================

async def node_conversacional(state: CognitaState) -> Dict[str, Any]:
    """
    Nodo conversacional - Patrón funcional PURO
    ✓ Compatible con LangGraph moderno
    ✓ Testeable sin mocks complejos
    ✓ Sin efectos secundarios ocultos
    
    Args:
        state: Estado del grafo
        
    Returns:
        Actualizaciones de estado
    """
    try:
        query = state.get("query", "")
        conversation_history = state.get("conversation_history", [])
        agent_results = state.get("agent_results", {})
        
        # Verificar si hay datos médicos ya procesados que necesitan síntesis
        if "medical_intelligence" in agent_results:
            logger.info("🏥 Sintetizando datos de medical_intelligence")
            medical_data = agent_results["medical_intelligence"]
            response = await _synthesize_medical_data(query, medical_data)
            
            return {
                "agent_results": {
                    **agent_results,  # Mantener datos médicos
                    "conversational": {"response": response}
                },
                "nodes_executed": state.get("nodes_executed", []) + ["conversational"],
                "conversation_history": [{"query": query, "response": response}]
            }
        
        # Verificar si hay datos de dashboard que necesitan síntesis
        if "dashboard_intelligence" in agent_results:
            logger.info("🖥️ Sintetizando datos de dashboard_intelligence")
            dashboard_data = agent_results["dashboard_intelligence"]
            response = await _synthesize_dashboard_data(query, dashboard_data)
            
            return {
                "agent_results": {
                    **agent_results,
                    "conversational": {"response": response}
                },
                "nodes_executed": state.get("nodes_executed", []) + ["conversational"],
                "conversation_history": [{"query": query, "response": response}]
            }
        
        # Detectar intención médica (evitar respuesta conversacional si aún no se procesó)
        pattern_manager = get_pattern_manager()
        if pattern_manager.has_pattern(query.lower(), "medical"):
            logger.info("🏥 Intención médica → cediendo control a medical_query")
            return {
                "agent_results": {"conversational": {"response": ""}},
                "nodes_executed": ["conversational_skipped"]
            }

        # Generar respuesta conversacional normal
        response = await _generate_response(query, conversation_history)

        return {
            "agent_results": {"conversational": {"response": response}},
            "nodes_executed": [" conversational"],
            "conversation_history": [{"query": query, "response": response}]
        }

    except Exception as e:
        logger.error(f"❌ Error en node_conversacional: {e}", exc_info=True)
        return {
            "agent_results": {"conversational": {"response": "Disculpa, tuve un problema."}},
            "nodes_executed": ["conversational_error"]
        }


# ============================================================================
# FUNCIONES AUXILIARES (funciones puras)
# ============================================================================

async def _generate_response(query: str, conversation_history: list) -> str:
    """
    Genera respuesta usando Anthropic (función pura)
    
    Args:
        query: Consulta del usuario
        conversation_history: Historial de conversación
        
    Returns:
        Respuesta del LLM
    """
    client = _get_anthropic_client()
    if not client:
        logger.warning("⚠️ Cliente Anthropic no disponible")
        return "Lo siento, no tengo acceso al servicio de IA."

    try:
        prompt = _build_prompt(query, conversation_history)
        
        response = client.messages.create(
            model="claude-3-haiku-20240307",
            max_tokens=500,
            messages=[{"role": "user", "content": prompt}]
        )
        
        return response.content[0].text.strip()
        
    except Exception as e:
        logger.error(f"❌ Error generando respuesta con Anthropic: {e}", exc_info=True)
        return "Disculpa, tuve un problema."


def _build_prompt(query: str, history: list) -> str:
    """Construye prompt con contexto del historial (función pura)"""
    
    if not history or len(history) == 0:
        return f"""Eres CognitaIA, un asistente conversacional empático y profesional.

CONTEXTO: Esta es la PRIMERA interacción con este usuario.

INSTRUCCIONES:
- Da una bienvenida formal pero cálida a CognitaIA
- Preséntate brevemente (eres un asistente de IA avanzado)
- Pregunta en qué puedes ayudar
- Sé conciso (máximo 3-4 líneas)
- Responde en español
- NO inventes conversaciones previas

CONSULTA DEL USUARIO: "{query}"

Tu respuesta de bienvenida:"""
    
    # Si hay historial
    prompt = """Eres CognitaIA, un asistente conversacional empático y natural.

INSTRUCCIONES:
- Sé amigable, cálido y conversacional
- Mantén respuestas concisas pero empáticas
- Responde en español
- Revisa el historial completo para recordar información del usuario
- Usa SOLO información real del historial, NO inventes datos

HISTORIAL COMPLETO:
"""

    for interaction in history:
        prompt += f"Usuario: {interaction.get('query', '')}\n"
        if 'response' in interaction:
            prompt += f"Asistente: {interaction.get('response', '')}\n"

    prompt += f"\nCONSULTA ACTUAL: \"{query}\"\n\n"
    prompt += "Tu respuesta (usa información del historial si es relevante):"

    return prompt


async def _synthesize_medical_data(query: str, medical_data: dict) -> str:
    """Sintetiza datos médicos en texto legible usando LLM"""
    try:
        client = _get_anthropic_client()
        if not client:
            return "Datos médicos recuperados (cliente LLM no disponible)"
        
        import json
        data_json = json.dumps(medical_data, indent=2, ensure_ascii=False)
        
        prompt = f"""Eres un asistente médico. El usuario preguntó: "{query}"

DATOS MÉDICOS RECUPERADOS:
{data_json}

INSTRUCCIONES:
1. Sintetiza estos datos en una respuesta clara y profesional
2. Usa lenguaje médico apropiado pero comprensible
3. Organiza la información de forma lógica
4. Si hay pacientes, citas o estadísticas, preséntelas de forma estructurada
5. Responde en español

RESPUESTA:"""

        message = client.messages.create(
            model="claude-3-haiku-20240307",
            max_tokens=800,
            messages=[{"role": "user", "content": prompt}]
        )
        
        return message.content[0].text.strip()
        
    except Exception as e:
        logger.error(f"Error sintetizando datos médicos: {e}")
        return f"Datos médicos recuperados: {medical_data.get('query_type', 'consulta')}"


async def _synthesize_dashboard_data(query: str, dashboard_data: dict) -> str:
    """Sintetiza datos de dashboard en texto legible"""
    try:
        client = _get_anthropic_client()
        if not client:
            return "Dashboard actualizado (cliente LLM no disponible)"
        
        import json
        data_json = json.dumps(dashboard_data, indent=2, ensure_ascii=False)
        
        prompt = f"""Eres un asistente de análisis de sistemas. El usuario preguntó: "{query}"

DATOS DEL DASHBOARD:
{data_json}

INSTRUCCIONES:
1. Sintetiza estos datos en un resumen ejecutivo claro
2. Destaca métricas clave y tendencias importantes
3. Usa metáforas orgánicas si están presentes en los datos
4. Responde en español

RESPUESTA:"""

        message = client.messages.create(
            model="claude-3-haiku-20240307",
            max_tokens=600,
            messages=[{"role": "user", "content": prompt}]
        )
        
        return message.content[0].text.strip()
        
    except Exception as e:
        logger.error(f"Error sintetizando datos de dashboard: {e}")
        return "Dashboard actualizado con nuevas métricas"


async def stream_response(
    query: str,
    conversation_history: list
) -> AsyncGenerator[str, None]:
    """
    Genera respuesta en streaming (token por token)
    Para usar con TTS en tiempo real
    
    Args:
        query: Consulta del usuario
        conversation_history: Historial
        
    Yields:
        Tokens de respuesta
    """
    client = _get_anthropic_client()
    if not client:
        yield "Lo siento, no tengo acceso al servicio de IA."
        return
    
    try:
        prompt = _build_prompt(query, conversation_history)
        
        with client.messages.stream(
            model="claude-3-haiku-20240307",
            max_tokens=500,
            messages=[{"role": "user", "content": prompt}]
        ) as stream:
            for text in stream.text_stream:
                yield text
                
    except Exception as e:
        logger.error(f"❌ Error en stream_response: {e}", exc_info=True)
        yield "Disculpa, tuve un problema."


# ============================================================================
# EXPORTACIONES
# ============================================================================
__all__ = [
    "node_conversacional",
    "stream_response",
]
