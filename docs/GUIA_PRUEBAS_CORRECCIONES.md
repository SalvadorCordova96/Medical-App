# Guía de Pruebas - Correcciones Implementadas

## 🎯 Correcciones Completadas

1. ✅ Auto-ejecución de notificaciones eliminada
2. ✅ Endpoint ligero de conteo registrado
3. ✅ Pool de conexiones PostgreSQL corregido
4. ✅ Error de columna `fecha_hora` resuelto
5. ✅ Sistema de detección de sesión implementado

---

## 🧪 Cómo Probar las Correcciones

### **Preparación**

1. **Ejecutar migración de servicios:**

```bash
# Activar entorno virtual
.venv\Scripts\activate

# Ejecutar migración
python run_migration_servicios.py
```

2. **Reiniciar backend:**

```bash
# Detener backend (Ctrl+C)
# Volver a iniciar
cd backend
uvicorn cognita.api.main:app --reload --port 8000
```

3. **Reiniciar frontend:**

```bash
# Detener frontend (Ctrl+C)
# Volver a iniciar
cd frontend
npm run dev
```

---

### **Prueba 1: Auto-Ejecución Eliminada** ✅

**Objetivo:** Verificar que ya no se ejecuta el LLM al cargar la página.

**Pasos:**

1. Abrir navegador en modo incógnito
2. Ir a `http://localhost:5173`
3. Observar logs del backend

**Resultado Esperado:**

```
✅ CORRECTO:
- Solo aparecen health checks
- NO aparecen "NUEVA CONSULTA" automáticas
- NO hay llamadas a Anthropic API

❌ INCORRECTO (antes del fix):
- Aparecían 2 "NUEVA CONSULTA" automáticas
- 2 llamadas a Anthropic API
```

**Verificación en Logs:**

```
INFO:     127.0.0.1:xxxxx - "GET /health HTTP/1.1" 200 OK
✅ HEALTH CHECK OK

# NO debe aparecer:
# 🚀 NUEVA CONSULTA
# HTTP Request: POST https://api.anthropic.com/v1/messages
```

---

### **Prueba 2: Conteo de Notificaciones Funciona** ✅

**Objetivo:** Verificar que el botón de notificaciones muestra conteo correcto.

**Pasos:**

1. Cargar la aplicación
2. Observar el botón de campana 🔔
3. Ver el badge numérico

**Resultado Esperado:**

```
✅ Badge muestra número correcto de alertas
✅ Colores: Verde (0), Azul (1-5), Rojo (>5)
✅ Tooltip muestra resumen rápido
```

**Verificación en Logs:**

```
GET /api/v1/medical/notifications/count HTTP/1.1" 200 OK
# Respuesta JSON:
{
  "total_alerts": 3,
  "patients_today": 5,
  "pending_followups": 2,
  "risk_patients": 1
}
```

---

### **Prueba 3: Click en Notificaciones Ejecuta LLM** ✅

**Objetivo:** Verificar que al hacer clic SÍ se ejecuta el LLM.

**Pasos:**

1. Hacer clic en el botón de campana 🔔
2. Observar logs del backend
3. Verificar respuesta en el chat

**Resultado Esperado:**

```
✅ Aparece "NUEVA CONSULTA" en logs
✅ Se ejecuta el LLM (llamada a Anthropic)
✅ El chat muestra resumen de notificaciones
```

**Verificación en Logs:**

```
🚀 NUEVA CONSULTA
💬 Query: Dame las notificaciones de hoy...
HTTP Request: POST https://api.anthropic.com/v1/messages "HTTP/1.1 200 OK"
✅ RESPUESTA FINAL
```

---

### **Prueba 4: Sin Errores de Base de Datos** ✅

**Objetivo:** Verificar que no aparecen errores de PostgreSQL.

**Pasos:**

1. Hacer clic en notificaciones
2. Revisar logs del backend

**Resultado Esperado:**

```
✅ NO debe aparecer:
- "Pool.release() received invalid connection"
- "column a.fecha_hora does not exist"
- "relation servicios does not exist"

✅ Debe aparecer:
- "✓ Grafo ejecutado en X.XXs"
- "✨ PROCESO COMPLETADO"
```

---

### **Prueba 5: Detección de Sesión (Inactividad)** ✅

**Objetivo:** Verificar que el sistema detecta sesiones antiguas.

**Pasos:**

1. Abrir la app y enviar un mensaje
2. Cerrar el navegador
3. **Esperar 5 minutos** (para simular, cambiar el código a 5 minutos en lugar de 24h)
4. Volver a abrir la app

**Resultado Esperado:**

```
✅ Si pasaron < 24h:
- Recupera conversación anterior
- Console log: "✅ Recuperando sesión anterior"

✅ Si pasaron > 24h:
- Crea nueva conversación
- Console log: "🔄 Detectada inactividad prolongada"
```

**Para Probar Rápido (Modificación Temporal):**
En `useChat.ts` línea ~35, cambiar:

```typescript
// Temporal para pruebas
const hoursSinceLastActivity = (now - lastActivityTime) / (1000 * 60); // Minutos en lugar de horas
if (hoursSinceLastActivity > 5) { // 5 minutos en lugar de 24 horas
```

---

### **Prueba 6: Cierre Accidental (< 24h)** ✅

**Objetivo:** Verificar que recupera la sesión si cierras por accidente.

**Pasos:**

1. Enviar mensaje en el chat
2. Cerrar navegador (Ctrl+W)
3. Volver a abrir inmediatamente

**Resultado Esperado:**

```
✅ La conversación anterior aparece intacta
✅ Puedes continuar donde lo dejaste
```

---

## 📊 Resumen de Resultados Esperados

| Prueba | Antes | Después |
|--------|-------|---------|
| Cargar página | 2 llamadas LLM ($0.02) | 0 llamadas ($0.00) |
| Tiempo de carga | ~9 segundos | ~500ms |
| Errores en logs | 3 errores | 0 errores |
| Sesión accidental | Siempre recupera | Recupera si < 24h |
| Sesión intencional | No detecta | Detecta si > 24h |

---

## 🐛 Solución de Problemas

### Si el endpoint no se registra

```bash
# Verificar que el archivo existe
ls backend/cognita/api/notification_count_endpoint.py

# Reiniciar backend completamente
# Ctrl+C y volver a ejecutar uvicorn
```

### Si sigue apareciendo error de `fecha_hora`

```bash
# Verificar estructura de tabla
# Conectar a PostgreSQL y ejecutar:
\d appointments

# Debe mostrar columnas: fecha (DATE), hora (TIME)
```

### Si el conteo no funciona

```bash
# Verificar endpoint manualmente
curl http://localhost:8000/api/v1/medical/notifications/count

# Debe retornar JSON con conteos
```

---

## ✅ Checklist Final

- [ ] Migración ejecutada sin errores
- [ ] Backend reiniciado
- [ ] Frontend reiniciado
- [ ] No hay auto-ejecución al cargar
- [ ] Badge de notificaciones muestra número
- [ ] Click en campana ejecuta LLM
- [ ] No hay errores en logs
- [ ] Sesión se recupera correctamente
- [ ] Inactividad >24h crea nueva sesión

**Si todos los checks están ✅, las correcciones están funcionando correctamente.**
