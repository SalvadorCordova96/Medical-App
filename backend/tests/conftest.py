"""
Configuración global de pytest
Fixtures compartidas entre todos los tests
"""

import pytest
import asyncio
import sys
from pathlib import Path

# Agregar backend al path
sys.path.insert(0, str(Path(__file__).parent.parent))

from cognita.states.state_padre import StateManager, CognitaState
from cognita.utils.routing_patterns import get_pattern_manager
from cognita.memory.hybrid_memory import HybridMemory


# ============================================================================
# FIXTURES: Event Loop
# ============================================================================

@pytest.fixture(scope="session")
def event_loop():
    """Proporciona event loop para tests async"""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


# ============================================================================
# FIXTURES: Estado
# ============================================================================

@pytest.fixture
def initial_state() -> CognitaState:
    """Estado inicial para tests"""
    return StateManager.initialize_state(
        query="Test query",
        context={"user_id": "test_user"}
    )


@pytest.fixture
def state_with_history() -> CognitaState:
    """Estado con historial de conversación"""
    state = StateManager.initialize_state(
        query="¿Cuál es tu nombre?",
        context={"user_id": "test_user"}
    )
    state["conversation_history"] = [
        {"query": "Hola", "response": "¡Hola! ¿Cómo estás?"},
        {"query": "¿Quién eres?", "response": "Soy CognitaIA"}
    ]
    return state


# ============================================================================
# FIXTURES: Pattern Manager
# ============================================================================

@pytest.fixture
def pattern_manager():
    """Proporciona instancia de PatternManager"""
    return get_pattern_manager()


# ============================================================================
# FIXTURES: Memory
# ============================================================================

@pytest.fixture
async def hybrid_memory():
    """Proporciona HybridMemory inicializado"""
    memory = HybridMemory()
    await memory.initialize()
    yield memory
    await memory.close()


# ============================================================================
# FIXTURES: Cleanup
# ============================================================================

@pytest.fixture(autouse=True)
def cleanup_after_test():
    """Cleanup automático después de cada test"""
    yield
    # Cleanup code aquí si es necesario


# ============================================================================
# MARKERS: Categorizar tests
# ============================================================================

def pytest_configure(config):
    """Registrar markers personalizados"""
    config.addinivalue_line(
        "markers", "unit: test unitario (rápido, sin dependencias externas)"
    )
    config.addinivalue_line(
        "markers", "integration: test de integración (requiere componentes)"
    )
    config.addinivalue_line(
        "markers", "async: test asincrónico"
    )
    config.addinivalue_line(
        "markers", "slow: test lento (requiere API o DB)"
    )
