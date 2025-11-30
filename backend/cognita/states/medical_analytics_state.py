"""
Estado Especializado para Analítica Médica Multi-Paso
Maneja consultas complejas que requieren múltiples pasos de refinamiento y cálculos
"""

from typing import TypedDict, List, Dict, Any, Optional


class MedicalAnalyticsState(TypedDict, total=False):
    """
    Estado para el subgrafo de analítica médica
    
    Piensa en esto como una "hoja de trabajo" que el sistema usa para
    resolver consultas médicas complejas paso a paso.
    
    Ejemplo de uso:
    Paso 1: "Dame clientes de la semana pasada"
      → current_results: [50 clientes]
      → search_history: ["Búsqueda inicial: semana pasada"]
    
    Paso 2: "De esos, los que gastaron > $500"
      → current_results: [12 clientes] (filtrados)
      → accumulated_filters: {"monto": "> 500"}
      → search_history: [..., "Filtro: monto > 500"]
    
    Paso 3: "Sácame el 20% de esos ingresos"
      → calculations: {"total": 8000, "percentage": 1600}
      → final_response: "El 20% de $8000 es $1600"
    """
    
    # ==================== INPUT (del usuario) ====================
    query: str
    """Consulta actual del usuario"""
    
    conversation_history: List[Dict[str, Any]]
    """Historial de la conversación completa"""
    
    user_id: str
    """ID del usuario (para tracking)"""
    
    # ==================== CONTEXTO DE BÚSQUEDA ====================
    current_results: List[Dict[str, Any]]
    """
    Resultados del paso actual
    Cada elemento es un registro de la base de datos (cita médica)
    Ejemplo: [
        {"id": 1, "paciente": "Juan", "monto": 600, ...},
        {"id": 2, "paciente": "María", "monto": 800, ...}
    ]
    """
    
    accumulated_filters: Dict[str, Any]
    """
    Filtros acumulados de todos los pasos
    Ejemplo: {
        "fecha_inicio": "2025-11-15",
        "fecha_fin": "2025-11-22",
        "monto_min": 500
    }
    """
    
    search_history: List[Dict[str, Any]]
    """
    Historial de pasos de búsqueda
    Ejemplo: [
        {"step": 1, "action": "search", "query": "semana pasada", "results_count": 50},
        {"step": 2, "action": "filter", "criteria": "monto > 500", "results_count": 12}
    ]
    """
    
    # ==================== ANÁLISIS NUMÉRICO ====================
    calculations: Dict[str, Any]
    """
    Resultados de cálculos matemáticos
    Ejemplo: {
        "sum_monto": 8000,
        "avg_monto": 666.67,
        "percentage_20": 1600,
        "count": 12
    }
    """
    
    # ==================== CONTROL DE FLUJO ====================
    next_action: str
    """
    Siguiente acción a ejecutar en el subgrafo
    Valores posibles:
    - "search": Nueva búsqueda en DB
    - "filter": Filtrar resultados existentes
    - "calculate": Realizar cálculos
    - "synthesize": Generar respuesta final
    - "end": Terminar y devolver al estado padre
    """
    
    needs_calculation: bool
    """Flag que indica si la consulta requiere cálculos numéricos"""
    
    # ==================== OUTPUT (al estado padre) ====================
    final_response: str
    """Respuesta final formateada para el usuario"""
    
    metadata: Dict[str, Any]
    """
    Metadatos adicionales para el estado padre
    Ejemplo: {
        "total_steps": 3,
        "total_results": 12,
        "execution_time_ms": 450
    }
    """
    
    error: Optional[str]
    """Mensaje de error si algo falló"""


# ==================== FUNCIONES AUXILIARES ====================

def create_initial_medical_state(
    query: str,
    user_id: str = "default",
    conversation_history: Optional[List[Dict]] = None
) -> MedicalAnalyticsState:
    """
    Crea un estado médico inicial para una nueva consulta
    
    Args:
        query: Consulta del usuario
        user_id: ID del usuario
        conversation_history: Historial de conversación
        
    Returns:
        Estado médico inicializado
    """
    return MedicalAnalyticsState(
        query=query,
        user_id=user_id,
        conversation_history=conversation_history or [],
        current_results=[],
        accumulated_filters={},
        search_history=[],
        calculations={},
        next_action="search",  # Por defecto, empezar con búsqueda
        needs_calculation=False,
        final_response="",
        metadata={},
        error=None
    )


def add_search_step(
    state: MedicalAnalyticsState,
    action: str,
    description: str,
    results_count: int
) -> MedicalAnalyticsState:
    """
    Agrega un paso al historial de búsqueda
    
    Args:
        state: Estado actual
        action: Tipo de acción ("search", "filter", "calculate")
        description: Descripción del paso
        results_count: Número de resultados después del paso
        
    Returns:
        Estado actualizado
    """
    step_number = len(state.get("search_history", [])) + 1
    
    new_step = {
        "step": step_number,
        "action": action,
        "description": description,
        "results_count": results_count
    }
    
    history = state.get("search_history", []).copy()
    history.append(new_step)
    
    state["search_history"] = history
    return state
