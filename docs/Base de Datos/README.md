# Base de Datos

## Descripción General

Interfaz administrativa para la gestión directa de los datos médicos (CRUD). Permite visualizar y manipular registros de la base de datos de manera tabular.

## Componentes Principales

- `CRUDInterface.tsx`: Componente principal que gestiona la visualización y operaciones CRUD.
- `useDatabase.ts`: Hook para la interacción con los endpoints de base de datos.

## Estado Actual (Auditoría)
>
> Última actualización: 2025-11-29

### Funcionalidad Verificada

- [x] Carga de la interfaz administrativa.
- [ ] Carga de tablas (Falla).

### Errores Identificados

- [x] **Técnico**: Error CORS al intentar acceder a `/api/v1/database/tables`. El backend bloquea la solicitud desde el frontend.
- [x] **Global**: Error de `organic-status` en consola.

## Notas Técnicas

- **Rutas API**: `/api/v1/database`.
