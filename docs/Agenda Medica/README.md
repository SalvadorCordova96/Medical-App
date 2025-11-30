# Agenda Médica

## Descripción General

Módulo encargado de la gestión de citas médicas, visualización de calendario y programación de eventos. Permite a los usuarios ver, crear y administrar citas.

## Componentes Principales

- `MedicalAgenda.tsx`: Componente principal que renderiza la vista del calendario.
- `AgendaListView.tsx`: Vista alternativa en formato de lista para las citas.
- `AgendarCitaModal.tsx`: Modal para la creación de nuevas citas.

## Estado Actual (Auditoría)
>
> Última actualización: 2025-11-29

### Funcionalidad Verificada

- [x] Visualización del calendario (semana/mes/día).
- [x] Interfaz de usuario carga correctamente.

### Errores Identificados

- [x] **Técnico**: Error CORS en `/api/v1/medical/stats` (afecta resumen).
- [x] **Consola**: Advertencia de React `Each child in a list should have a unique "key" prop`.
- [x] **Global**: Error de `organic-status` visible en consola.

## Notas Técnicas

- **Servicio**: `MedicalAgendaService.ts`.
- **Rutas API**: `/api/v1/medical/appointments`.
