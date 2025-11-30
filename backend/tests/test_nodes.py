"""
Tests Unitarios de Nodos
Verifica que cada nodo funciona correctamente en aislamiento
"""

import pytest
import asyncio
from unittest.mock import Mock, AsyncMock, patch, MagicMock
from cognita.states.state_padre import CognitaState, StateManager
from cognita.nodes.node_conversacional import (
    node_conversacional,
    _build_prompt,
    _get_anthropic_client
)


@pytest.mark.unit
@pytest.mark.asyncio
class TestNodeConversacional:
    """Tests del nodo conversacional"""
    
    @pytest.mark.asyncio
    async def test_node_conversacional_basic(self, initial_state):
        """node_conversacional debe retornar estructura correcta"""
        result = await node_conversacional(initial_state)
        
        assert "agent_results" in result
        assert "conversational" in result["agent_results"]
        assert "nodes_executed" in result
        assert "conversational" in result["nodes_executed"] or "conversational_skipped" in result["nodes_executed"]
    
    @pytest.mark.asyncio
    async def test_node_conversacional_skips_medical(self, initial_state):
        """node_conversacional debe ceder para consultas médicas"""
        initial_state["query"] = "agendar cita con el doctor"
        
        result = await node_conversacional(initial_state)
        
        assert result["nodes_executed"][0] == "conversational_skipped"
        assert result["agent_results"]["conversational"]["response"] == ""
    
    @pytest.mark.asyncio
    async def test_node_conversacional_handles_error(self):
        """node_conversacional debe manejar errores gracefully"""
        invalid_state = {"query": None}  # Query inválida
        
        result = await node_conversacional(invalid_state)
        
        assert "error" in result["nodes_executed"][0] or "conversational" in result["nodes_executed"][0]
        assert result["agent_results"]["conversational"]["response"]  # Debe haber respuesta
    
    def test_build_prompt_first_interaction(self):
        """build_prompt debe crear prompt especial para primera interacción"""
        prompt = _build_prompt("Hola", [])
        
        assert "PRIMERA interacción" in prompt or "primera" in prompt.lower()
        assert "bienvenida" in prompt.lower()
    
    def test_build_prompt_with_history(self):
        """build_prompt debe incluir historial"""
        history = [
            {"query": "Hola", "response": "¡Hola!"},
            {"query": "¿Cómo estás?", "response": "Bien, gracias"}
        ]
        
        prompt = _build_prompt("¿Cómo te llamas?", history)
        
        assert "Hola" in prompt
        assert "¿Cómo estás?" in prompt
        assert "¿Cómo te llamas?" in prompt
    
    def test_build_prompt_no_invention(self):
        """build_prompt debe avisar de no inventar datos"""
        prompt = _build_prompt("query", [])
        
        assert "NO inventes" in prompt or "inventes" in prompt.lower()


@pytest.mark.unit
class TestNodeConversacionalUnit:
    """Tests unitarios puros (sin async)"""
    
    def test_anthropic_client_caching(self):
        """Cliente Anthropic debe ser cacheado"""
        with patch("anthropic.Anthropic") as mock_anthropic:
            # Primera llamada
            client1 = _get_anthropic_client()
            call_count_1 = mock_anthropic.call_count
            
            # Segunda llamada
            client2 = _get_anthropic_client()
            call_count_2 = mock_anthropic.call_count
            
            # Debe ser singleton
            assert client1 is client2
            assert call_count_1 == call_count_2  # No debe reinicializar


@pytest.mark.integration
@pytest.mark.asyncio
class TestNodeConversacionalIntegration:
    """Tests de integración del nodo conversacional"""
    
    @pytest.mark.asyncio
    @pytest.mark.slow
    async def test_full_conversation_flow(self):
        """Test de conversación completa (si Anthropic está disponible)"""
        state1 = StateManager.initialize_state(
            query="Hola, ¿cuál es tu nombre?",
            context={"user_id": "test_user"}
        )
        
        result1 = await node_conversacional(state1)
        assert result1["nodes_executed"][0] in ["conversational", "conversational_skipped"]
        
        # Segunda consulta con historial
        state2 = StateManager.initialize_state(
            query="¿Puedes ayudarme?",
            context={"user_id": "test_user"}
        )
        state2["conversation_history"] = [
            {"query": state1["query"], "response": result1["agent_results"]["conversational"].get("response", "")}
        ]
        
        result2 = await node_conversacional(state2)
        assert result2["nodes_executed"][0] in ["conversational", "conversational_skipped"]
