-- Migración 008: Normalización del Esquema (Pacientes, Servicios, Citas)

-- 1. Asegurar tabla de Pacientes (Fuente Única de Verdad)
CREATE TABLE IF NOT EXISTS patients (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(200) NOT NULL,
    apellido_paterno VARCHAR(100) NOT NULL,
    apellido_materno VARCHAR(100),
    fecha_nacimiento DATE,
    telefono VARCHAR(50),
    email VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Asegurar tabla de Servicios (Configuración Dinámica)
CREATE TABLE IF NOT EXISTS servicios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(200) NOT NULL,
    descripcion TEXT,
    precio_default DECIMAL(10, 2) NOT NULL DEFAULT 0,
    duracion_default INTEGER DEFAULT 30, -- minutos
    sesiones_default INTEGER DEFAULT 1,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Insertar Servicios por Defecto (si no existen)
INSERT INTO servicios (nombre, precio_default, duracion_default, sesiones_default)
VALUES 
    ('Consulta General', 500.00, 30, 1),
    ('Limpieza Dental', 800.00, 45, 1),
    ('Ortodoncia (Mensual)', 1200.00, 30, 1),
    ('Blanqueamiento', 2500.00, 60, 1),
    ('Extracción Simple', 1500.00, 45, 1)
ON CONFLICT DO NOTHING;

-- 4. Actualizar tabla Appointments para usar Foreign Keys
-- Primero agregamos las columnas si no existen
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS patient_id_fk INTEGER REFERENCES patients(id),
ADD COLUMN IF NOT EXISTS service_id_fk INTEGER REFERENCES servicios(id);

-- Índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id_fk);
CREATE INDEX IF NOT EXISTS idx_appointments_service ON appointments(service_id_fk);
