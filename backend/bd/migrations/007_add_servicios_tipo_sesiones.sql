-- Migración: Agregar columnas faltantes a servicios_tratamientos
-- Fecha: 2025-11-29
-- Descripción: Agrega campos para distinguir servicios de tratamientos y número de sesiones

ALTER TABLE servicios_tratamientos
ADD COLUMN IF NOT EXISTS tipo VARCHAR(20) DEFAULT 'servicio' CHECK (tipo IN ('servicio', 'tratamiento')),
ADD COLUMN IF NOT EXISTS numero_sesiones INT DEFAULT 1,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Comentarios para claridad
COMMENT ON COLUMN servicios_tratamientos.tipo IS 'Tipo: servicio (consulta única) o tratamiento (múltiples sesiones)';
COMMENT ON COLUMN servicios_tratamientos.numero_sesiones IS 'Número de sesiones incluidas en el tratamiento (1 para servicios simples)';

-- Índice para búsquedas por tipo
CREATE INDEX IF NOT EXISTS idx_servicios_tipo ON servicios_tratamientos(tipo);

-- Actualizar registros existentes (si los hay)
-- Por defecto, asumimos que son servicios simples de 1 sesión
UPDATE servicios_tratamientos 
SET tipo = 'servicio', numero_sesiones = 1 
WHERE tipo IS NULL OR numero_sesiones IS NULL;
