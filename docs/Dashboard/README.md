# Dashboard Revolucionario

## Descripción General

Panel de control principal que muestra métricas vitales del sistema y del paciente de manera "orgánica". Visualiza el estado de salud del sistema como un organismo vivo.

## Componentes Principales

- `MedicalDashboard.tsx`: Componente raíz del dashboard.
- `DashboardRevolutionary.tsx`: Implementación visual del dashboard orgánico.
- `OrganicDashboardEngine.tsx`: Motor lógico de las métricas orgánicas.
- `DashboardIntegration.tsx`: Integración de datos.
- `OrganicHeader.tsx`: Header con signos vitales (Heartbeat, Brain, Lungs).

## Estado Actual (Auditoría)
>
> Última actualización: 2025-11-29

### Funcionalidad Verificada

- [x] Carga de estructura base del dashboard.
- [x] Header orgánico visible (pero con errores de datos).
- [ ] Carga de métricas (Falla: se queda en "Cargando estadísticas...").

### Errores Identificados

- [x] **Crítico**: `SyntaxError: Unexpected token '<'` en `organic-status`. Indica que el endpoint devuelve HTML (posible 404/500).
- [x] **Técnico**: Error CORS al intentar acceder a `/api/v1/medical/stats`.
- [x] **Visual**: Atributo SVG inválido `ry` en componente de gráfica.

## Notas Técnicas

- **Servicio**: `dashboardService.ts`.
- **Rutas API**: `/api/v1/dashboard/*` (`organic-metrics`, `all`, etc.).
