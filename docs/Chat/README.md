# Chat Médico

## Descripción General

Sistema de chat conversacional para consultas médicas y generales. Integra historial de conversación y capacidades de RAG (Retrieval-Augmented Generation).

## Componentes Principales

- `ChatContainer.tsx`: Contenedor principal del área de chat.
- `ChatInput.tsx`: Componente de entrada de texto.
- `medicalChatService.ts`: Servicio para la comunicación con el backend de chat.

## Estado Actual (Auditoría)
>
> Última actualización: 2025-11-29

### Funcionalidad Verificada

- [x] Interfaz de chat carga correctamente.
- [x] Envío de mensajes funciona.
- [x] Recepción de respuesta (aunque genérica).

### Errores Identificados

- [x] **UX**: El mensaje de bienvenida "Bienvenido, soy CognitaIA..." persiste a pesar de la configuración para eliminarlo.
- [x] **Global**: Error de `organic-status` en consola.

## Notas Técnicas

- **Rutas API**: `/api/v1/query`, `/api/session/clear`.
