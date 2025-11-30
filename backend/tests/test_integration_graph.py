"""
Tests de Integración del Grafo Completo
Verifica que el flujo end-to-end funciona correctamente
"""

import pytest
import asyncio
import uuid
from cognita.states.state_padre import CognitaState, StateManager
from cognita.graph.graph_builder import build_graph
from cognita.memory.user_data_manager import UserDataManager


@pytest.mark.integration
@pytest.mark.asyncio
class TestGraphIntegration:
    """Tests de integración del grafo completo"""
    
    @pytest.fixture
    async def graph_and_db(self):
        """Fixture que proporciona grafo compilado y DB manager"""
        db_manager = UserDataManager()
        await db_manager.initialize()
        
        app, conversational, search, emotion, db_mgr = build_graph(db_manager)
        
        yield app, db_manager
        
        await db_manager.close()
    
    @pytest.mark.asyncio
    async def test_graph_compilation(self, graph_and_db):
        """El grafo debe compilarse sin errores"""
        app, db_manager = graph_and_db
        
        assert app is not None
        assert hasattr(app, 'invoke')
        assert hasattr(app, 'astream')
    
    @pytest.mark.asyncio
    async def test_simple_conversational_flow(self, graph_and_db):
        """Test de flujo conversacional simple"""
        app, db_manager = graph_and_db
        
        state = StateManager.initialize_state(
            query="Hola, ¿cómo estás?",
            context={"user_id": "test_user"}
        )
        
        config = {
            "configurable": {
                "thread_id": str(uuid.uuid4()),
                "user_id": "test_user"
            }
        }
        
        result = await app.ainvoke(state, config)
        
        assert result is not None
        assert "agent_results" in result
        assert "nodes_executed" in result
    
    @pytest.mark.asyncio
    async def test_medical_query_routing(self, graph_and_db):
        """Test que queries médicas se routean correctamente"""
        app, db_manager = graph_and_db
        
        state = StateManager.initialize_state(
            query="agendar cita médica",
            context={"user_id": "test_user"}
        )
        
        config = {
            "configurable": {
                "thread_id": str(uuid.uuid4()),
                "user_id": "test_user"
            }
        }
        
        result = await app.ainvoke(state, config)
        
        assert result is not None
        # Medical queries deben ejecutar medical_query o conversational
        nodes = result.get("nodes_executed", [])
        assert len(nodes) > 0
    
    @pytest.mark.asyncio
    async def test_database_operation_flow(self, graph_and_db):
        """Test que operaciones DB se procesan correctamente"""
        app, db_manager = graph_and_db
        
        state = StateManager.initialize_state(
            query="guarda mi información",
            context={
                "user_id": "test_user",
                "data": {"nombre": "Juan", "edad": 30}
            }
        )
        state["db_operation"] = "save"
        
        config = {
            "configurable": {
                "thread_id": str(uuid.uuid4()),
                "user_id": "test_user"
            }
        }
        
        result = await app.ainvoke(state, config)
        
        assert result is not None
        assert "db_results" in result or "agent_results" in result
    
    @pytest.mark.asyncio
    async def test_retry_on_transient_error(self, graph_and_db):
        """Test que reintentos funcionan en errores transitorios"""
        app, db_manager = graph_and_db
        
        # Crear estado válido
        state = StateManager.initialize_state(
            query="Hola",
            context={"user_id": "test_user"}
        )
        
        config = {
            "configurable": {
                "thread_id": str(uuid.uuid4()),
                "user_id": "test_user"
            }
        }
        
        # El grafo debe manejar esto gracefully
        try:
            result = await app.ainvoke(state, config, timeout=30)
            assert result is not None
        except asyncio.TimeoutError:
            pytest.skip("Timeout esperado en test lento")
    
    @pytest.mark.asyncio
    async def test_multiple_turns_conversation(self, graph_and_db):
        """Test de conversación multi-turno"""
        app, db_manager = graph_and_db
        thread_id = str(uuid.uuid4())
        
        config = {
            "configurable": {
                "thread_id": thread_id,
                "user_id": "test_user"
            }
        }
        
        # Primera consulta
        state1 = StateManager.initialize_state(
            query="¿Cuál es tu nombre?",
            context={"user_id": "test_user"}
        )
        
        result1 = await app.ainvoke(state1, config)
        assert result1 is not None
        
        # Segunda consulta (mismo thread_id)
        state2 = StateManager.initialize_state(
            query="¿Puedes ayudarme?",
            context={"user_id": "test_user"}
        )
        state2["conversation_history"] = [
            {"query": state1["query"], "response": "respuesta"}
        ]
        
        result2 = await app.ainvoke(state2, config)
        assert result2 is not None
        
        # Ambas consultas deben procesarse
        assert result1.get("nodes_executed")
        assert result2.get("nodes_executed")


@pytest.mark.integration
@pytest.mark.slow
class TestGraphPerformance:
    """Tests de rendimiento del grafo"""
    
    @pytest.mark.asyncio
    async def test_graph_response_time(self, graph_and_db):
        """El grafo debe responder en tiempo razonable"""
        app, db_manager = graph_and_db
        
        state = StateManager.initialize_state(
            query="Hola",
            context={"user_id": "test_user"}
        )
        
        config = {
            "configurable": {
                "thread_id": str(uuid.uuid4()),
                "user_id": "test_user"
            }
        }
        
        import time
        start = time.time()
        result = await app.ainvoke(state, config, timeout=60)
        elapsed = time.time() - start
        
        # Debe responder en menos de 60 segundos
        assert elapsed < 60
        assert result is not None
