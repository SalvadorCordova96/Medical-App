# Frontend Organic Header - Documentación

## Componentes Creados

### 1. BioHeart (`BioHeart.tsx`)

**Propósito:** Visualizar el ritmo operativo de la clínica.

**Props:**

- `bpm: number` - Latidos por minuto (del backend)
- `status: 'tachycardia' | 'normal' | 'bradycardia'`

**Animación:**

- Escala del SVG basada en BPM (60 BPM = 1 segundo/latido)
- Colores dinámicos según estado
- Efecto de glow con filtro SVG

### 2. BioLungs (`BioLungs.tsx`)

**Propósito:** Visualizar la capacidad y flujo del sistema.

**Props:**

- `rate: number` - Respiraciones por minuto
- `status: 'agitated' | 'normal' | 'deep'`

**Animación:**

- Expansión/contracción de elipses (pulmones)
- Amplitud variable según estado

### 3. BioBrain (`BioBrain.tsx`)

**Propósito:** Visualizar la actividad cognitiva (uso de IA).

**Props:**

- `state: 'thinking_intense' | 'thinking_mild' | 'idle'`
- `brightness: number` (0.0 - 1.0)

**Animación:**

- Efecto de glow dinámico con `feGaussianBlur`
- Líneas neuronales animadas cuando está activo
- Pulsación en modo "thinking_intense"

### 4. BioNervous (`BioNervous.tsx`)

**Propósito:** Visualizar la tensión histórica del sistema.

**Props:**

- `status: 'tension_low' | 'homeostasis' | 'euphoria'`
- `trend: 'up' | 'down' | 'stable'`

**Animación:**

- Onda con `strokeDashoffset` animado
- Puntos pulsantes que siguen la tendencia

### 5. OrganicHeader (`OrganicHeader.tsx`)

**Propósito:** Contenedor que orquesta todos los bio-componentes.

**Funcionalidad:**

- Fetch a `/api/dashboard/organic-status` cada 10 segundos
- Manejo de errores con fallback a valores seguros
- Loading state inicial

## Integración

El `OrganicHeader` se integró en `Header.tsx` junto al logo de CognitaIA, visible en todas las vistas de la aplicación.

## Dependencias

- `framer-motion`: Para animaciones fluidas y declarativas
- React hooks: `useState`, `useEffect`

## Próximos Pasos

- Verificar rendimiento (FPS) con las animaciones
- Ajustar colores para modo oscuro si es necesario
- Probar con datos reales del backend
