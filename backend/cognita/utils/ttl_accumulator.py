"""
TTL Accumulator - Campos acumuladores con Time-To-Live
Evita memory leaks en listas infinitas (historial, logs)
"""

import time
from typing import List, Any, Dict, Optional
import logging

logger = logging.getLogger(__name__)


class TTLAccumulator:
    """
    Gestor de listas con expiración automática (TTL)
    Útil para conversation_history, logs, metrics
    """
    
    def __init__(self, max_items: int = 100, ttl_seconds: int = 3600):
        """
        Args:
            max_items: Máximo número de items a mantener
            ttl_seconds: Tiempo de vida en segundos (default 1 hora)
        """
        self.max_items = max_items
        self.ttl_seconds = ttl_seconds
    
    def add(self, current_list: List[Dict[str, Any]], new_items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Agrega items y limpia antiguos/expirados
        
        Args:
            current_list: Lista actual
            new_items: Nuevos items a agregar
            
        Returns:
            Lista actualizada y limpia
        """
        now = time.time()
        
        # 1. Agregar timestamp si no existe
        for item in new_items:
            if "_timestamp" not in item:
                item["_timestamp"] = now
        
        # 2. Combinar listas
        combined = current_list + new_items
        
        # 3. Filtrar por TTL
        valid_items = [
            item for item in combined
            if now - item.get("_timestamp", 0) < self.ttl_seconds
        ]
        
        # 4. Recortar por tamaño máximo (mantener los más recientes)
        if len(valid_items) > self.max_items:
            valid_items = valid_items[-self.max_items:]
            
        logger.debug(f"TTL Accumulator: {len(current_list)} -> {len(valid_items)} items (TTL={self.ttl_seconds}s)")
        
        return valid_items

    @staticmethod
    def clean_history(history: List[Dict[str, Any]], ttl_hours: int = 24) -> List[Dict[str, Any]]:
        """Helper estático para limpiar historial de conversación"""
        accumulator = TTLAccumulator(max_items=50, ttl_seconds=ttl_hours * 3600)
        return accumulator.add(history, [])
