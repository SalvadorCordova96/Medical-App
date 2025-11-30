from typing_extensions import TypedDict, Annotated
from typing import Optional, Any
import operator

class DBState(TypedDict):
    """Estado privado para operaciones de base de datos"""
    # Query y parámetros
    query: Optional[str]
    params: Optional[dict]
    
    # Resultados
    results: Annotated[list[dict], operator.add]  # Acumula resultados
    last_result: Optional[dict]  # Último resultado
    
    # Metadatos
    operation_type: Optional[str]  # 'insert', 'update', 'select', 'delete'
    affected_rows: int
    error: Optional[str]
    
    # Contexto de usuario
    user_id: Optional[str]
    category: Optional[str]  # Categoría/carpeta virtual