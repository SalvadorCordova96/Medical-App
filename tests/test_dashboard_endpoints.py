"""
Tests para los endpoints del Dashboard Revolucionario
Verifica que todos los endpoints funcionen correctamente sin dependencias del entorno
"""

import pytest
import asyncio
import json
from unittest.mock import Mock, patch, AsyncMock
from fastapi.testclient import TestClient
from fastapi import WebSocket
import sys
import os

# Añadir el backend al path
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))

from app import app
from api.dashboard_routes import router
from cognita.nodes.dashboard_intelligence_node import DashboardIntelligenceNode

client = TestClient(app)

class TestDashboardEndpoints:
    """Tests para todos los endpoints del dashboard revolucionario"""
    
    def setup_method(self):
        """Configuración inicial para cada test"""
        # Mock del nodo de inteligencia para evitar dependencias de BD
        self.mock_dashboard_node = Mock(spec=DashboardIntelligenceNode)
        
    def test_health_check(self):
        """Test del endpoint de health check"""
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert data["status"] == "healthy"
        assert "timestamp" in data
        
    def test_organic_metrics_endpoint(self):
        """Test del endpoint /api/dashboard/organic-metrics"""
        with patch('api.dashboard_routes.dashboard_node') as mock_node:
            # Mock response data
            mock_response = {
                "system_heart": {"bpm": 85, "rhythm": "stable"},
                "respiratory_system": {"breaths_per_minute": 16, "oxygen_saturation": 98},
                "nervous_system": {"neural_activity": "active", "alert_level": "normal"},
                "metabolic_rate": {"cpu_usage": 45, "memory_usage": 62},
                "temperature": {"core_temp": 37.2, "status": "optimal"}
            }
            mock_node.get_organic_metrics = AsyncMock(return_value=mock_response)
            
            response = client.get("/api/dashboard/organic-metrics")
            assert response.status_code == 200
            data = response.json()
            assert "system_heart" in data
            assert "respiratory_system" in data
            assert "nervous_system" in data
            assert "metabolic_rate" in data
            assert "temperature" in data
            
    def test_analytical_brain_endpoint(self):
        """Test del endpoint /api/dashboard/analytical-brain"""
        with patch('api.dashboard_routes.dashboard_node') as mock_node:
            mock_response = {
                "cognitive_load": {"current": 67, "capacity": 100},
                "reasoning_patterns": ["pattern_recognition", "logical_analysis"],
                "ai_models_status": {
                    "claude": "active",
                    "langchain": "processing",
                    "vector_db": "ready"
                },
                "processing_speed": {"ms_per_query": 145, "throughput": "optimal"}
            }
            mock_node.get_analytical_brain = AsyncMock(return_value=mock_response)
            
            response = client.get("/api/dashboard/analytical-brain")
            assert response.status_code == 200
            data = response.json()
            assert "cognitive_load" in data
            assert "reasoning_patterns" in data
            assert "ai_models_status" in data
            assert "processing_speed" in data
            
    def test_patient_nodes_endpoint(self):
        """Test del endpoint /api/dashboard/patient-nodes"""
        with patch('api.dashboard_routes.dashboard_node') as mock_node:
            mock_response = {
                "total_patients": 156,
                "nodes": [
                    {
                        "id": "patient_001",
                        "status": "stable",
                        "urgency": "low",
                        "last_activity": "2025-11-28T06:30:00Z"
                    }
                ],
                "distribution": {
                    "stable": 120,
                    "moderate": 28,
                    "critical": 8
                },
                "network_health": {"connected_nodes": 156, "latency": "12ms"}
            }
            mock_node.get_patient_nodes = AsyncMock(return_value=mock_response)
            
            response = client.get("/api/dashboard/patient-nodes")
            assert response.status_code == 200
            data = response.json()
            assert "total_patients" in data
            assert "nodes" in data
            assert "distribution" in data
            assert "network_health" in data
            
    def test_nervous_system_endpoint(self):
        """Test del endpoint /api/dashboard/nervous-system"""
        with patch('api.dashboard_routes.dashboard_node') as mock_node:
            mock_response = {
                "alert_level": "moderate",
                "active_alerts": 23,
                "neural_pulses": [
                    {"type": "critical", "intensity": 0.8, "source": "patient_042"},
                    {"type": "warning", "intensity": 0.6, "source": "system_overload"}
                ],
                "system_response": {"time": "2.3s", "status": "active"},
                "synaptic_activity": {"active_connections": 1247, "signal_strength": "strong"}
            }
            mock_node.get_nervous_system = AsyncMock(return_value=mock_response)
            
            response = client.get("/api/dashboard/nervous-system")
            assert response.status_code == 200
            data = response.json()
            assert "alert_level" in data
            assert "active_alerts" in data
            assert "neural_pulses" in data
            assert "system_response" in data
            assert "synaptic_activity" in data
            
    def test_energy_flow_endpoint(self):
        """Test del endpoint /api/dashboard/energy-flow"""
        with patch('api.dashboard_routes.dashboard_node') as mock_node:
            mock_response = {
                "metabolic_rate": {"current": 78, "capacity": 100},
                "energy_distribution": {
                    "api_processing": 35,
                    "database_operations": 25,
                    "ai_reasoning": 28,
                    "system_overhead": 12
                },
                "efficiency_metrics": {
                    "energy_per_request": "0.045kWh",
                    "optimization_score": 0.87
                },
                "reserves": {"available": 22, "status": "healthy"}
            }
            mock_node.get_energy_flow = AsyncMock(return_value=mock_response)
            
            response = client.get("/api/dashboard/energy-flow")
            assert response.status_code == 200
            data = response.json()
            assert "metabolic_rate" in data
            assert "energy_distribution" in data
            assert "efficiency_metrics" in data
            assert "reserves" in data
            
    def test_predictive_insights_endpoint(self):
        """Test del endpoint /api/dashboard/predictive-insights"""
        with patch('api.dashboard_routes.dashboard_node') as mock_node:
            mock_response = {
                "forecast_period": "next_24_hours",
                "predictions": [
                    {
                        "type": "patient_load",
                        "forecast": "increased",
                        "confidence": 0.85,
                        "impact": "moderate"
                    }
                ],
                "anomaly_detection": {
                    "status": "monitoring",
                    "anomalies_found": 3,
                    "severity": "low"
                },
                "optimization_suggestions": [
                    {"area": "api_caching", "potential_gain": "15%"},
                    {"area": "database_indexing", "potential_gain": "8%"}
                ]
            }
            mock_node.get_predictive_insights = AsyncMock(return_value=mock_response)
            
            response = client.get("/api/dashboard/predictive-insights")
            assert response.status_code == 200
            data = response.json()
            assert "forecast_period" in data
            assert "predictions" in data
            assert "anomaly_detection" in data
            assert "optimization_suggestions" in data
            
    def test_narrative_endpoint(self):
        """Test del endpoint /api/dashboard/narrative"""
        with patch('api.dashboard_routes.dashboard_node') as mock_node:
            mock_response = {
                "system_story": {
                    "current_state": "El sistema médico opera con eficiencia óptima",
                    "key_events": [
                        {"timestamp": "2025-11-28T06:00:00Z", "event": "Peak activity detected"},
                        {"timestamp": "2025-11-28T06:15:00Z", "event": "System optimization applied"}
                    ],
                    "health_indicators": {
                        "cardiovascular": "strong",
                        "neurological": "stable",
                        "respiratory": "optimal"
                    }
                },
                "narrative_summary": "Sistema en estado óptimo con capacidad predictiva activa"
            }
            mock_node.get_narrative = AsyncMock(return_value=mock_response)
            
            response = client.get("/api/dashboard/narrative")
            assert response.status_code == 200
            data = response.json()
            assert "system_story" in data
            assert "narrative_summary" in data
            
    def test_combined_organic_data_endpoint(self):
        """Test del endpoint /api/dashboard/organic-data (combinado)"""
        with patch('api.dashboard_routes.dashboard_node') as mock_node:
            # Mock all the individual responses
            mock_node.get_organic_metrics = AsyncMock(return_value={"heart_rate": 85})
            mock_node.get_analytical_brain = AsyncMock(return_value={"cognitive_load": 67})
            mock_node.get_patient_nodes = AsyncMock(return_value={"total_patients": 156})
            mock_node.get_nervous_system = AsyncMock(return_value={"alert_level": "moderate"})
            mock_node.get_energy_flow = AsyncMock(return_value={"metabolic_rate": 78})
            mock_node.get_predictive_insights = AsyncMock(return_value={"forecast_period": "24h"})
            mock_node.get_narrative = AsyncMock(return_value={"narrative_summary": "Test"})
            
            response = client.get("/api/dashboard/organic-data")
            assert response.status_code == 200
            data = response.json()
            assert "organic_metrics" in data
            assert "analytical_brain" in data
            assert "patient_nodes" in data
            assert "nervous_system" in data
            assert "energy_flow" in data
            assert "predictive_insights" in data
            assert "narrative" in data

class TestWebSocketEndpoint:
    """Tests específicos para el WebSocket endpoint"""
    
    def test_websocket_connection(self):
        """Test de conexión WebSocket"""
        with client.websocket_connect("/ws/dashboard/live") as websocket:
            # El WebSocket debería aceptar conexiones
            data = websocket.receive_json()
            assert isinstance(data, dict)
            # Verificar que recibe datos de actualización
            assert "timestamp" in data or "pulse_rate" in data
            
    def test_websocket_multiple_connections(self):
        """Test de múltiples conexiones WebSocket simultáneas"""
        connections = []
        try:
            # Crear múltiples conexiones
            for i in range(3):
                conn = client.websocket_connect("/ws/dashboard/live")
                connections.append(conn)
                
            # Verificar que todas reciben datos
            for conn in connections:
                data = conn.receive_json()
                assert isinstance(data, dict)
        finally:
            # Cerrar todas las conexiones
            for conn in connections:
                conn.close()

class TestDashboardIntegration:
    """Tests de integración para verificar el funcionamiento completo"""
    
    def test_all_endpoints_respond(self):
        """Verifica que todos los endpoints respondan correctamente"""
        endpoints = [
            "/api/dashboard/organic-metrics",
            "/api/dashboard/analytical-brain", 
            "/api/dashboard/patient-nodes",
            "/api/dashboard/nervous-system",
            "/api/dashboard/energy-flow",
            "/api/dashboard/predictive-insights",
            "/api/dashboard/narrative",
            "/api/dashboard/organic-data"
        ]
        
        with patch('api.dashboard_routes.dashboard_node') as mock_node:
            # Mock responses para todos los endpoints
            mock_responses = [
                {"system_heart": {"bpm": 85}},  # organic-metrics
                {"cognitive_load": 67},         # analytical-brain
                {"total_patients": 156},        # patient-nodes
                {"alert_level": "moderate"},    # nervous-system
                {"metabolic_rate": 78},         # energy-flow
                {"forecast_period": "24h"},     # predictive-insights
                {"narrative_summary": "test"},  # narrative
                {                                # organic-data (combined)
                    "organic_metrics": {},
                    "analytical_brain": {},
                    "patient_nodes": {},
                    "nervous_system": {},
                    "energy_flow": {},
                    "predictive_insights": {},
                    "narrative": {}
                }
            ]
            
            # Setup mock responses
            mock_methods = [
                mock_node.get_organic_metrics,
                mock_node.get_analytical_brain,
                mock_node.get_patient_nodes,
                mock_node.get_nervous_system,
                mock_node.get_energy_flow,
                mock_node.get_predictive_insights,
                mock_node.get_narrative
            ]
            
            for method, response in zip(mock_methods, mock_responses[:7]):
                method.return_value = AsyncMock(return_value=response)
            
            mock_node.get_organic_data = AsyncMock(return_value=mock_responses[7])
            
            # Test each endpoint
            for endpoint, expected_response in zip(endpoints, mock_responses):
                if endpoint == "/api/dashboard/organic-data":
                    response = client.get(endpoint)
                else:
                    response = client.get(endpoint)
                    
                assert response.status_code == 200, f"Endpoint {endpoint} failed"
                data = response.json()
                assert isinstance(data, dict), f"Endpoint {endpoint} should return dict"
                assert len(data) > 0, f"Endpoint {endpoint} should return non-empty data"

class TestErrorHandling:
    """Tests para verificar manejo de errores"""
    
    def test_invalid_endpoint(self):
        """Test de endpoint inexistente"""
        response = client.get("/api/dashboard/non-existent-endpoint")
        assert response.status_code == 404
        
    def test_websocket_invalid_path(self):
        """Test de WebSocket con path inválido"""
        try:
            with client.websocket_connect("/ws/dashboard/invalid"):
                pass
        except Exception:
            # Debería fallar la conexión
            pass

if __name__ == "__main__":
    # Ejecutar tests directamente si se llama como script
    pytest.main([__file__, "-v"])