-- Migración 009: Corrección de Esquema (Eliminar tablas dentales y conectar tablas reales)

-- 1. Eliminar referencias incorrectas en appointments
ALTER TABLE appointments DROP COLUMN IF EXISTS patient_id_fk;
ALTER TABLE appointments DROP COLUMN IF EXISTS service_id_fk;

-- 2. Eliminar tablas incorrectas (Dentista)
DROP TABLE IF EXISTS patients;
DROP TABLE IF EXISTS servicios;

-- 3. Conectar appointments a la tabla REAL de pacientes (pacientes.id es VARCHAR)
ALTER TABLE appointments 
ADD COLUMN patient_id_fk VARCHAR(50) REFERENCES pacientes(id);

-- 4. Conectar appointments a la tabla REAL de servicios (servicios_tratamientos.id es SERIAL)
ALTER TABLE appointments 
ADD COLUMN service_id_fk INTEGER REFERENCES servicios_tratamientos(id);

-- 5. Índices para las nuevas relaciones
CREATE INDEX IF NOT EXISTS idx_appointments_patient_real ON appointments(patient_id_fk);
CREATE INDEX IF NOT EXISTS idx_appointments_service_real ON appointments(service_id_fk);
