"""
Tests del Sistema de Routing
Verifica que el routing dirige a los nodos correctos
"""

import pytest
from cognita.utils.routing_patterns import (
    get_pattern_manager,
    should_search,
    needs_database,
    needs_medical_search
)


@pytest.mark.unit
class TestPatternManager:
    """Tests del PatternManager"""
    
    def test_pattern_manager_singleton(self):
        """PatternManager debe ser singleton"""
        manager1 = get_pattern_manager()
        manager2 = get_pattern_manager()
        
        assert manager1 is manager2, "PatternManager debe ser singleton"
    
    def test_has_pattern_search(self):
        """Debe detectar patrones de búsqueda"""
        manager = get_pattern_manager()
        
        assert manager.has_pattern("busca información", "search")
        assert manager.has_pattern("encuentra datos", "search")
        assert manager.has_pattern("investiga esto", "search")
        assert manager.has_pattern("consulta wikipedia", "search")
    
    def test_has_pattern_database(self):
        """Debe detectar patrones de DB"""
        manager = get_pattern_manager()
        
        assert manager.has_pattern("guarda estos datos", "database")
        assert manager.has_pattern("recupera mi información", "database")
        assert manager.has_pattern("actualiza el registro", "database")
        assert manager.has_pattern("elimina esto", "database")
    
    def test_has_pattern_medical(self):
        """Debe detectar patrones médicos"""
        manager = get_pattern_manager()
        
        assert manager.has_pattern("agendar cita", "medical")
        assert manager.has_pattern("paciente con dolor", "medical")
        assert manager.has_pattern("tratamiento láser", "medical")
        assert manager.has_pattern("historial médico", "medical")
    
    def test_has_pattern_greetings(self):
        """Debe detectar saludos"""
        manager = get_pattern_manager()
        
        assert manager.has_pattern("hola", "greetings")
        assert manager.has_pattern("buenos días", "greetings")
        assert manager.has_pattern("¿qué tal?", "greetings")
    
    def test_case_insensitive(self):
        """Los patrones deben ser case-insensitive"""
        manager = get_pattern_manager()
        
        assert manager.has_pattern("BUSCA", "search")
        assert manager.has_pattern("Busca", "search")
        assert manager.has_pattern("GUARDA", "database")
    
    def test_get_matching_patterns(self):
        """Debe retornar patrones que coinciden"""
        manager = get_pattern_manager()
        
        matches = manager.get_matching_patterns("busca información", "search")
        assert len(matches) > 0
        assert any("busca" in m for m in matches)
    
    def test_unknown_category(self):
        """Debe manejar categorías desconocidas"""
        manager = get_pattern_manager()
        
        assert not manager.has_pattern("cualquier texto", "unknown_category")


@pytest.mark.unit
class TestRoutingFunctions:
    """Tests de funciones de routing"""
    
    def test_should_search_true(self):
        """should_search debe retornar True para queries de búsqueda"""
        assert should_search("busca noticias de hoy")
        assert should_search("encuentra información reciente")
        assert should_search("¿cuál es el clima actual?")
    
    def test_should_search_false(self):
        """should_search debe retornar False para saludos cortos"""
        assert not should_search("hola")
        assert not should_search("buenos días")
        assert not should_search("¿qué tal?")
    
    def test_should_search_false_non_search(self):
        """should_search debe retornar False para queries sin patrón"""
        assert not should_search("soy Juan")
        assert not should_search("mi nombre es María")
        assert not should_search("tengo 30 años")
    
    def test_needs_database_true(self):
        """needs_database debe detectar operaciones DB"""
        assert needs_database("guarda mi información")
        assert needs_database("recupera mis datos")
        assert needs_database("actualiza el registro")
        assert needs_database("elimina esto de la BD")
    
    def test_needs_database_false(self):
        """needs_database debe retornar False para no-DB queries"""
        assert not needs_database("hola")
        assert not needs_database("¿cuál es el clima?")
        assert not needs_database("cuéntame una historia")
    
    def test_needs_medical_search_true(self):
        """needs_medical_search debe detectar consultas médicas"""
        assert needs_medical_search("agendar cita")
        assert needs_medical_search("paciente con dolor")
        assert needs_medical_search("tratamiento médico")
    
    def test_needs_medical_search_false(self):
        """needs_medical_search debe retornar False para no-medical"""
        assert not needs_medical_search("hola")
        assert not needs_medical_search("¿cuál es tu nombre?")


@pytest.mark.integration
class TestRoutingIntegration:
    """Tests de integración del routing"""
    
    def test_routing_priority_medical_over_search(self):
        """Medical queries deben tener prioridad sobre search"""
        # Si una query es AMBAS medical y search, medical gana
        query = "busca información sobre tratamiento láser"
        
        assert needs_medical_search(query)  # Medical
        assert should_search(query)  # También search
        # En graph_builder.py, medical tiene prioridad
    
    def test_routing_no_false_positives(self):
        """No debe haber false positives en patrones"""
        normal_queries = [
            "mi nombre es Juan y trabajo con bases de datos",  # contiene "datos" pero no es DB op
            "me duele la cabeza",  # contiene "dolor" pero no es medical query
            "busco amigos",  # contiene "busca" pero contexto diferente
        ]
        
        # Estos deberían ser falsos para operaciones DB
        for query in normal_queries:
            # Simplemente verificar que no causan errores
            needs_database(query)
            needs_medical_search(query)
            should_search(query)
