-- Migration: Create custom_events table for Agenda Tags
-- Description: Stores custom events created in the Medical Agenda (e.g., Surgery, Urgency)
-- that are not standard appointments linked to a patient ID.

CREATE TABLE IF NOT EXISTS custom_events (
    id SERIAL PRIMARY KEY,
    tag_id VARCHAR(100) NOT NULL, -- Identifies the type of tag (e.g., 'cirugia', 'urgencia')
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    duracion INTEGER DEFAULT 30, -- Duration in minutes
    data JSONB DEFAULT '{}'::jsonb, -- Flexible storage for custom fields
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster querying by date range and tag
CREATE INDEX IF NOT EXISTS idx_custom_events_fecha ON custom_events(fecha);
CREATE INDEX IF NOT EXISTS idx_custom_events_tag_id ON custom_events(tag_id);
