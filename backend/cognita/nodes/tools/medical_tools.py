from langchain.tools import tool
from typing import List, Dict, Any, Optional
import logging
from datetime import datetime, timedelta

# Asumimos que SQLAlchemy y la configuración de DB están disponibles.
# Si no, esto requerirá ser ajustado cuando se implemente la capa de conexión real.
# Por ahora, simularemos la conexión o usaremos un placeholder si falta la config.
try:
    from sqlalchemy import create_engine, text, inspect
    from cognita.config.settings import DATABASE_URL
except ImportError:
    # Fallback para evitar errores si no están instalados aún
    create_engine = None
    DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/cognita_medical"

logger = logging.getLogger(__name__)

# ==================== HERRAMIENTA 1: TRAER DATOS ====================
@tool
def fetch_medical_data(
    filters: Dict[str, Any],
    table: str = "pacientes",
    date_range: Optional[str] = None
) -> Dict[str, Any]:
    """
    HERRAMIENTA 1: Trae datos crudos de la BD Médica (PostgreSQL).

    Args:
        filters: Diccionario con filtros (ej: {"edad": {">": 50}, "peso": {">": 50}})
        table: Tabla a consultar (pacientes, appointments, medical_histories)
        date_range: Rango de fechas opcional (last_week, last_month, etc.)

    Retorna:
        Dict con 'total_registros' y lista de 'registros'.
    """
    logger.info(f"🔍 Fetching medical data from {table} with filters: {filters}")

    if not create_engine:
        return {"error": "SQLAlchemy not installed or configured."}

    try:
        engine = create_engine(DATABASE_URL)

        # Validación básica de tabla para evitar inyección directa (aunque sea interna)
        valid_tables = ["pacientes", "appointments", "medical_histories", "profesionales", "servicios", "pagos"]
        if table not in valid_tables:
            return {"error": f"Invalid table '{table}'. Valid tables: {valid_tables}"}

        # Construcción de query básica
        query_str = f"SELECT * FROM {table}"
        params = {}
        where_clauses = []

        # Procesar filtros (Simplificado para el ejemplo)
        # En una implementación real, esto debería ser más robusto
        idx = 0
        for field, condition in filters.items():
            for op, val in condition.items():
                param_name = f"p{idx}"
                if op == ">":
                    where_clauses.append(f"{field} > :{param_name}")
                elif op == "<":
                    where_clauses.append(f"{field} < :{param_name}")
                elif op == "=" or op == "eq":
                    where_clauses.append(f"{field} = :{param_name}")
                elif op == "contains":
                    where_clauses.append(f"{field} ILIKE :{param_name}")
                    val = f"%{val}%"

                params[param_name] = val
                idx += 1

        # Procesar date_range
        if date_range:
            date_field = "created_at" # Default
            if table == "appointments": date_field = "fecha"
            elif table == "medical_histories": date_field = "fecha_elaboracion"

            if date_range == "last_week":
                where_clauses.append(f"{date_field} >= CURRENT_DATE - INTERVAL '7 days'")
            elif date_range == "last_month":
                where_clauses.append(f"{date_field} >= CURRENT_DATE - INTERVAL '1 month'")

        if where_clauses:
            query_str += " WHERE " + " AND ".join(where_clauses)

        query_str += " LIMIT 100" # Safety limit

        with engine.connect() as conn:
            result = conn.execute(text(query_str), params)
            rows = [dict(row._mapping) for row in result]

        return {
            "total_registros": len(rows),
            "registros": rows,
            "source": "postgresql"
        }

    except Exception as e:
        logger.error(f"❌ Error fetching data: {e}")
        return {"error": str(e)}


# ==================== HERRAMIENTA 2: CALCULAR ====================
@tool
def calculate_medical_analytics(
    raw_data: Dict[str, Any],
    calculations: List[str]
) -> Dict[str, Any]:
    """
    HERRAMIENTA 2: Hace cálculos matemáticos con los datos crudos.

    Args:
        raw_data: Salida de fetch_medical_data
        calculations: Lista de cálculos ["percentage_by_field", "average", "sum", "distribution"]
    """
    registros = raw_data.get("registros", [])
    if not registros and "data" in raw_data: # Fallback si viene en otro formato
         registros = raw_data["data"]

    total = len(registros)

    results = {
        "total_registros": total,
        "analisis": {}
    }

    logger.info(f"🧮 Calculating analytics: {calculations} on {total} records")

    try:
        # Cálculo 1: Porcentaje (Requiere contexto específico, aquí lo hacemos genérico sobre campos numéricos > 0)
        # Para ser útil de verdad, el agente debería pasar parámetros de SOBRE QUÉ calcular.
        # Por simplicidad del ejemplo del usuario, asumimos inferencia o casos comunes.

        if "percentage_by_field" in calculations:
             # Ejemplo: Porcentaje de citas confirmadas si hay campo estado
             if total > 0 and "estado" in registros[0]:
                 confirmadas = sum(1 for r in registros if r.get("estado") == "confirmada")
                 results["analisis"]["porcentaje_confirmadas"] = (confirmadas / total) * 100

        # Cálculo 2: Promedio (sobre campos numéricos)
        if "average" in calculations:
            if total > 0:
                # Detectar campos numéricos
                keys = registros[0].keys()
                numeric_keys = [k for k in keys if isinstance(registros[0][k], (int, float)) and k != "id"]

                for key in numeric_keys:
                    avg = sum(r[key] for r in registros if r[key] is not None) / total
                    results["analisis"][f"promedio_{key}"] = avg

        # Cálculo 3: Distribución (para campos categóricos como sexo, estado_civil)
        if "distribution" in calculations:
            if total > 0:
                 # Ejemplo distribución sexo
                 if "sexo" in registros[0]:
                     dist = {}
                     for r in registros:
                         val = r.get("sexo", "Unknown")
                         dist[val] = dist.get(val, 0) + 1
                     results["analisis"]["distribucion_sexo"] = dist

        # Cálculo 4: Suma (ej: ingresos)
        if "sum" in calculations:
             if total > 0:
                 if "monto" in registros[0]:
                     total_monto = sum(float(r.get("monto", 0)) for r in registros)
                     results["analisis"]["suma_monto"] = total_monto

        return results

    except Exception as e:
        logger.error(f"❌ Error calculating: {e}")
        return {"error": str(e)}
