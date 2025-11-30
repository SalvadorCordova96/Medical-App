# 🧠 PLAN INTEGRADO: CHAT MÉDICO INTELIGENTE CON COGNITA

## 📋 **VISIÓN GENERAL**

Aprovechamiento máximo de la infraestructura LangGraph + Chat existente para crear un **Sistema de Notificaciones Médicas Inteligentes** integrado en el chat, eliminando componentes innecesarios y conectando el LLM con la base de datos médica real.

---

## 🧹 **LIMPIEZA COMPLETADA**

### ✅ **Componentes Eliminados:**
- ❌ `whatsapp_subgraph.py` (no se usará)
- ❌ `whatsapp_agent.py` (eliminado del plan)
- ❌ `whatsapp_bridge.py` (no necesario)
- ❌ `whatsapp_config.py` (no se usará)
- ❌ `whatsapp_state.py` (eliminado)
- ❌ `NodeType.WHATSAPP` (eliminado del enum)
- ❌ `whatsapp_*` campos del CognitaState
- ❌ `audio_*` campos del CognitaState

### ✅ **Estado Limpio:**
- CognitaState optimizado para operaciones médicas
- Solo campos relevantes para chat + BD médica
- Reducers LangGraph funcionando correctamente

---

## 🏗️ **ARQUITECTURA PROPUESTA**

### **Infraestructura Existente a Aprovechar:**
```
┌─────────────────────────────────────────────────────────┐
│                INFRAESTRUCTURA ACTUAL                   │
│                 (Ya Implementada)                       │
└─────────────────────────────────────────────────────────┘

Frontend:
├── ✅ ChatContainer (React + TypeScript)
├── ✅ useChat Hook (manejo completo del estado)
├── ✅ MessageBubble, ChatInput, TypingIndicator
├── ✅ MainLayout (multiple vistas: chat, medical, etc.)
└── ✅ Header con botón de notificaciones (a implementar)

Backend:
├── ✅ node_conversacional (chat base con Anthropic)
├── ✅ graph_builder (construye LangGraph)
├── ✅ HybridMemory (memoria persistente)
├── ✅ CognitaState con reducers
├── ✅ medical_subgraph (análisis médico)
├── ✅ Database subgraph (CRUD operations)
└── ✅ ChromaDB (RAG vectorial)
```

### **Nuevos Componentes a Crear:**
```
┌─────────────────────────────────────────────────────────┐
│                NUEVOS COMPONENTES                       │
│                 (A Implementar)                         │
└─────────────────────────────────────────────────────────┘

Nuevos Nodos LangGraph:
├── medical_intelligence_node.py    # Conecta chat ↔ BD médica
├── notification_analyzer_node.py   # Analiza patrones médicos
├── dashboard_intelligence_node.py  # KPIs y métricas inteligentes
└── insight_generator_node.py       # Insights automáticos

Servicios Frontend:
├── medicalChatService.ts           # Conecta chat con endpoints médicos
├── notificationManager.ts          # Gestor de notificaciones inteligentes
└── medicalNotifications.ts         # Componente botón + lógica

Componentes UI:
├── NotificationBell.tsx            # Botón de notificaciones en chat
└── MedicalInsightsPanel.tsx        # Panel de insights médicos
```

---

## 🚀 **PLAN DE IMPLEMENTACIÓN EN 4 FASES**

### **FASE 1: 🤖 CONECTAR CHAT CON BD MÉDICA** (2-3 días)

**Objetivo:** Habilitar al chatbot para consultar la base de datos médica real

**Componentes a crear:**

#### **Backend - Nuevos Nodos:**
1. **`medical_intelligence_node.py`**
```python
class MedicalIntelligenceNode:
    """Nodo que conecta el chat con la BD médica"""
    
    async def __call__(self, state: CognitaState) -> Dict[str, Any]:
        # Detecta si la consulta es médica
        # Ejecuta consultas SQL inteligentes
        # Retorna datos médicos estructurados
        # Mejora la respuesta del LLM con datos reales
```

2. **Extensión del `graph_builder.py`**
```python
# Agregar ruta en el grafo principal:
def route_after_conversational(state):
    if is_medical_query(state["query"]):
        return "medical_intelligence"
    return "end"

# Integrar medical_intelligence_node en el grafo
```

#### **Frontend - Servicio de Chat Médico:**
3. **`medicalChatService.ts`**
```typescript
export const medicalChatService = {
  async sendMedicalQuery(query: string): Promise<ChatResponse> {
    // Envía consulta del chat al backend
    // Recibe datos médicos en tiempo real
    // Mejora respuesta del LLM con datos específicos
  },
  
  async getTodaysNotifications(): Promise<MedicalNotification[]> {
    // Cita: "Notificaciones para hoy"
    // Retorna: "Tienes 3 pacientes por ver, 2 seguimientos pendientes..."
  },
  
  async getWeeklyInsights(): Promise<string> {
    // Consulta: "Dame un resumen de la semana"
    // IA analiza datos y genera insights automáticos
  }
}
```

**Resultado de Fase 1:**
- ✅ Chat puede preguntar: "¿Qué pacientes tengo hoy?"
- ✅ Chat puede consultar: "¿Cuántas citas tengo esta semana?"
- ✅ Chat puede analizar: "¿Cuáles son mis mejores especialidades?"

---

### **FASE 2: 🔔 BOTÓN DE NOTIFICACIONES INTELIGENTE** (1-2 días)

**Objetivo:** Integrar botón de notificaciones en el área del chat que active el chatbot inteligente

#### **Backend - Notificaciones:**
4. **`notification_analyzer_node.py`**
```python
class NotificationAnalyzerNode:
    """Analiza patrones y genera notificaciones inteligentes"""
    
    async def analyze_todays_schedule(self):
        # "Pacientes sin historial que necesitan seguimiento"
        # "Horarios con alta ocupación"
        # "Profesionales con agenda libre"
        # "Citas que requieren confirmación"
    
    async def predict_insights(self):
        # "Esta semana: +15% pacientes vs semana anterior"
        # "Riesgo: Paciente no viene hace 3 meses"
        # "Oportunidad: Horario libre mañana 2-4pm"
```

#### **Frontend - Componente de Notificaciones:**
5. **`NotificationBell.tsx`**
```tsx
const NotificationBell: React.FC = () => {
  // Botón de campana con badge de contador
  // Al hacer clic → activa chat con mensaje predefinido:
  // "Dame un resumen de las notificaciones de hoy"
  // Chat responde con insights médicos inteligentes
};
```

6. **Integración en ChatContainer:**
```tsx
// Agregar botón de notificaciones en el header del chat
<div className="chat-header">
  <NotificationBell />
  <h2>Chat CognitaIA</h2>
</div>

// Al hacer clic, automáticamente envía al chat:
const handleNotificationClick = () => {
  sendMessage("¿Qué notificaciones tengo para hoy? ¿Qué insights me recomiendas?");
};
```

**Resultado de Fase 2:**
- ✅ Botón 🔔 en la esquina superior del chat
- ✅ Badge muestra cantidad de notificaciones pendientes
- ✅ Al hacer clic → Chat automático: "¿Qué notificaciones tengo hoy?"
- ✅ Chat responde con análisis inteligente personalizado

---

### **FASE 3: 📊 INSIGHTS MÉDICOS AUTOMÁTICOS** (2-3 días)

**Objetivo:** El chat genera insights médicos automáticamente basándose en datos históricos y patrones

#### **Backend - Dashboard Intelligence:**
7. **`dashboard_intelligence_node.py`**
```python
class DashboardIntelligenceNode:
    """Genera KPIs y métricas médicas inteligentes"""
    
    async def generate_medical_insights(self):
        return {
            "kpis": {
                "ocupacion_hoy": "87% (↑12% vs ayer)",
                "especialidad_top": "Cardiología (15 pacientes)",
                "tiempo_espera_promedio": "8 minutos (↓2 min)",
                "ingresos_semanales": "$12,450 (↑18%)"
            },
            "patrones": {
                "dias_mas_ocupados": ["Martes", "Jueves"],
                "horarios_pico": "14:00-16:00",
                "especialidades_demanda": ["Cardiología", "Dermatología"]
            },
            "alertas": [
                "Paciente Juan Pérez: 3 meses sin cita",
                "Horario libre mañana 2-4pm disponible",
                "Revisión semanal cardiología pendiente"
            ]
        }
```

8. **`insight_generator_node.py`**
```python
class InsightGeneratorNode:
    """Genera insights automáticos usando RAG + LLM"""
    
    async def generate_personalized_insights(self, user_context):
        # "Basado en tus datos de 6 meses:
        #  - Tus mejores días: Martes y Jueves
        #  - Especialidad en crecimiento: Dermatología
        #  - Recomendación: Considera más citas vespertinas"
```

#### **Frontend - Panel de Insights:**
9. **`MedicalInsightsPanel.tsx`**
```tsx
const MedicalInsightsPanel: React.FC = () => {
  // Panel lateral que muestra insights automáticos
  // Se actualiza cada 30 segundos
  // Gráficos simples con datos en tiempo real
  // Al hacer clic en un insight → Chat muestra detalles
};
```

**Resultado de Fase 3:**
- ✅ Chat responde: "¿Cómo va mi consultorio esta semana?"
- ✅ Insights automáticos: "Martes es tu mejor día (95% ocupación)"
- ✅ Alertas inteligentes: "Paciente en riesgo: no viene hace 3 meses"
- ✅ Recomendaciones IA: "Considera más horarios vespertinos"

---

### **FASE 4: 🧠 CONSULTAS MÉDICAS AVANZADAS CON RAG** (2-3 días)

**Objetivo:** Habilitar consultas semánticas complejas usando ChromaDB + datos médicos

#### **Backend - RAG Médico:**
10. **`medical_knowledge_node.py`**
```python
class MedicalKnowledgeNode:
    """Conocimiento médico especializado con RAG"""
    
    async def semantic_medical_query(self, query: str):
        # "Pacientes con síntomas similares a Juan"
        # Consulta ChromaDB con embeddings médicos
        # Combina datos estructurados + conocimiento vectorial
        
    async def pattern_recognition(self):
        # "15 pacientes con síntomas X en últimos 3 meses"
        # "Posible brote estacional detectado"
        # "Tratamiento Y tuvo 85% éxito en casos similares"
```

#### **Extensión de ChromaDB:**
11. **Poblar ChromaDB con datos médicos:**
```python
# Agregar al init_db.py
medical_data = [
    {
        "id": "patient_001",
        "text": "Juan Pérez: Diabetes tipo 2, hipertensión, última cita hace 3 meses",
        "metadata": {"paciente": "Juan Pérez", "historico": True}
    },
    # ... más datos médicos
]

# Indexar para búsqueda semántica
chromadb.add(documents=medical_data)
```

#### **Frontend - Consultas Avanzadas:**
12. **Comandos de Chat Avanzados:**
```typescript
// El chat ahora puede responder a:
const advancedCommands = [
  "¿Qué pacientes tienen síntomas similares a [paciente]?",
  "¿Hay algún brote o patrón en las últimas citas?",
  "¿Qué tratamientos tuvieron mejor éxito?",
  "¿Recomiendame cambios para optimizar mi agenda?"
];
```

**Resultado de Fase 4:**
- ✅ Chat médico completo con IA
- ✅ Consultas semánticas: "Pacientes como Juan"
- ✅ Detección de patrones: "Brote estacional detectado"
- ✅ Recomendaciones inteligentes: "Cambios para optimizar"

---

## 🎯 **EJEMPLO DE FLUJO COMPLETO**

### **Usuario → Notificaciones Inteligentes:**

```
1. [USUARIO] Abre aplicación → Vista CHAT por defecto
   ↓
2. [CHAT] Muestra: "Hola, ¿en qué puedo ayudarte?"
   ↓
3. [BOTÓN NOTIFICACIONES] 🔔 Campana en esquina superior derecha
   Badge: "3" (3 notificaciones)
   ↓
4. [USUARIO] Hace clic en 🔔
   ↓
5. [AUTO-CHAT] Automáticamente envía:
   "¿Qué notificaciones tengo para hoy? ¿Qué insights me recomiendas?"
   ↓
6. [LANGGRAPH] Procesa:
   - medical_intelligence_node consulta BD
   - notification_analyzer_node analiza patrones
   - insight_generator_node genera recomendaciones
   ↓
7. [CHAT] Responde inteligente:
   "📊 HOY (28 Nov):
   • 3 pacientes programados: Juan (9:00), María (10:30), Carlos (14:00)
   • 2 seguimientos pendientes: Ana Díaz, Pedro Ruiz
   • ⚠️ RIESGO: Juan no viene hace 3 meses
   • 💡 INSIGHT: Tu martes tuvo 95% ocupación esta semana
   • 🎯 RECOMENDACIÓN: Considera más citas vespertinas
   
   ¿Quieres que analice algún paciente específico?"
   ↓
8. [USUARIO] "Sí, habla de Juan"
   ↓
9. [CHAT] "Juan Pérez:
   • Última cita: 15 Jul (3+ meses)
   • Historial: Diabetes + Hipertensión
   • Patrón: Llega tarde 60% de veces
   • 💡 SUGERENCIA: Enviar recordatorio + confirmar nuevo horario"
```

---

## 🔧 **IMPLEMENTACIÓN TÉCNICA**

### **Flujo LangGraph Actualizado:**
```python
def build_main_graph():
    # Grafo principal actualizado
    graph = StateGraph(CognitaState)
    
    # Nodos existentes
    graph.add_node("conversational", node_conversacional)
    graph.add_node("medical_intelligence", MedicalIntelligenceNode())
    graph.add_node("notification_analyzer", NotificationAnalyzerNode())
    graph.add_node("insight_generator", InsightGeneratorNode())
    
    # Rutas inteligentes
    def route_after_conversational(state):
        query = state["query"].lower()
        
        if any(word in query for word in ["notificacion", "hoy", "agenda", "paciente"]):
            return "medical_intelligence"
        elif "notificaciones" in query or "insights" in query:
            return "notification_analyzer"
        elif "recomienda" in query or "mejor" in query:
            return "insight_generator"
        else:
            return "end"
    
    graph.add_conditional_edges("conversational", route_after_conversational)
    
    return graph
```

### **Base de Datos - Nuevas Consultas:**
```sql
-- Consultas optimizadas para el chatbot
CREATE OR REPLACE FUNCTION get_todays_notifications()
RETURNS JSON AS $$
BEGIN
    RETURN json_build_object(
        'pacientes_hoy', (
            SELECT COUNT(*) FROM appointments 
            WHERE DATE(fecha_hora) = CURRENT_DATE AND activo = true
        ),
        'seguimientos_pendientes', (
            SELECT COUNT(DISTINCT paciente) FROM appointments a
            JOIN medical_history mh ON mh.id = a.historial_id
            WHERE a.fecha_hora < CURRENT_DATE - INTERVAL '30 days'
        ),
        'alertas_riesgo', (
            SELECT json_agg(paciente) FROM (
                SELECT DISTINCT paciente FROM appointments
                WHERE fecha_hora < CURRENT_DATE - INTERVAL '90 days'
            ) AS risk_patients
        )
    );
END;
$$ LANGUAGE plpgsql;
```

---

## 📈 **BENEFICIOS DEL PLAN**

### **1. Aprovecha Infraestructura Existente:**
- ✅ **No reescribir nada**: Usa ChatContainer, useChat, MainLayout
- ✅ **LangGraph completo**: Nodos, estados, subgrafos funcionando
- ✅ **UI existente**: Solo agregar botón + lógica
- ✅ **Backend robusto**: PostgreSQL, ChromaDB, Anthropic LLM

### **2. IA Médica Avanzada:**
- ✅ **Chat inteligente conectado a BD real**
- ✅ **Notificaciones automáticas basadas en datos**
- ✅ **Insights predictivos con RAG**
- ✅ **Consultas semánticas complejas**

### **3. Experiencia de Usuario Superior:**
- ✅ **Flujo natural**: Chat por defecto, notificaciones integradas
- ✅ **Respuestas inteligentes**: IA + datos médicos reales
- ✅ **Acceso rápido**: Un clic para análisis completo
- ✅ **Información accionable**: No solo datos, sino recomendaciones

### **4. Escalabilidad:**
- ✅ **Modular**: Cada fase es independiente
- ✅ **Extensible**: Fácil agregar nuevas consultas médicas
- ✅ **Futuro-proof**: Base sólida para más funcionalidades

---

## 🚀 **SIGUIENTES PASOS**

### **¿Empezamos con la Fase 1?**
La **Fase 1** es la más fundamental - conectar el chat con la BD médica. Una vez completada, tendrás:

- Chat que puede responder preguntas reales sobre pacientes
- Base para todas las funcionalidades avanzadas
- Sistema funcionando en producción

**¿Quieres que implemente la Fase 1 ahora o prefieres ajustar algo del plan?**

