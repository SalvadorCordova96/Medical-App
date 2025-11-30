# Listas Médicas

## Descripción General

Vista unificada para listar pacientes, citas y otros recursos médicos. Proporciona una visión rápida y filtrable de la información.

## Componentes Principales

- `MedicalLists.tsx`: Componente principal de la vista de listas.
- `AgendaListView.tsx`: Reutilizado para mostrar citas en formato lista.
- `medicalListsService.ts`: Servicio para obtener datos de listas.

## Estado Actual (Auditoría)
>
> Última actualización: 2025-11-29

### Funcionalidad Verificada

- [x] Carga de la estructura de la lista.
- [ ] Carga de datos de pacientes (Falla).

### Errores Identificados

- [x] **Crítico (Backend)**: `relation "medical_history" does not exist`. Error 500 en `/api/v1/medical/patients/list`. Indica falta de migración o tabla faltante en BD.
- [x] **Visual**: Mensaje de error visible en la interfaz sobre la relación inexistente.
- [x] **Global**: Error de `organic-status` en consola.

## Notas Técnicas

- **Rutas API**: `/api/v1/medical/patients/list`.
