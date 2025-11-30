# Asistente IA (Gemini Live)

## Descripción General

Interfaz de interacción con el asistente médico inteligente impulsado por IA (Gemini). Proporciona capacidades de voz y chat en tiempo real para asistencia médica.

## Componentes Principales

- `MedicalAssistant.tsx`: Componente principal del asistente.
- `MedicalAssistantControls.tsx`: Controles de interfaz (micrófono, estado).
- `useMedicalAssistant.ts`: Hook para la lógica de negocio y estado del asistente.

## Estado Actual (Auditoría)
>
> Última actualización: 2025-11-29

### Funcionalidad Verificada

- [x] Carga de la página de configuración del asistente.
- [x] Campos de API Key visibles.

### Errores Identificados

- [x] **Global**: Error de `organic-status` en consola.
- [x] **Persistente**: Errores heredados de otras pestañas (CORS, BD) siguen visibles en consola.

## Notas Técnicas

- **Tecnología**: Gemini Live / WebSockets.
- **Rutas API**: `/ws/audio/{user_id}`.
