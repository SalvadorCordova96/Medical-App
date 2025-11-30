"""
Routing Patterns Manager - Centraliza patrones con validación de false positives
"""

import re
import logging
from typing import List, Dict
from functools import lru_cache
from cognita.utils.input_validator import InputValidator

logger = logging.getLogger(__name__)


class PatternManager:
    """Gestor singleton de patrones compilados"""
    
    def __init__(self):
        self._patterns: Dict[str, List[re.Pattern]] = {}
        self._compile_all_patterns()
        logger.info("✓ PatternManager inicializado")

    def _compile_all_patterns(self) -> None:
        self._patterns = {
            "search": self._compile([
                r'\bbusca\b', r'\bencuentra\b', r'\binvestiga\b', r'\bconsulta\b',
                r'\bultimo\b', r'\bultima\b', r'\bactual\b', r'\breciente\b',
                r'\bnoticia\b', r'\bnoticias\b', r'\byoutube\b', r'\bcotorrisa\b',
                r'\belecciones\b', r'\bclima\b', r'\btiempo\b', r'\btemperatura\b',
                r'\bcuál\b', r'\bcuáles\b', r'\bcual\b', r'\bcuales\b'
            ]),
            "database": self._compile([
                r'\bguarda\b', r'\bguardar\b', r'\balmacena\b', r'\balmacenar\b',
                r'\brecupera\b', r'\brecuperar\b', r'\bmis datos\b', r'\bmi informacion\b',
                r'\bactualiza\b', r'\bactualizar\b', r'\bmodifica\b', r'\bmodificar\b',
                r'\belimina\b', r'\beliminar\b', r'\bborra\b', r'\bborrar\b'
            ]),
            "medical": self._compile([
                r'\bpaciente\b', r'\bcita\b', r'\bagenda\b', r'\bpodologo\b',
                r'\bservicio\b', r'\bmonto\b', r'\bpago\b', r'\bcuant',
                r'\bquien vino\b', r'\bhistorial\b', r'\bconsulta\b',
                r'\bdolor\b', r'\buña\b', r'\bhongo\b', r'\blaser\b',
                r'\bmedico\b', r'\bdoctor\b', r'\btratamiento\b', r'\bingreso\b'
            ]),
            "greetings": self._compile([
                r'\bhola\b', r'\bque tal\b', r'\bqué tal\b',
                r'\bcomo estas\b', r'\bcómo estás\b', r'\bcomo estás\b',
                r'\bbuenos dias\b', r'\bbuenos días\b',
                r'\bbuenas tardes\b', r'\bbuenas noches\b',
                r'\bsaludos\b', r'\bhey\b', r'\bholi\b', r'\bque onda\b', r'\bqué onda\b'
            ]),
            "questions": self._compile([
                r'\bcuando\b', r'\bquien\b', r'\bdonde\b', r'\bpor que\b'
            ])
        }

    @staticmethod
    def _compile(patterns: List[str]) -> List[re.Pattern]:
        return [re.compile(pattern, re.IGNORECASE) for pattern in patterns]

    def has_pattern(self, query: str, category: str) -> bool:
        if category not in self._patterns:
            logger.warning(f"Categoría desconocida: {category}")
            return False
        
        return any(pattern.search(query) for pattern in self._patterns[category])

    def get_matching_patterns(self, query: str, category: str) -> List[str]:
        if category not in self._patterns:
            return []
        
        matching = []
        for pattern in self._patterns[category]:
            if pattern.search(query):
                matching.append(pattern.pattern)
        return matching


# Singleton global
_pattern_manager_instance = None

def get_pattern_manager() -> PatternManager:
    global _pattern_manager_instance
    if _pattern_manager_instance is None:
        _pattern_manager_instance = PatternManager()
    return _pattern_manager_instance


# ============================================================================
# FUNCIONES DE ROUTING CON VALIDACIÓN DE FALSE POSITIVES
# ============================================================================

def should_search(query: str, context: Dict = None) -> bool:
    """
    ¿Necesita búsqueda web? (con validación de false positives)
    
    Args:
        query: Consulta del usuario
        context: Contexto adicional (opcional)
        
    Returns:
        True si debe hacer búsqueda web
    """
    manager = get_pattern_manager()
    query_lower = query.lower()
    
    # 1. Excluir saludos cortos
    if manager.has_pattern(query_lower, "greetings") and len(query.split()) <= 5:
        logger.debug(f"🔀 Saludo corto → NO buscar")
        return False
    
    # 2. Verificar si es search
    if manager.has_pattern(query_lower, "search"):
        # Validar si es false positive
        if InputValidator.should_ignore_false_positive(query, "search", context):
            logger.debug(f"🔀 False positive en 'search' → NO buscar")
            return False
        
        logger.info(f"🔀 ROUTING: Búsqueda detectada → query_analyzer")
        return True
    
    # 3. Verificar preguntas complejas
    if manager.has_pattern(query_lower, "questions") and len(query.split()) > 4:
        logger.info(f"🔀 ROUTING: Pregunta compleja → query_analyzer")
        return True
    
    return False


def needs_database(query: str, context: Dict = None) -> bool:
    """
    ¿Necesita operación de base de datos? (con false positive check)
    
    Args:
        query: Consulta del usuario
        context: Contexto adicional
        
    Returns:
        True si debe ejecutar operación DB
    """
    manager = get_pattern_manager()
    query_lower = query.lower()
    
    # Verificar si tiene patrón DB
    if manager.has_pattern(query_lower, "database"):
        # Validar si es false positive
        if InputValidator.should_ignore_false_positive(query, "database", context):
            logger.debug(f"🔀 False positive en 'database' → NO DB")
            return False
        
        logger.info(f"🔀 ROUTING: Operación DB detectada → database")
        return True
    
    return False


def needs_medical_search(query: str, context: Dict = None) -> bool:
    """
    ¿Es una consulta médica? (con false positive check)
    
    Args:
        query: Consulta del usuario
        context: Contexto adicional
        
    Returns:
        True si es consulta médica
    """
    manager = get_pattern_manager()
    query_lower = query.lower()
    
    if manager.has_pattern(query_lower, "medical"):
        # Validar si es false positive
        if InputValidator.should_ignore_false_positive(query, "medical", context):
            logger.debug(f"🔀 False positive en 'medical' → NO medical")
            return False
        
        logger.info(f"🔀 ROUTING: Consulta médica detectada → medical_query")
        return True
    
    return False


__all__ = [
    "PatternManager",
    "get_pattern_manager",
    "should_search",
    "needs_database",
    "needs_medical_search",
]
