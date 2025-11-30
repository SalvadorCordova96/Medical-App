-- ============================================================================
-- MEDICAL HISTORY TABLE
-- Tabla para almacenar historiales clínicos de pacientes
-- ============================================================================

CREATE TABLE IF NOT EXISTS medical_histories (
    -- Identificador único
    id SERIAL PRIMARY KEY,
    
    -- Fecha de elaboración del historial
    fecha_elaboracion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- FICHA DE IDENTIFICACIÓN
    paciente_nombre VARCHAR(200) NOT NULL,
    edad INTEGER NOT NULL CHECK (edad >= 0 AND edad <= 150),
    sexo CHAR(1) NOT NULL CHECK (sexo IN ('M', 'F')),
    fecha_nacimiento DATE NOT NULL,
    estado_civil VARCHAR(50),
    domicilio VARCHAR(300),
    escolaridad VARCHAR(100),
    ocupacion VARCHAR(100),
    religion VARCHAR(50),
    como_supo VARCHAR(200),
    
    -- DATOS RELEVANTES
    alergias BOOLEAN DEFAULT FALSE,
    alergias_descripcion VARCHAR(500),
    peso DECIMAL(5,2) CHECK (peso >= 0 AND peso <= 500),  -- kg
    talla DECIMAL(5,2) CHECK (talla >= 0 AND talla <= 300),  -- cm
    imc DECIMAL(5,2) CHECK (imc >= 0 AND imc <= 100),
    
    -- DATOS DE CONTACTO
    telefono VARCHAR(20),
    correo VARCHAR(100),
    
    -- ANTECEDENTES (almacenados como JSON para flexibilidad)
    antecedentes_heredofamiliares JSONB,
    antecedentes_patologicos JSONB,
    antecedentes_no_patologicos JSONB,
    antecedentes_gineco_obstetricos JSONB,
    
    -- MOTIVO DE CONSULTA Y TRATAMIENTO
    motivo_consulta TEXT,
    diagnostico VARCHAR(500),
    tratamiento TEXT,
    
    -- FIRMAS
    firma_paciente VARCHAR(200),
    firma_profesional VARCHAR(200),
    
    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- INDICES para mejorar rendimiento de búsquedas
-- ============================================================================

-- Índice por nombre de paciente (búsquedas frecuentes)
CREATE INDEX IF NOT EXISTS idx_medical_histories_paciente_nombre 
ON medical_histories(paciente_nombre);

-- Índice por fecha de elaboración (ordenamiento temporal)
CREATE INDEX IF NOT EXISTS idx_medical_histories_fecha_elaboracion 
ON medical_histories(fecha_elaboracion DESC);

-- Índice por fecha de nacimiento (filtros por edad)
CREATE INDEX IF NOT EXISTS idx_medical_histories_fecha_nacimiento 
ON medical_histories(fecha_nacimiento);

-- Índice para búsquedas en campos JSONB
CREATE INDEX IF NOT EXISTS idx_medical_histories_antecedentes_heredofamiliares 
ON medical_histories USING GIN (antecedentes_heredofamiliares);

CREATE INDEX IF NOT EXISTS idx_medical_histories_antecedentes_patologicos 
ON medical_histories USING GIN (antecedentes_patologicos);

-- Índice compuesto para búsquedas combinadas
CREATE INDEX IF NOT EXISTS idx_medical_histories_nombre_fecha 
ON medical_histories(paciente_nombre, fecha_elaboracion DESC);

-- ============================================================================
-- TRIGGER para actualizar updated_at automáticamente
-- ============================================================================

CREATE OR REPLACE FUNCTION update_medical_histories_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_medical_histories_updated_at ON medical_histories;

CREATE TRIGGER trigger_update_medical_histories_updated_at
    BEFORE UPDATE ON medical_histories
    FOR EACH ROW
    EXECUTE FUNCTION update_medical_histories_updated_at();

-- ============================================================================
-- VISTA para obtener estadísticas básicas
-- ============================================================================

CREATE OR REPLACE VIEW medical_histories_stats AS
SELECT
    COUNT(*) as total_historiales,
    COUNT(*) FILTER (WHERE DATE(fecha_elaboracion) = CURRENT_DATE) as historiales_hoy,
    COUNT(*) FILTER (WHERE DATE_TRUNC('month', fecha_elaboracion) = DATE_TRUNC('month', CURRENT_DATE)) as historiales_mes,
    COUNT(*) FILTER (WHERE alergias = TRUE) as pacientes_con_alergias,
    ROUND(AVG(edad), 2) as promedio_edad,
    COUNT(*) FILTER (WHERE sexo = 'M') as pacientes_masculinos,
    COUNT(*) FILTER (WHERE sexo = 'F') as pacientes_femeninos
FROM medical_histories;

-- ============================================================================
-- DATOS DE EJEMPLO (opcional, comentado por defecto)
-- ============================================================================

/*
INSERT INTO medical_histories (
    paciente_nombre, edad, sexo, fecha_nacimiento,
    estado_civil, domicilio, telefono, correo,
    alergias, alergias_descripcion,
    peso, talla, imc,
    motivo_consulta, diagnostico, tratamiento
) VALUES (
    'Juan Pérez García', 45, 'M', '1979-05-15',
    'Casado', 'Av. Principal #123, Col. Centro',
    '555-1234', 'juan.perez@email.com',
    TRUE, 'Penicilina, Mariscos',
    78.5, 175.0, 25.6,
    'Dolor en pie derecho desde hace 2 semanas',
    'Fascitis plantar',
    'Reposo, antiinflamatorios, fisioterapia'
);
*/

-- ============================================================================
-- COMENTARIOS EN LA TABLA
-- ============================================================================

COMMENT ON TABLE medical_histories IS 'Historiales clínicos completos de pacientes';
COMMENT ON COLUMN medical_histories.fecha_elaboracion IS 'Fecha y hora de creación del historial';
COMMENT ON COLUMN medical_histories.antecedentes_heredofamiliares IS 'JSON con información de antecedentes familiares (hipertensión, diabetes, cáncer, etc.)';
COMMENT ON COLUMN medical_histories.antecedentes_patologicos IS 'JSON con antecedentes patológicos personales (tuberculosis, VIH, hepatitis, etc.)';
COMMENT ON COLUMN medical_histories.antecedentes_no_patologicos IS 'JSON con hábitos y estilo de vida (dieta, ejercicio, alcohol, tabaco, etc.)';
COMMENT ON COLUMN medical_histories.antecedentes_gineco_obstetricos IS 'JSON con información gineco-obstétrica (solo para pacientes femeninas)';

-- ============================================================================
-- PERMISOS (ajustar según tu configuración)
-- ============================================================================

-- GRANT SELECT, INSERT, UPDATE, DELETE ON medical_histories TO cognita_user;
-- GRANT USAGE, SELECT ON SEQUENCE medical_histories_id_seq TO cognita_user;
-- GRANT SELECT ON medical_histories_stats TO cognita_user;
