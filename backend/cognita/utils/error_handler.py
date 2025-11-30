"""
Error Handler - Manejo centralizado de errores con recovery strategies
Diferencia errores transitorios vs. errores de usuario vs. errores del sistema
"""

import logging
import asyncio
from typing import Callable, Optional, Any, Dict
from enum import Enum
from dataclasses import dataclass
from functools import wraps
import time

logger = logging.getLogger(__name__)


class ErrorType(Enum):
    """Clasificación de errores"""
    TRANSIENT = "transient"           # Network, timeout, rate limit → Retry
    LLM_RECOVERABLE = "llm_recoverable"  # Tool error, parsing → Loop back to LLM
    USER_ERROR = "user_error"         # Invalid input → Interrupt/ask
    SYSTEM_ERROR = "system_error"     # Bug, config error → Bubble up
    UNKNOWN = "unknown"               # No clasificado


@dataclass
class ErrorContext:
    """Contexto del error para logging y debugging"""
    error_type: ErrorType
    original_error: Exception
    message: str
    context: Dict[str, Any]
    attempt: int = 1
    max_attempts: int = 3


class ErrorHandler:
    """
    Manejador centralizado de errores
    Implementa estrategias de recovery según tipo de error
    """
    
    # Excepciones transitorias que SIEMPRE reintentar
    TRANSIENT_ERRORS = (
        ConnectionError,
        TimeoutError,
        asyncio.TimeoutError,
        BrokenPipeError,
    )
    
    # Excepciones que indican rate limiting
    RATE_LIMIT_ERRORS = ("rate_limit", "429", "too_many_requests")
    
    @staticmethod
    def classify_error(error: Exception) -> ErrorType:
        """
        Clasifica un error según su tipo
        
        Args:
            error: Exception a clasificar
            
        Returns:
            ErrorType clasificado
        """
        error_str = str(error).lower()
        
        # 1. Errores transitorios
        if isinstance(error, ErrorHandler.TRANSIENT_ERRORS):
            return ErrorType.TRANSIENT
        
        # 2. Rate limiting
        if any(pattern in error_str for pattern in ErrorHandler.RATE_LIMIT_ERRORS):
            return ErrorType.TRANSIENT
        
        # 3. Errores de input del usuario
        user_error_keywords = [
            "validation error", "invalid input", "required field",
            "must be", "expected", "invalid value"
        ]
        if any(keyword in error_str for keyword in user_error_keywords):
            return ErrorType.USER_ERROR
        
        # 4. Errores recuperables por LLM
        llm_keywords = [
            "tool error", "failed to call", "parsing error",
            "json decode", "invalid response format"
        ]
        if any(keyword in error_str for keyword in llm_keywords):
            return ErrorType.LLM_RECOVERABLE
        
        # 5. Por defecto: system error (bug)
        return ErrorType.SYSTEM_ERROR
    
    @staticmethod
    async def handle_with_retry(
        error: Exception,
        operation_name: str,
        context: Dict[str, Any] = None,
        max_attempts: int = 3,
        initial_delay: float = 1.0,
        backoff_multiplier: float = 2.0
    ) -> Optional[Any]:
        """
        Maneja error con reintentos exponenciales para errores transitorios
        
        Args:
            error: Error a manejar
            operation_name: Nombre de la operación que falló
            context: Contexto adicional
            max_attempts: Número máximo de intentos
            initial_delay: Delay inicial en segundos
            backoff_multiplier: Multiplicador para backoff exponencial
            
        Returns:
            None (caller debe decidir qué hacer)
        """
        error_type = ErrorHandler.classify_error(error)
        
        logger.error(
            f"Error en {operation_name}",
            extra={
                "error_type": error_type.value,
                "error": str(error),
                "context": context,
                "max_attempts": max_attempts
            }
        )
        
        # Si NO es transient, no reintentar
        if error_type != ErrorType.TRANSIENT:
            logger.debug(f"Error {error_type.value} → No reintentar")
            return None
        
        # Es transient → calcular próximo delay
        delay = initial_delay * (backoff_multiplier ** 0)  # Primer intento
        
        logger.info(
            f"Error transitorios en {operation_name}, "
            f"reintentando en {delay:.1f}s "
            f"(intento 1/{max_attempts})"
        )
        
        await asyncio.sleep(delay)
        return error_type
    
    @staticmethod
    def get_user_friendly_message(error: Exception, error_type: ErrorType) -> str:
        """
        Convierte error técnico a mensaje amigable para el usuario
        
        Args:
            error: Exception original
            error_type: Tipo de error clasificado
            
        Returns:
            Mensaje amigable para mostrar al usuario
        """
        messages = {
            ErrorType.TRANSIENT: 
                "Tuve un problema temporal. Por favor, intenta de nuevo en unos momentos.",
            ErrorType.LLM_RECOVERABLE:
                "Tuve dificultad procesando eso. ¿Podrías formular tu pregunta de otra manera?",
            ErrorType.USER_ERROR:
                f"No entendí bien. {str(error)}",
            ErrorType.SYSTEM_ERROR:
                "Disculpa, ocurrió un error interno. Por favor, reporta esto al equipo de soporte.",
            ErrorType.UNKNOWN:
                "Algo salió mal. Por favor, intenta de nuevo."
        }
        
        return messages.get(error_type, messages[ErrorType.UNKNOWN])


def retry_on_transient(max_attempts: int = 3, initial_delay: float = 1.0):
    """
    Decorator para reintentar función en caso de errores transitorios
    
    Args:
        max_attempts: Número máximo de intentos
        initial_delay: Delay inicial en segundos
        
    Uso:
        @retry_on_transient(max_attempts=3)
        async def my_function():
            ...
    """
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            delay = initial_delay
            last_error = None
            
            for attempt in range(1, max_attempts + 1):
                try:
                    return await func(*args, **kwargs)
                except Exception as e:
                    last_error = e
                    error_type = ErrorHandler.classify_error(e)
                    
                    # Si NO es transient, falla inmediatamente
                    if error_type != ErrorType.TRANSIENT:
                        raise
                    
                    # Si es el último intento, falla
                    if attempt == max_attempts:
                        logger.error(f"Falló después de {max_attempts} intentos")
                        raise
                    
                    # Reintentar con backoff
                    logger.warning(
                        f"Intento {attempt}/{max_attempts} falló, "
                        f"reintentando en {delay:.1f}s"
                    )
                    await asyncio.sleep(delay)
                    delay *= 2  # Backoff exponencial
            
            raise last_error
        
        return wrapper
    return decorator
