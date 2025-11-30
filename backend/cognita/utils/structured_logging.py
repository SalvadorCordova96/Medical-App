"""
Logging Estructurado - JSON logging sin dependencia de ANSI
Compatible con producción, CloudWatch, y herramientas de análisis
"""

import logging
import json
import sys
from typing import Dict, Any, Optional
from datetime import datetime
from pythonjsonlogger import jsonlogger
import inspect


class StructuredLogger:
    """
    Logger estructurado que emite JSON válido
    Reemplaza el logging con colores ANSI (inapropiado para producción)
    """
    
    def __init__(self, name: str, environment: str = "development"):
        """
        Args:
            name: Nombre del logger
            environment: "development" o "production"
        """
        self.logger = logging.getLogger(name)
        self.environment = environment
        self._setup_handlers()
    
    def _setup_handlers(self):
        """Configura handlers según el environment"""
        self.logger.setLevel(logging.DEBUG)
        
        # Handler para stdout (JSON)
        json_handler = logging.StreamHandler(sys.stdout)
        json_handler.setLevel(logging.DEBUG)
        
        # Formatter JSON
        formatter = jsonlogger.JsonFormatter(
            fmt='%(timestamp)s %(level)s %(name)s %(message)s',
            rename_fields={'asctime': 'timestamp', 'levelname': 'level'}
        )
        json_handler.setFormatter(formatter)
        self.logger.addHandler(json_handler)
    
    def log_event(self, level: str, message: str, **metadata):
        """
        Registra evento con metadata estructurada
        
        Args:
            level: DEBUG, INFO, WARNING, ERROR, CRITICAL
            message: Mensaje principal
            **metadata: Campos adicionales en el JSON
        """
        # Obtener info de stack
        frame = inspect.currentframe().f_back
        
        log_data = {
            'message': message,
            'level': level,
            'timestamp': datetime.utcnow().isoformat(),
            'file': frame.f_code.co_filename,
            'function': frame.f_code.co_name,
            'line': frame.f_lineno,
            **metadata
        }
        
        log_func = getattr(self.logger, level.lower())
        log_func(json.dumps(log_data))
    
    def info(self, message: str, **kwargs):
        """Log INFO"""
        self.log_event('INFO', message, **kwargs)
    
    def warning(self, message: str, **kwargs):
        """Log WARNING"""
        self.log_event('WARNING', message, **kwargs)
    
    def error(self, message: str, **kwargs):
        """Log ERROR"""
        self.log_event('ERROR', message, **kwargs)
    
    def debug(self, message: str, **kwargs):
        """Log DEBUG"""
        self.log_event('DEBUG', message, **kwargs)


# ============================================================================
# HELPERS PARA REEMPLAZAR EN main.py
# ============================================================================

def log_request(method: str, url: str, status: int, duration: float, logger):
    """Log HTTP request en JSON estructurado"""
    logger.info(
        "HTTP request completed",
        method=method,
        url=url,
        status=status,
        duration_ms=round(duration * 1000, 2),
        timestamp=datetime.utcnow().isoformat()
    )


def log_query_start(query_id: str, query: str, user_id: str, logger):
    """Log inicio de consulta"""
    logger.info(
        "Query started",
        query_id=query_id,
        user_id=user_id,
        query_length=len(query),
        query_preview=query[:100]
    )


def log_nodes_execution(nodes: list, duration: float, logger):
    """Log nodos ejecutados"""
    logger.info(
        "Nodes executed",
        node_count=len(nodes),
        nodes=nodes,
        duration_ms=round(duration * 1000, 2)
    )


def log_response(response: str, response_id: str, logger):
    """Log respuesta final"""
    logger.info(
        "Response generated",
        response_id=response_id,
        response_length=len(response),
        response_preview=response[:100]
    )
