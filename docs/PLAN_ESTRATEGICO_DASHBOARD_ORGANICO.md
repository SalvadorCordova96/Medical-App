# Plan Estratégico: Implementación del Header Orgánico "Cognita Vivo"

## 1. Visión General

Transformar la interfaz de usuario para incluir indicadores "biológicos" persistentes en el encabezado (Header) de la aplicación. Estos indicadores reaccionarán en tiempo real a los datos operativos de la clínica, otorgando una sensación de "vida" al sistema sin saturar el Dashboard principal, que mantendrá su enfoque numérico/analítico.

## 2. Mapeo de Datos (La Fisiología del Sistema)

### ❤️ Corazón (Ritmo Operativo)

- **Dato Fuente:** Frecuencia de citas por hora (Citas programadas para la hora actual).
- **Lógica:**
  - **Taquicardia (> 4 citas/hora):** Animación de latido rápido. Color: Rojo/Naranja intenso.
  - **Ritmo Normal (1-3 citas/hora):** Latido constante. Color: Verde/Azul.
  - **Bradicardia (0 citas/hora):** Latido lento y suave. Color: Azul pálido/Gris.
- **Implementación Backend:** Consulta SQL contando `appointments` donde `fecha = HOY` y `hora` está en el rango actual.

### 🫁 Pulmones (Capacidad y Flujo)

- **Dato Fuente:** Porcentaje de ocupación de la agenda del día.
- **Lógica:**
  - **Agitada (> 80% ocupación):** Animación de expansión/contracción rápida.
  - **Normal (40-79% ocupación):** Respiración rítmica.
  - **Profunda (< 40% ocupación):** Ciclos de respiración lentos y amplios.
- **Implementación Backend:** `(Citas Totales / Capacidad Máxima Diaria)` * 100.

### 🧠 Cerebro (Actividad Cognitiva)

- **Dato Fuente:** Uso de tokens/consultas al LLM en los últimos 5 minutos.
- **Lógica:**
  - **Pensando (Alta actividad):** Efecto luminoso/brillante ("Glow") intenso y pulsante.
  - **Reposo (Baja actividad):** Brillo tenue o apagado.
- **Implementación Backend:** Contador en memoria o caché de Redis de peticiones a `/api/v1/query`.

### ⚡ Sistema Nervioso (Tensión Histórica)

- **Dato Fuente:** Tendencia de citas comparada con el promedio histórico (últimos 30 días).
- **Lógica:**
  - **Tensión Alta (Caída significativa):** Si las citas de hoy son < 50% del promedio. Visualización: Líneas "nerviosas" o estática.
  - **Homeostasis (Estable):** Si las citas están en el promedio. Visualización: Flujo suave.
  - **Euforia (Crecimiento):** Si las citas superan el promedio. Visualización: Flujo brillante y rápido.
- **Implementación Backend:** Comparativa SQL entre `COUNT(hoy)` y `AVG(COUNT(diario))` del último mes.

## 3. Arquitectura Técnica

### Backend (Python/FastAPI)

- **Seguridad:** Uso estricto de consultas parametrizadas en `psycopg2` para prevenir SQL Injection.
- **Eficiencia:** Implementación de caché (Redis o memoria simple con TTL) para estos indicadores. No consultaremos la BD en cada renderizado (ej. actualizar cada 5-10 minutos).
- **Endpoint:** `GET /api/dashboard/organic-status` (Ligero y rápido).

### Frontend (React/TypeScript)

- **Componentes:**
  - `OrganicHeader.tsx`: Contenedor principal en la barra superior.
  - `BioHeart.tsx`, `BioLungs.tsx`, `BioBrain.tsx`, `BioNervous.tsx`: Componentes SVG/Canvas con animaciones CSS/Framer Motion.
- **Ubicación:** Junto al logo de CognitaIA en el `MainLayout`.

## 4. Plan de Ejecución

1. **Fase 1: Backend "Vitals" Engine**
    - Modificar `DashboardIntelligenceNode` para calcular métricas reales.
    - Crear consultas SQL seguras.
    - Exponer endpoint optimizado.

2. **Fase 2: Componentes Visuales (Frontend)**
    - Diseñar los micro-componentes animados.
    - Integrarlos en el Header.

3. **Fase 3: Pruebas y Ajuste**
    - Verificar que no impacte el rendimiento (FPS).
    - Validar precisión de los datos.

## 5. Estándares de Calidad

- **Código Limpio:** Principio de Responsabilidad Única (SRP) para cada "órgano".
- **Documentación:** Docstrings en todas las funciones de cálculo.
- **Testing:** Tests unitarios para las fórmulas de cálculo de salud.
