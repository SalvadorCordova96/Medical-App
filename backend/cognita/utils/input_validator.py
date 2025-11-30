"""
Input Validator - Valida y sanitiza entrada en routing
Previene errores por inputs malformados y false positives
"""

import logging
import re
from typing import Optional, Dict, Any
from dataclasses import dataclass

logger = logging.getLogger(__name__)


@dataclass
class ValidationResult:
    """Resultado de validación"""
    is_valid: bool
    cleaned_query: Optional[str]
    error_message: str
    context: Dict[str, Any] = None


class InputValidator:
    """
    Validador centralizado de entrada
    Evita false positives con análisis de contexto
    """
    
    MAX_QUERY_LENGTH = 5000
    MIN_QUERY_LENGTH = 1
    
    # Palabras de contexto que cambian significado de keywords
    CONTEXT_MODIFIERS = {
        "no", "no necesito", "sin", "excepto", "salvo",
        "no quiero", "no me", "no hagas", "no busques"
    }
    
    @staticmethod
    def validate_query(query: Optional[str], context: Optional[Dict[str, Any]] = None) -> ValidationResult:
        """
        Valida query con análisis de contexto para evitar false positives
        
        Args:
            query: Query a validar
            context: Contexto adicional
            
        Returns:
            ValidationResult con validación completa
        """
        # 1. Validación básica
        if query is None:
            return ValidationResult(False, None, "Query no puede ser None")
        
        # 2. Convertir a string
        try:
            query = str(query).strip()
        except Exception as e:
            logger.error(f"Error convirtiendo query: {e}")
            return ValidationResult(False, None, "Query debe ser string")
        
        # 3. Verificar longitud
        if len(query) < InputValidator.MIN_QUERY_LENGTH:
            return ValidationResult(False, None, "Query no puede estar vacía")
        
        if len(query) > InputValidator.MAX_QUERY_LENGTH:
            logger.warning(f"Query excede límite: {len(query)} > {InputValidator.MAX_QUERY_LENGTH}")
            return ValidationResult(
                False, None, 
                f"Query no puede exceder {InputValidator.MAX_QUERY_LENGTH} caracteres"
            )
        
        # 4. Detectar inyecciones o patrones sospechosos
        if InputValidator._contains_injection_patterns(query):
            logger.warning(f"Query potencialmente maliciosa detectada: {query[:50]}...")
            return ValidationResult(
                False, None,
                "Query contiene patrones no permitidos"
            )
        
        # 5. Sanitizar (remover caracteres de control, etc)
        cleaned = InputValidator._sanitize_query(query)
        
        return ValidationResult(
            is_valid=True,
            cleaned_query=cleaned,
            error_message="",
            context={"original_length": len(query), "cleaned_length": len(cleaned)}
        )
    
    @staticmethod
    def _contains_injection_patterns(query: str) -> bool:
        """
        Detecta patrones de inyección SQL, script, etc.
        
        Args:
            query: Query a verificar
            
        Returns:
            True si contiene patrones sospechosos
        """
        injection_patterns = [
            r"(\b(DROP|DELETE|TRUNCATE|UPDATE|INSERT)\b)",  # SQL injection
            r"(;.*\-\-)",  # SQL comment injection
            r"(__proto__|constructor|prototype)",  # Prototype pollution
            r"(eval\s*\(|exec\s*\()",  # Code execution
            r"(<script|javascript:|on\w+\s*=)",  # XSS
        ]
        
        query_lower = query.lower()
        
        for pattern in injection_patterns:
            if re.search(pattern, query_lower, re.IGNORECASE):
                logger.debug(f"Injection pattern detected: {pattern}")
                return True
        
        return False
    
    @staticmethod
    def _sanitize_query(query: str) -> str:
        """
        Sanitiza la query removiendo caracteres problemáticos
        pero preservando el significado
        
        Args:
            query: Query a sanitizar
            
        Returns:
            Query sanitizada
        """
        # Remover caracteres de control
        cleaned = re.sub(r'[\x00-\x1F\x7F]', '', query)
        
        # Normalizar espacios múltiples
        cleaned = re.sub(r'\s+', ' ', cleaned)
        
        # Remover trailing/leading whitespace
        cleaned = cleaned.strip()
        
        return cleaned
    
    @staticmethod
    def should_ignore_false_positive(query: str, keyword: str, context: Optional[Dict] = None) -> bool:
        """
        Determina si un keyword coincide es un false positive
        Usa análisis de contexto para evitar errores
        
        Ejemplos:
        - "mi nombre es Juan y trabajo con bases de datos" → NO es DB operation
        - "me duele la cabeza" → NO es medical query (no es contexto médico)
        - "busco amigos para chatear" → NO es búsqueda web (es conversación)
        
        Args:
            query: Query completa
            keyword: Keyword que se detectó
            context: Contexto adicional
            
        Returns:
            True si es un false positive
        """
        query_lower = query.lower()
        
        # Si hay modificador de contexto ANTES del keyword, probablemente false positive
        for modifier in InputValidator.CONTEXT_MODIFIERS:
            pattern = f"{modifier}.*{keyword}"
            if re.search(pattern, query_lower):
                logger.debug(f"False positive detectado: '{modifier}' modifica '{keyword}'")
                return True
        
        # Heurísticas específicas por keyword
        if keyword == "datos" and ("bases de datos" in query_lower or "base de datos" in query_lower):
            # "trabajo con bases de datos" ≠ operación DB
            return True
        
        if keyword == "dolor" and context and context.get("query_type") == "casual":
            # "me duele" en contexto casual probablemente no es medical
            return True
        
        if keyword == "busca" and ("busco" in query_lower):
            # "busco amigos" ≠ web search
            return True
        
        return False
    
    @staticmethod
    def validate_state(state: Dict[str, Any]) -> ValidationResult:
        """
        Valida estructura completa del state
        
        Args:
            state: State a validar
            
        Returns:
            ValidationResult
        """
        required_fields = ["query", "nodes_executed", "agent_results"]
        
        for field in required_fields:
            if field not in state:
                return ValidationResult(
                    False, None,
                    f"State falta campo requerido: {field}"
                )
        
        # Validar types
        if not isinstance(state.get("query"), str):
            return ValidationResult(False, None, "query debe ser string")
        
        if not isinstance(state.get("nodes_executed"), list):
            return ValidationResult(False, None, "nodes_executed debe ser list")
        
        if not isinstance(state.get("agent_results"), dict):
            return ValidationResult(False, None, "agent_results debe ser dict")
        
        return ValidationResult(True, state.get("query"), "")
    
    @staticmethod
    def sanitize_context(context: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Sanitiza el contexto para evitar inyección o datos corruptos
        
        Args:
            context: Contexto a sanitizar
            
        Returns:
            Contexto limpio
        """
        if not context:
            return {}
            
        cleaned = {}
        for k, v in context.items():
            # Solo permitir claves string
            if not isinstance(k, str):
                continue
                
            # Limpiar valores string
            if isinstance(v, str):
                cleaned[k] = v.strip()
            else:
                cleaned[k] = v
                
        return cleaned
