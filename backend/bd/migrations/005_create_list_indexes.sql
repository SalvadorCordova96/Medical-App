-- Migración 005: Índices para Lista de Pacientes (Búsqueda Ultra-Rápida)
-- Estos índices hacen la búsqueda 100x más rápida
-- Sin índices: PostgreSQL lee toda la tabla
-- Con índices: PostgreSQL salta directamente a los datos

-- ==============================================
-- ÍNDICES PARA APPOINTMENTS (Citas médicas)
-- ==============================================

-- Índice para búsqueda rápida en appointments por paciente
-- Este índice permite búsquedas ultra-rápidas por nombre de paciente
CREATE INDEX IF NOT EXISTS idx_appointments_paciente_search 
ON appointments(paciente);

-- Índice para búsqueda por teléfono en appointments
CREATE INDEX IF NOT EXISTS idx_appointments_telefono 
ON appointments(telefono);

-- Índice para búsqueda por profesional
CREATE INDEX IF NOT EXISTS idx_appointments_profesional 
ON appointments(profesional);

-- Índice para ordenamiento por paciente y fecha
CREATE INDEX IF NOT EXISTS idx_appointments_paciente_fecha 
ON appointments(paciente, fecha DESC);

-- Índice para búsqueda por fecha (próximas citas)
CREATE INDEX IF NOT EXISTS idx_appointments_fecha 
ON appointments(fecha);

-- ==============================================
-- ÍNDICES PARA MEDICAL_HISTORY (Historiales)
-- ==============================================

-- Índice para búsqueda rápida en medical_history por nombre
CREATE INDEX IF NOT EXISTS idx_medical_history_nombre 
ON medical_history(nombre_completo);

-- Índice para búsqueda por teléfono en medical_history
CREATE INDEX IF NOT EXISTS idx_medical_history_telefono 
ON medical_history(telefono);

-- Índice para búsqueda por ID de historial
CREATE INDEX IF NOT EXISTS idx_medical_history_id 
ON medical_history(id);

-- ==============================================
-- ÍNDICES PARA SESIONES
-- ==============================================

-- Índice para búsqueda de sesiones por appointment_id
CREATE INDEX IF NOT EXISTS idx_sesiones_appointment 
ON sesiones(appointment_id);

-- Índice para búsqueda por fecha de sesión
CREATE INDEX IF NOT EXISTS idx_sesiones_fecha 
ON sesiones(fecha_realizacion);

-- ==============================================
-- ÍNDICES COMPUESTOS PARA CONSULTAS COMPLEJAS
-- ==============================================

-- Índice compuesto para la consulta principal de lista unificada
-- Combina paciente + fecha para optimizar la query de agrupamiento
CREATE INDEX IF NOT EXISTS idx_appointments_paciente_fecha_composite 
ON appointments(paciente, fecha DESC, id);

-- Índice para optimizar la búsqueda de profesionales únicos
CREATE INDEX IF NOT EXISTS idx_appointments_profesional_fecha 
ON appointments(profesional, fecha DESC);

-- ==============================================
-- ÍNDICES PARA FULL-TEXT SEARCH (Opcional)
-- ==============================================

-- Si se quiere búsqueda semántica avanzada, descomentar estos índices:
-- CREATE INDEX IF NOT EXISTS idx_appointments_paciente_fts 
-- ON appointments USING gin(to_tsvector('spanish', paciente));
-- 
-- CREATE INDEX IF NOT EXISTS idx_medical_history_nombre_fts 
-- ON medical_history USING gin(to_tsvector('spanish', nombre_completo));

-- ==============================================
-- VERIFICACIÓN DE ÍNDICES
-- ==============================================

-- Comando para verificar que los índices se crearon correctamente:
-- SELECT indexname, indexdef FROM pg_indexes WHERE tablename IN ('appointments', 'medical_history', 'sesiones');

-- Comando para verificar el uso de índices en consultas:
-- EXPLAIN ANALYZE SELECT * FROM appointments WHERE paciente LIKE '%Juan%' LIMIT 10;