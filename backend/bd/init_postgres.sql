-- Script de Inicialización para Cognita Medical (PostgreSQL + PgVector)

-- 1. Crear Base de Datos (Ejecutar esto manualmente si no existe)
-- CREATE DATABASE cognita_medical;

-- \c cognita_medical

-- 2. Habilitar extensión vector
CREATE EXTENSION IF NOT EXISTS vector;

-- 3. Crear tabla de citas médicas
CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    fecha DATE NOT NULL,
    hora TIME,
    dia_semana VARCHAR(20),
    profesional VARCHAR(100),
    paciente VARCHAR(200),
    motivo TEXT,
    telefono VARCHAR(50),
    monto DECIMAL(10, 2),
    estado VARCHAR(50),
    notas TEXT,
    origen VARCHAR(50),
    
    -- Columna de embedding para búsqueda semántica
    -- Usamos 384 dimensiones (all-MiniLM-L6-v2 local)
    embedding vector(384),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Crear índice para búsqueda vectorial rápida (HNSW)
-- Requiere tener datos primero, pero dejamos la definición
-- CREATE INDEX ON appointments USING hnsw (embedding vector_cosine_ops);

-- 5. Crear tabla de pacientes (opcional, para normalización futura)
CREATE TABLE IF NOT EXISTS patients (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(200) UNIQUE,
    telefono VARCHAR(50),
    ultima_visita DATE,
    total_gastado DECIMAL(10, 2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
