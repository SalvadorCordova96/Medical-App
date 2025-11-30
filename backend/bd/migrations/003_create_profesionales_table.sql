-- Tabla de profesionales (doctores, terapeutas, etc.)
CREATE TABLE IF NOT EXISTS profesionales (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    especialidad VARCHAR(100),
    email VARCHAR(255),
    telefono VARCHAR(20),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Extraer profesionales únicos que ya existen en appointments
INSERT INTO profesionales (nombre, especialidad, activo)
SELECT DISTINCT 
    profesional as nombre,
    NULL as especialidad,
    TRUE as activo
FROM appointments
WHERE profesional IS NOT NULL AND profesional != ''
ON CONFLICT DO NOTHING;

-- Agregar nueva columna en appointments para referenciar al profesional
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS profesional_id INTEGER REFERENCES profesionales(id);

-- Poblar la nueva columna basado en nombres existentes
UPDATE appointments a
SET profesional_id = p.id
FROM profesionales p
WHERE a.profesional = p.nombre;

-- Índices para búsquedas rápidas
CREATE INDEX IF NOT EXISTS idx_profesionales_nombre ON profesionales(nombre);
CREATE INDEX IF NOT EXISTS idx_profesionales_activo ON profesionales(activo);
CREATE INDEX IF NOT EXISTS idx_appointments_profesional_id ON appointments(profesional_id);