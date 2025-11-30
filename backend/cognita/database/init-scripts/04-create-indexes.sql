-- 04-create-indexes.sql

-- Índices para búsquedas frecuentes
CREATE INDEX IF NOT EXISTS idx_pacientes_nombre ON pacientes(nombre);
CREATE INDEX IF NOT EXISTS idx_pacientes_apellido ON pacientes(apellido_paterno);
CREATE INDEX IF NOT EXISTS idx_appointments_fecha ON appointments(fecha);
CREATE INDEX IF NOT EXISTS idx_appointments_estado ON appointments(estado);
CREATE INDEX IF NOT EXISTS idx_medical_histories_paciente ON medical_histories(paciente_id);
CREATE INDEX IF NOT EXISTS idx_dynamic_events_tag ON dynamic_events(tag_id);

-- Índices GIN para campos JSONB (Búsquedas rápidas dentro del JSON)
CREATE INDEX IF NOT EXISTS idx_medical_histories_ahf ON medical_histories USING GIN (antecedentes_heredofamiliares);
CREATE INDEX IF NOT EXISTS idx_medical_histories_ap ON medical_histories USING GIN (antecedentes_patologicos);
CREATE INDEX IF NOT EXISTS idx_dynamic_events_data ON dynamic_events USING GIN (data);
