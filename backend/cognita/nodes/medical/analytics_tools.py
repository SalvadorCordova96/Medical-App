"""
Herramientas Analíticas para Consultas Médicas
Funciones para realizar cálculos sobre datos de citas médicas
"""

from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime, timedelta
import statistics


# ==================== CÁLCULOS BÁSICOS ====================

def calculate_sum(data: List[Dict[str, Any]], field: str) -> float:
    """
    Calcula la suma total de un campo numérico
    
    Analogía: Como sumar todos los recibos de una caja registradora
    
    Args:
        data: Lista de registros (citas médicas)
        field: Campo a sumar (ej: 'monto')
        
    Returns:
        Suma total
        
    Ejemplo:
        >>> citas = [{"monto": 500}, {"monto": 300}, {"monto": 700}]
        >>> calculate_sum(citas, "monto")
        1500.0
    """
    try:
        total = sum(float(record.get(field, 0)) for record in data)
        return round(total, 2)
    except (ValueError, TypeError):
        return 0.0


def calculate_average(data: List[Dict[str, Any]], field: str) -> float:
    """
    Calcula el promedio de un campo numérico
    
    Analogía: Como sacar el promedio de calificaciones
    
    Args:
        data: Lista de registros
        field: Campo a promediar
        
    Returns:
        Promedio
        
    Ejemplo:
        >>> citas = [{"monto": 500}, {"monto": 300}, {"monto": 700}]
        >>> calculate_average(citas, "monto")
        500.0
    """
    if not data:
        return 0.0
    
    try:
        values = [float(record.get(field, 0)) for record in data]
        avg = statistics.mean(values)
        return round(avg, 2)
    except (ValueError, TypeError, statistics.StatisticsError):
        return 0.0


def calculate_percentage(value: float, total: float) -> float:
    """
    Calcula qué porcentaje representa un valor del total
    
    Analogía: Si tienes 100 pesos y gastas 20, gastaste el 20%
    
    Args:
        value: Valor parcial
        total: Valor total
        
    Returns:
        Porcentaje (0-100)
        
    Ejemplo:
        >>> calculate_percentage(20, 100)
        20.0
        >>> calculate_percentage(500, 2000)
        25.0
    """
    if total == 0:
        return 0.0
    
    percentage = (value / total) * 100
    return round(percentage, 2)


def calculate_amount_from_percentage(total: float, percentage: float) -> float:
    """
    Calcula el monto que representa un porcentaje del total
    
    Analogía: Si tienes $1000 y quieres el 20%, son $200
    
    Args:
        total: Valor total
        percentage: Porcentaje deseado (0-100)
        
    Returns:
        Monto correspondiente
        
    Ejemplo:
        >>> calculate_amount_from_percentage(1000, 20)
        200.0
    """
    amount = (total * percentage) / 100
    return round(amount, 2)


def calculate_growth(old_value: float, new_value: float) -> Dict[str, float]:
    """
    Calcula el crecimiento entre dos valores
    
    Analogía: Si antes ganabas $1000 y ahora $1200, creciste 20%
    
    Args:
        old_value: Valor anterior
        new_value: Valor nuevo
        
    Returns:
        Dict con crecimiento absoluto y porcentual
        
    Ejemplo:
        >>> calculate_growth(1000, 1200)
        {'absolute': 200.0, 'percentage': 20.0}
    """
    if old_value == 0:
        return {"absolute": new_value, "percentage": 100.0 if new_value > 0 else 0.0}
    
    absolute_growth = new_value - old_value
    percentage_growth = (absolute_growth / old_value) * 100
    
    return {
        "absolute": round(absolute_growth, 2),
        "percentage": round(percentage_growth, 2)
    }


# ==================== ESTADÍSTICAS AVANZADAS ====================

def calculate_statistics(data: List[Dict[str, Any]], field: str) -> Dict[str, float]:
    """
    Calcula estadísticas completas de un campo
    
    Args:
        data: Lista de registros
        field: Campo a analizar
        
    Returns:
        Dict con min, max, avg, median, sum, count
        
    Ejemplo:
        >>> citas = [{"monto": 500}, {"monto": 300}, {"monto": 700}]
        >>> calculate_statistics(citas, "monto")
        {'min': 300.0, 'max': 700.0, 'avg': 500.0, 'median': 500.0, 'sum': 1500.0, 'count': 3}
    """
    if not data:
        return {
            "min": 0.0,
            "max": 0.0,
            "avg": 0.0,
            "median": 0.0,
            "sum": 0.0,
            "count": 0
        }
    
    try:
        values = [float(record.get(field, 0)) for record in data]
        
        return {
            "min": round(min(values), 2),
            "max": round(max(values), 2),
            "avg": round(statistics.mean(values), 2),
            "median": round(statistics.median(values), 2),
            "sum": round(sum(values), 2),
            "count": len(values)
        }
    except (ValueError, TypeError, statistics.StatisticsError):
        return {
            "min": 0.0,
            "max": 0.0,
            "avg": 0.0,
            "median": 0.0,
            "sum": 0.0,
            "count": len(data)
        }


# ==================== AGRUPACIÓN Y CONTEO ====================

def group_by_field(data: List[Dict[str, Any]], field: str) -> Dict[str, int]:
    """
    Agrupa registros por un campo y cuenta cuántos hay de cada tipo
    
    Analogía: Como contar cuántas manzanas, naranjas y plátanos tienes
    
    Args:
        data: Lista de registros
        field: Campo por el cual agrupar
        
    Returns:
        Dict con conteo por cada valor único
        
    Ejemplo:
        >>> citas = [
        ...     {"profesional": "Dr. Juan"},
        ...     {"profesional": "Dr. Juan"},
        ...     {"profesional": "Dra. María"}
        ... ]
        >>> group_by_field(citas, "profesional")
        {'Dr. Juan': 2, 'Dra. María': 1}
    """
    groups: Dict[str, int] = {}
    
    for record in data:
        value = str(record.get(field, "Sin especificar"))
        groups[value] = groups.get(value, 0) + 1
    
    return groups


def group_and_sum(
    data: List[Dict[str, Any]],
    group_field: str,
    sum_field: str
) -> Dict[str, float]:
    """
    Agrupa por un campo y suma otro campo para cada grupo
    
    Analogía: Sumar cuánto vendió cada vendedor
    
    Args:
        data: Lista de registros
        group_field: Campo para agrupar (ej: "profesional")
        sum_field: Campo a sumar (ej: "monto")
        
    Returns:
        Dict con suma por cada grupo
        
    Ejemplo:
        >>> citas = [
        ...     {"profesional": "Dr. Juan", "monto": 500},
        ...     {"profesional": "Dr. Juan", "monto": 300},
        ...     {"profesional": "Dra. María", "monto": 700}
        ... ]
        >>> group_and_sum(citas, "profesional", "monto")
        {'Dr. Juan': 800.0, 'Dra. María': 700.0}
    """
    groups: Dict[str, float] = {}
    
    for record in data:
        group_value = str(record.get(group_field, "Sin especificar"))
        amount = float(record.get(sum_field, 0))
        groups[group_value] = groups.get(group_value, 0.0) + amount
    
    # Redondear valores
    return {k: round(v, 2) for k, v in groups.items()}


# ==================== FILTROS NUMÉRICOS ====================

def filter_by_range(
    data: List[Dict[str, Any]],
    field: str,
    min_value: Optional[float] = None,
    max_value: Optional[float] = None
) -> List[Dict[str, Any]]:
    """
    Filtra registros por un rango numérico
    
    Analogía: Como seleccionar solo las camisas entre $200 y $500
    
    Args:
        data: Lista de registros
        field: Campo a filtrar
        min_value: Valor mínimo (inclusive)
        max_value: Valor máximo (inclusive)
        
    Returns:
        Lista filtrada
        
    Ejemplo:
        >>> citas = [
        ...     {"monto": 300},
        ...     {"monto": 500},
        ...     {"monto": 700}
        ... ]
        >>> filter_by_range(citas, "monto", min_value=400)
        [{'monto': 500}, {'monto': 700}]
    """
    filtered = []
    
    for record in data:
        try:
            value = float(record.get(field, 0))
            
            if min_value is not None and value < min_value:
                continue
            if max_value is not None and value > max_value:
                continue
                
            filtered.append(record)
        except (ValueError, TypeError):
            continue
    
    return filtered


def filter_top_n(
    data: List[Dict[str, Any]],
    field: str,
    n: int,
    ascending: bool = False
) -> List[Dict[str, Any]]:
    """
    Obtiene los N registros con valores más altos (o más bajos) de un campo
    
    Analogía: Como obtener los 5 estudiantes con mejores calificaciones
    
    Args:
        data: Lista de registros
        field: Campo para ordenar
        n: Número de registros a retornar
        ascending: Si True, retorna los más bajos; si False, los más altos
        
    Returns:
        Lista con los top N registros
        
    Ejemplo:
        >>> citas = [
        ...     {"paciente": "Juan", "monto": 300},
        ...     {"paciente": "María", "monto": 700},
        ...     {"paciente": "Pedro", "monto": 500}
        ... ]
        >>> filter_top_n(citas, "monto", 2)
        [{'paciente': 'María', 'monto': 700}, {'paciente': 'Pedro', 'monto': 500}]
    """
    try:
        sorted_data = sorted(
            data,
            key=lambda x: float(x.get(field, 0)),
            reverse=not ascending
        )
        return sorted_data[:n]
    except (ValueError, TypeError):
        return data[:n]


# ==================== ANÁLISIS TEMPORAL ====================

def filter_by_date_range(
    data: List[Dict[str, Any]],
    field: str = "fecha",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
) -> List[Dict[str, Any]]:
    """
    Filtra registros por rango de fechas
    
    Args:
        data: Lista de registros
        field: Campo de fecha
        start_date: Fecha inicio (formato: YYYY-MM-DD)
        end_date: Fecha fin (formato: YYYY-MM-DD)
        
    Returns:
        Lista filtrada
    """
    filtered = []
    
    for record in data:
        try:
            date_str = record.get(field)
            if not date_str:
                continue
                
            # Convertir a datetime para comparar
            record_date = datetime.strptime(str(date_str), "%Y-%m-%d")
            
            if start_date:
                start = datetime.strptime(start_date, "%Y-%m-%d")
                if record_date < start:
                    continue
                    
            if end_date:
                end = datetime.strptime(end_date, "%Y-%m-%d")
                if record_date > end:
                    continue
                    
            filtered.append(record)
        except (ValueError, TypeError):
            continue
    
    return filtered


# ==================== EXPORTACIONES ====================

__all__ = [
    # Cálculos básicos
    "calculate_sum",
    "calculate_average",
    "calculate_percentage",
    "calculate_amount_from_percentage",
    "calculate_growth",
    # Estadísticas
    "calculate_statistics",
    # Agrupación
    "group_by_field",
    "group_and_sum",
    # Filtros
    "filter_by_range",
    "filter_top_n",
    "filter_by_date_range",
]
