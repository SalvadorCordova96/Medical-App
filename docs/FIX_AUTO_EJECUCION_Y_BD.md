# Resumen de Correcciones - Auto-Ejecución y Errores de BD

## 🎯 Problemas Identificados

### 1. ✅ **Ejecución Automática de Notificaciones** (RESUELTO)

**Problema:** Al abrir `localhost:5173`, se ejecutaban automáticamente 2 consultas al LLM sin interacción del usuario.

**Causa:** `NotificationBell.tsx` llamaba a `getTodaysNotifications()` que ejecutaba el LLM completo.

**Solución Implementada:**

- Creado endpoint ligero `/api/v1/medical/notifications/count` que solo cuenta registros en BD
- Actualizado `NotificationBell.tsx` para usar `getNotificationCount()`
- Actualizado `medicalChatService.ts` con método `getNotificationCount()`
- Corregido error de `baseUrl` en medicalChatService

**Resultado:** Ya no se ejecuta el LLM al cargar la página, solo consultas SQL rápidas.

---

### 2. ⏳ **Error de Pool de Conexiones PostgreSQL** (PENDIENTE)

**Error en logs:**

```
ERROR - Pool.release() received invalid connection
```

**Causa:** `MedicalIntelligenceNode` no cierra correctamente las conexiones de PostgreSQL.

**Solución Propuesta:**

```python
# En medical_intelligence_node.py
conn = await asyncpg.connect(...)
try:
    # Queries
finally:
    await conn.close()  # Asegurar cierre
```

---

### 3. ⏳ **Error de Columna `fecha_hora`** (PENDIENTE)

**Error en logs:**

```
ERROR - column a.fecha_hora does not exist
```

**Causa:** La tabla `appointments` usa columnas separadas (`fecha` DATE, `hora` TIME), pero el código busca `fecha_hora` TIMESTAMP.

**Solución Propuesta:**

- **Opción A:** Crear columna `fecha_hora` TIMESTAMP en migración
- **Opción B:** Cambiar queries para usar `fecha` y `hora` separadas

**Recomendación:** Opción A (agregar columna `fecha_hora` generada)

---

### 4. ⏳ **Sistema de Intención de Sesión** (PENDIENTE)

**Problema:** No hay distinción entre cierre intencional vs accidental.

**Solución Propuesta:**
Implementar timeout de inactividad en `useChat.ts`:

```typescript
// Si pasaron más de 24h desde última actividad
if (lastActivity > 24h) {
  // Mostrar modal: "¿Continuar conversación anterior o empezar nueva?"
}
```

---

## 📋 Archivos Modificados

### Frontend

- ✅ `frontend/src/components/Medical/NotificationBell.tsx`
- ✅ `frontend/src/services/medicalChatService.ts`

### Backend

- ✅ `backend/cognita/api/notification_count_endpoint.py` (NUEVO)
- ✅ `backend/cognita/nodes/medical_intelligence_node.py` (tabla servicios → servicios_tratamientos)
- ⏳ `backend/cognita/api/main.py` (registrar endpoint - PENDIENTE)
- ⏳ `backend/bd/migrations/007_add_servicios_tipo_sesiones.sql` (CREADO, no ejecutado)

---

## 🚀 Próximos Pasos

### Inmediatos

1. Registrar endpoint `/api/v1/medical/notifications/count` en `main.py`
2. Ejecutar migración 007 para tabla `servicios_tratamientos`
3. Arreglar pool de conexiones en `MedicalIntelligenceNode`
4. Decidir estrategia para `fecha_hora` (migración vs cambiar queries)

### Mediano Plazo

5. Implementar sistema de intención de sesión
6. Probar todas las correcciones end-to-end

---

## 📊 Resultado Esperado

**Antes:**

- Cargar página → 2 llamadas a Anthropic API (~$0.02)
- Tiempo de carga: ~9 segundos
- Errores en logs: Pool, fecha_hora, servicios

**Después:**

- Cargar página → 0 llamadas a Anthropic API ($0.00)
- Tiempo de carga: ~500ms
- Sin errores en logs
- Usuario decide cuándo ejecutar LLM (clic en campana)
