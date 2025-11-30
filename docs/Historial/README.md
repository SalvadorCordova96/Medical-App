# Historial Médico

## Descripción General

Módulo para la gestión detallada de historiales clínicos de pacientes. Permite crear, ver y editar antecedentes, diagnósticos y tratamientos.

## Componentes Principales

- `MedicalHistoryManager.tsx`: Gestor principal de la interfaz de historial.
- `medicalHistoryService.ts`: Servicio de comunicación con el backend.

## Estado Actual (Auditoría)
>
> Última actualización: 2025-11-29

### Funcionalidad Verificada

- [x] Carga de la estructura de la página.
- [ ] Carga de historiales (Falla).

### Errores Identificados

- [x] **Crítico (Backend)**: `relation "medical_history" does not exist`. Error 500 en `/api/v1/medical-history/histories`. Confirma que la tabla no existe en la BD PostgreSQL.
- [x] **Técnico**: Error CORS al intentar acceder a los endpoints de historial.
- [x] **Global**: Error de `organic-status` en consola.

## Notas Técnicas

- **Rutas API**: `/api/v1/medical-history/histories`.
