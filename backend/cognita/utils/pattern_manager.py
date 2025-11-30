"""
Routing Module - Lógica de routing centralizada y reutilizable
"""

import re
from typing import Dict, List, Callable

# ============================================================================
# CLASE: Pattern Manager (singleton)
# ============================================================================
class PatternManager:
    """
    Gestor centralizado de patrones de routing
    Compila regex una sola vez para mejor rendimiento
    """
    
    def __init__(self):
        # Compilar patrones una sola vez (más eficiente)
        self._patterns = {
            "search": self._compile_patterns([
                r'\bbusca\b', r'\bencuentra\b', r'\binvestiga\b', r'\bconsulta\b',
                r'\bultimo\b', r'\bultima\b', r'\bactual\b', r'\breciente\b',
                r'\bnoticia\b', r'\bnoticias\b', r'\byoutube\b', r'\bcotorrisa\b',
                r'\belecciones\b', r'\bclima\b', r'\btiempo\b', r'\btemperatura\b',
                r'\bcuál\b', r'\bcuáles\b', r'\bcual\b', r'\bcuales\b'
            ]),
            "database": self._compile_patterns([
                r'\bguarda\b', r'\bguardar\b', r'\balmacena\b', r'\balmacenar\b',
                r'\brecupera\b', r'\brecuperar\b', r'\bmis datos\b', r'\bmi informacion\b',
                r'\bactualiza\b', r'\bactualizar\b', r'\bmodifica\b', r'\bmodificar\b',
                r'\belimina\b', r'\beliminar\b', r'\bborra\b', r'\bborrar\b'
            ]),
            "medical": self._compile_patterns([
                r'\bpaciente\b', r'\bcita\b', r'\bagenda\b', r'\bpodologo\b',
                r'\bservicio\b', r'\bmonto\b', r'\bpago\b', r'\bcuant',
                r'\bquien vino\b', r'\bhistorial\b', r'\bconsulta\b',
                r'\bdolor\b', r'\buña\b', r'\bhongo\b', r'\blaser\b',
                r'\bmedico\b', r'\bdoctor\b', r'\btratamiento\b', r'\bingreso\b'
            ]),
            "greetings": self._compile_patterns([
                r'\bhola\b', r'\bque tal\b', r'\bcomo estas\b', r'\bcómo estás\b',
                r'\bbuenos dias\b', r'\bbuenas tardes\b', r'\bbuenas noches\b',
                r'\bsaludos\b', r'\bhey\b', r'\bholi\b', r'\bque onda\b'
            ]),
            "questions": self._compile_patterns([
                r'\bcuando\b', r'\bquien\b', r'\bdonde\b', r'\bpor que\b'
            ])
        }

    @staticmethod
    def _compile_patterns(patterns: List[str]) -> List[re.Pattern]:
        """Compila lista de strings regex a Pattern objects (una sola vez)"""
        return [re.compile(pattern, re.IGNORECASE) for pattern in patterns]

    def has_pattern(self, query: str, category: str) -> bool:
        """
        Verifica si query coincide con algún patrón de la categoría
        
        Args:
            query: Texto a verificar
            category: Categoría de patrones ('search', 'database', 'medical', etc)
            
        Returns:
            True si hay coincidencia, False en otro caso
        """
        if category not in self._patterns:
            return False
        
        return any(pattern.search(query) for pattern in self._patterns[category])

    def get_matching_patterns(self, query: str, category: str) -> List[str]:
        """Retorna los patrones que coinciden (útil para debugging)"""
        if category not in self._patterns:
            return []
        
        # Para debugging, reconstruir strings de patrones que coinciden
        matching = []
        for pattern in self._patterns[category]:
            if pattern.search(query):
                matching.append(pattern.pattern)
        return matching


# Singleton global
_pattern_manager = PatternManager()

def get_pattern_manager() -> PatternManager:
    """Obtiene la instancia singleton del PatternManager"""
    return _pattern_manager
