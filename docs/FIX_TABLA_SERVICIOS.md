# Fix: Error "relation servicios does not exist"

## Problema Identificado

El backend mostraba este error en los logs:

```
ERROR - Error en MedicalIntelligence: relation "servicios" does not exist
```

### Causa Raíz

Había **inconsistencia en los nombres de tabla**:

- **Código antiguo:** Buscaba tabla `servicios` (NO EXISTE)
- **Tabla real:** Se llama `servicios_tratamientos` (SÍ EXISTE)

---

## Solución Implementada

### 1. **Corregido `MedicalIntelligenceNode.py`**

Cambiadas todas las referencias de `servicios` a `servicios_tratamientos`:

**Antes:**

```python
LEFT JOIN servicios s ON s.id = a.servicio_id
```

**Después:**

```python
LEFT JOIN servicios_tratamientos s ON s.id = a.servicio_id
```

**Archivos modificados:**

- `backend/cognita/nodes/medical_intelligence_node.py` (3 ocurrencias corregidas)

### 2. **Creada Migración 007**

Archivo: `007_add_servicios_tipo_sesiones.sql`

**Columnas agregadas:**

- `tipo VARCHAR(20)`: Distingue entre 'servicio' y 'tratamiento'
- `numero_sesiones INT`: Número de sesiones del tratamiento (1 para servicios simples)
- `updated_at TIMESTAMP`: Fecha de última actualización

**Índices creados:**

- `idx_servicios_tipo`: Para búsquedas rápidas por tipo

---

## Estructura Final de `servicios_tratamientos`

```sql
CREATE TABLE servicios_tratamientos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(200) NOT NULL,
    descripcion TEXT,
    precio_base DECIMAL(10, 2) NOT NULL,
    duracion_minutos INT,
    tipo VARCHAR(20) DEFAULT 'servicio',  -- NUEVO
    numero_sesiones INT DEFAULT 1,        -- NUEVO
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP  -- NUEVO
);
```

---

## Cómo Ejecutar la Migración

```bash
# Activar entorno virtual
.venv\Scripts\activate

# Ejecutar migración
python run_migration_servicios.py
```

---

## Resultado Esperado

**Antes:**

```
ERROR - Error en MedicalIntelligence: relation "servicios" does not exist
```

**Después:**

```
✅ MedicalIntelligence: Procesando consulta correctamente
✅ Datos de servicios/tratamientos obtenidos exitosamente
```

---

## Uso en la Aplicación

### Desde Configuraciones

- Agregar/editar servicios o tratamientos
- Especificar tipo (servicio vs tratamiento)
- Definir número de sesiones para tratamientos
- Activar/desactivar servicios

### Desde Agenda Médica

- Al crear cita, seleccionar servicio/tratamiento
- Los servicios desactivados NO aparecen en el selector
- Cambios en Configuraciones se reflejan inmediatamente

---

## Tabla de la Verdad

Como solicitaste, **hay una sola tabla** (`servicios_tratamientos`) que:

- Se gestiona desde **Configuraciones**
- Se consulta desde **Agenda Médica**
- Se usa en **Reportes/Dashboard**
- Se consulta desde **Chat (MedicalIntelligence)**

**Cualquier cambio en Configuraciones se refleja en TODAS las áreas.**
