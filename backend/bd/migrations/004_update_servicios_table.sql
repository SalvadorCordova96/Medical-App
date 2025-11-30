-- Agregar columnas faltantes a tabla servicios existente
ALTER TABLE servicios
ADD COLUMN IF NOT EXISTS descripcion TEXT,
ADD COLUMN IF NOT EXISTS activo BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Índice
CREATE INDEX IF NOT EXISTS idx_servicios_activo ON servicios(activo);