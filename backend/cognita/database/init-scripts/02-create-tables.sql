-- 02-create-tables.sql

-- 1. Tabla de Profesionales
CREATE TABLE IF NOT EXISTS profesionales (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    especialidad VARCHAR(100),
    telefono VARCHAR(20),
    email VARCHAR(100),
    cedula VARCHAR(50),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabla de Pacientes (Normalizada)
CREATE TABLE IF NOT EXISTS pacientes (
    id VARCHAR(50) PRIMARY KEY, -- ID generado (ej: 96-05VAM-001)
    nombre VARCHAR(100) NOT NULL,
    apellido_paterno VARCHAR(100) NOT NULL,
    apellido_materno VARCHAR(100),
    fecha_nacimiento DATE NOT NULL,
    sexo CHAR(1) CHECK (sexo IN ('M', 'F')),
    telefono VARCHAR(20),
    email VARCHAR(100),
    estado_civil VARCHAR(50),
    ocupacion VARCHAR(100),
    religion VARCHAR(50),
    domicilio TEXT,
    escolaridad VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabla de Servicios
CREATE TABLE IF NOT EXISTS servicios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(200) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10, 2) NOT NULL,
    duracion_estimada INTEGER, -- en minutos
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Tabla de Citas (Appointments)
CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    paciente_id VARCHAR(50) REFERENCES pacientes(id),
    profesional_id INTEGER REFERENCES profesionales(id),
    servicio_id INTEGER REFERENCES servicios(id),
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    duracion INTEGER DEFAULT 30, -- en minutos
    motivo TEXT,
    estado VARCHAR(50) DEFAULT 'pendiente', -- pendiente, confirmada, completada, cancelada, reagendada
    monto DECIMAL(10, 2) DEFAULT 0,
    adelanto DECIMAL(10, 2) DEFAULT 0,
    adeudo DECIMAL(10, 2) DEFAULT 0,
    notas TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Tabla de Historiales Médicos
CREATE TABLE IF NOT EXISTS medical_histories (
    id SERIAL PRIMARY KEY,
    paciente_id VARCHAR(50) REFERENCES pacientes(id),
    profesional_id INTEGER REFERENCES profesionales(id),
    fecha_elaboracion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Signos vitales / Antropometría
    peso DECIMAL(5, 2),
    talla DECIMAL(5, 2),
    imc DECIMAL(5, 2),

    -- Información médica
    motivo_consulta TEXT,
    diagnostico TEXT,
    tratamiento TEXT,

    -- Antecedentes (JSONB para flexibilidad)
    antecedentes_heredofamiliares JSONB,
    antecedentes_patologicos JSONB,
    antecedentes_no_patologicos JSONB,
    antecedentes_gineco_obstetricos JSONB,

    alergias BOOLEAN DEFAULT FALSE,
    alergias_descripcion TEXT,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Tabla de Pagos
CREATE TABLE IF NOT EXISTS pagos (
    id SERIAL PRIMARY KEY,
    appointment_id INTEGER REFERENCES appointments(id),
    paciente_id VARCHAR(50) REFERENCES pacientes(id),
    monto DECIMAL(10, 2) NOT NULL,
    metodo_pago VARCHAR(50), -- efectivo, tarjeta, transferencia
    fecha_pago DATE DEFAULT CURRENT_DATE,
    concepto VARCHAR(200),
    notas TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Tabla de Sesiones (Seguimiento de citas)
CREATE TABLE IF NOT EXISTS sesiones (
    id SERIAL PRIMARY KEY,
    appointment_id INTEGER REFERENCES appointments(id),
    numero_sesion INTEGER NOT NULL,
    fecha_programada DATE,
    completada BOOLEAN DEFAULT FALSE,
    notas TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Tabla de Tags Dinámicos (Sistema flexible)
CREATE TABLE IF NOT EXISTS dynamic_tags (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(20),
    fields JSONB, -- Definición de campos personalizados
    table_name VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. Tabla de Eventos Dinámicos (Datos de los tags)
CREATE TABLE IF NOT EXISTS dynamic_events (
    id SERIAL PRIMARY KEY,
    tag_id VARCHAR(50) REFERENCES dynamic_tags(id),
    fecha DATE,
    hora TIME,
    duracion INTEGER,
    data JSONB, -- Datos variables según el tag
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. Tabla de Notificaciones
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(50),
    mensaje TEXT,
    leida BOOLEAN DEFAULT FALSE,
    fecha TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);
