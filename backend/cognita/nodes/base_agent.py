"""
Agente Base para todos los agentes especializados de Cognita AI
"""

from abc import ABC, abstractmethod
from typing import Dict, Any, Optional, List
from datetime import datetime


class BaseAgent(ABC):
    """
    Clase base abstracta para todos los agentes especializados

    Cada agente debe implementar:
    - analyze(): Análisis principal
    - get_capabilities(): Capacidades del agente
    """

    def __init__(self, name: str, description: str):
        self.name = name
        self.description = description
        self.created_at = datetime.utcnow()
        self.call_count = 0
        self.success_count = 0
        self.error_count = 0

    @abstractmethod
    async def analyze(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """
        Método principal de análisis (debe ser implementado por cada agente)

        Args:
            query: Consulta o texto a analizar
            context: Contexto adicional (historial, preferencias, etc.)

        Returns:
            Diccionario con resultados del análisis
        """
        pass

    @abstractmethod
    def get_capabilities(self) -> List[str]:
        """
        Retorna lista de capacidades del agente

        Returns:
            Lista de strings describiendo capacidades
        """
        pass

    async def process(
        self, query: str, context: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Procesa una consulta con manejo de errores y métricas

        Args:
            query: Consulta a procesar
            context: Contexto opcional

        Returns:
            Resultado del análisis con metadatos
        """
        self.call_count += 1
        start_time = datetime.utcnow()

        try:
            # Análisis principal
            result = await self.analyze(query, context or {})

            # Calcular tiempo de procesamiento
            processing_time = (datetime.utcnow() - start_time).total_seconds()

            # Incrementar contador de éxitos
            self.success_count += 1

            # Añadir metadatos
            result["_metadata"] = {
                "agent_name": self.name,
                "processing_time_seconds": processing_time,
                "timestamp": datetime.utcnow().isoformat(),
                "success": True,
            }

            return result

        except Exception as e:
            # Incrementar contador de errores
            self.error_count += 1

            processing_time = (datetime.utcnow() - start_time).total_seconds()

            return {
                "error": str(e),
                "agent_name": self.name,
                "_metadata": {
                    "agent_name": self.name,
                    "processing_time_seconds": processing_time,
                    "timestamp": datetime.utcnow().isoformat(),
                    "success": False,
                },
            }

    def get_stats(self) -> Dict[str, Any]:
        """
        Obtiene estadísticas del agente

        Returns:
            Diccionario con métricas del agente
        """
        success_rate = (
            (self.success_count / self.call_count * 100) if self.call_count > 0 else 0
        )

        return {
            "agent_name": self.name,
            "description": self.description,
            "total_calls": self.call_count,
            "successful_calls": self.success_count,
            "failed_calls": self.error_count,
            "success_rate_percent": round(success_rate, 2),
            "created_at": self.created_at.isoformat(),
            "capabilities": self.get_capabilities(),
        }

    def reset_stats(self):
        """Resetea estadísticas del agente"""
        self.call_count = 0
        self.success_count = 0
        self.error_count = 0

    def __str__(self) -> str:
        return f"{self.name}: {self.description}"

    def __repr__(self) -> str:
        return (
            f"<{self.__class__.__name__}(name='{self.name}', calls={self.call_count})>"
        )
