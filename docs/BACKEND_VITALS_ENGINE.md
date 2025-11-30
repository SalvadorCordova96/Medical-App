# Backend Vitals Engine - Documentación Técnica

## Resumen

El **Backend Vitals Engine** es el motor que convierte datos médicos estáticos (citas, ocupación, historial) en métricas "orgánicas" que alimentan la visualización del Header Orgánico en el frontend.

## Componentes Implementados

### 1. DashboardIntelligenceNode (`dashboard_intelligence_node.py`)

#### Métodos Principales

##### `_get_heart_metrics(conn)`

**Propósito:** Calcula el "ritmo cardíaco" del sistema basado en citas por hora.

**Lógica:**

- Consulta SQL: `SELECT COUNT(*) FROM appointments WHERE fecha = CURRENT_DATE AND EXTRACT(HOUR FROM hora) = EXTRACT(HOUR FROM CURRENT_TIME)`
- **Taquicardia (≥4 citas/hora):** BPM = 110 + (citas × 5)
- **Normal (1-3 citas/hora):** BPM = 70 + (citas × 10)
- **Bradicardia (0 citas/hora):** BPM = 55

**Retorna:**

```python
{
    "bpm": int,        # Latidos por minuto (cap 180)
    "status": str,     # "tachycardia" | "normal" | "bradycardia"
    "citas_hora": int  # Número de citas en la hora actual
}
```

##### `_get_lung_metrics(conn)`

**Propósito:** Calcula la "respiración" del sistema basada en ocupación diaria.

**Lógica:**

- Capacidad teórica: 16 citas/día (configurable)
- Ocupación = (Citas Hoy / 16) × 100
- **Agitada (>80%):** 25 respiraciones/min
- **Normal (40-79%):** 16 respiraciones/min
- **Profunda (<40%):** 12 respiraciones/min

**Retorna:**

```python
{
    "rate": int,              # Respiraciones por minuto
    "status": str,            # "agitated" | "normal" | "deep"
    "ocupacion_percent": float # % de ocupación (cap 100)
}
```

##### `_get_nervous_metrics(conn)`

**Propósito:** Calcula la "tensión" del sistema nervioso comparando hoy vs promedio histórico (30 días).

**Lógica:**

- Promedio = COUNT(últimos 30 días) / 30
- Ratio = Citas Hoy / Promedio
- **Tensión Baja (<0.5):** Caída significativa
- **Homeostasis (0.5-1.5):** Estable
- **Euforia (>1.5):** Crecimiento explosivo

**Retorna:**

```python
{
    "status": str,  # "tension_low" | "homeostasis" | "euphoria"
    "ratio": float, # Ratio hoy/promedio
    "trend": str    # "up" | "down"
}
```

##### `record_brain_activity()`

**Propósito:** Registra un "pensamiento" (query al LLM) para calcular actividad cerebral.

**Lógica:**

- Mantiene un log de timestamps de queries en memoria.
- Limpia automáticamente timestamps >5 minutos.

##### `get_analytical_brain()`

**Propósito:** Calcula el estado del "cerebro" basado en queries recientes.

**Lógica:**

- Cuenta queries en los últimos 5 minutos.
- **Pensando Intenso (>10 queries):** Brillo 1.0
- **Pensando Leve (1-10 queries):** Brillo 0.6
- **Reposo (0 queries):** Brillo 0.2

**Retorna:**

```python
{
    "activeProcesses": int,    # Queries en últimos 5 min
    "thinkingState": str,      # "thinking_intense" | "thinking_mild" | "idle"
    "brightness": float        # 0.0 - 1.0
}
```

### 2. Dashboard Endpoints (`dashboard_endpoints.py`)

#### `GET /api/dashboard/organic-status`

**Propósito:** Endpoint ligero optimizado para el Header Orgánico.

**Caché:** 5 segundos (configurable en `DashboardCache`).

**Respuesta:**

```json
{
  "heart": {
    "bpm": 85,
    "status": "normal"
  },
  "lungs": {
    "rate": 16,
    "status": "normal"
  },
  "brain": {
    "state": "thinking_mild",
    "brightness": 0.6
  },
  "nervous": {
    "status": "homeostasis",
    "trend": "stable"
  }
}
```

## Seguridad

### Prevención de SQL Injection

- **Todas** las consultas usan parámetros de `asyncpg` (no interpolación de strings).
- Ejemplo: `await conn.fetchrow(query)` (sin variables en el string SQL).

### Gestión de Errores

- Cada función tiene `try/except` con fallback a valores seguros.
- Logs detallados con `logger.error()` para debugging.

## Próximos Pasos

1. **Frontend:** Crear componentes visuales (`BioHeart.tsx`, `BioBrain.tsx`, etc.).
2. **Integración:** Llamar a `/api/dashboard/organic-status` cada 5-10 segundos.
3. **Testing:** Verificar que las animaciones respondan correctamente a cambios en la BD.
