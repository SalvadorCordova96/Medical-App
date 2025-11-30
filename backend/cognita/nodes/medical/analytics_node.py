"""
Analytics Node - Aplica cálculos sobre los datos
Usa las herramientas analíticas para realizar operaciones matemáticas
"""

from typing import Dict, Any
from cognita.states.medical_analytics_state import MedicalAnalyticsState
from cognita.nodes.medical.analytics_tools import (
    calculate_sum,
    calculate_average,
    calculate_percentage,
    calculate_amount_from_percentage,
    calculate_statistics,
    group_by_field,
    group_and_sum
)


class AnalyticsNode:
    """
    Nodo de Analítica
    
    Analogía: Como una calculadora científica que puede hacer
    operaciones complejas sobre tus datos.
    
    Responsabilidades:
    1. Detectar qué tipo de cálculo se necesita
    2. Aplicar las herramientas analíticas correctas
    3. Guardar resultados en calculations
    """
    
    def __call__(self, state: MedicalAnalyticsState) -> Dict[str, Any]:
        """
        Aplica cálculos sobre current_results
        
        Args:
            state: Estado actual del subgrafo médico
            
        Returns:
            Actualización del estado con calculations
        """
        current_results = state.get("current_results", [])
        query = state.get("query", "").lower()
        
        if not current_results:
            return {
                "calculations": {},
                "error": "No hay datos para calcular"
            }
        
        print(f"🧮 Analytics: Calculando sobre {len(current_results)} registros")
        
        calculations = {}
        
        # Detectar tipo de cálculo basado en la consulta
        # (En producción, esto vendría del QueryAnalyzer)
        
        # Suma
        if any(kw in query for kw in ["suma", "total", "cuanto"]):
            total = calculate_sum(current_results, "monto")
            calculations["sum_monto"] = total
            print(f"   Suma total: ${total}")
        
        # Promedio
        if any(kw in query for kw in ["promedio", "media", "average"]):
            avg = calculate_average(current_results, "monto")
            calculations["avg_monto"] = avg
            print(f"   Promedio: ${avg}")
        
        # Porcentaje
        if "%" in query or "porcentaje" in query:
            # Extraer el porcentaje de la consulta
            import re
            match = re.search(r'(\d+)\s*%', query)
            if match:
                percentage = float(match.group(1))
                total = calculate_sum(current_results, "monto")
                amount = calculate_amount_from_percentage(total, percentage)
                
                calculations["total"] = total
                calculations["percentage"] = percentage
                calculations["amount"] = amount
                print(f"   {percentage}% de ${total} = ${amount}")
        
        # Estadísticas completas
        if "estadistica" in query or "analisis" in query:
            stats = calculate_statistics(current_results, "monto")
            calculations["statistics"] = stats
            print(f"   Estadísticas: {stats}")
        
        # Agrupación por profesional
        if "por profesional" in query or "cada profesional" in query:
            by_prof = group_and_sum(current_results, "profesional", "monto")
            calculations["by_profesional"] = by_prof
            print(f"   Por profesional: {by_prof}")
        
        # Agrupación por estado
        if "por estado" in query or "cada estado" in query:
            by_estado = group_by_field(current_results, "estado")
            calculations["by_estado"] = by_estado
            print(f"   Por estado: {by_estado}")
        
        # Si no se detectó ningún cálculo específico, hacer estadísticas básicas
        if not calculations:
            calculations["count"] = len(current_results)
            calculations["sum_monto"] = calculate_sum(current_results, "monto")
            calculations["avg_monto"] = calculate_average(current_results, "monto")
        
        return {
            "calculations": calculations
        }
