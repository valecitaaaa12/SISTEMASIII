-- Esquema de la base de datos · Control de pagos a instructores AVIOR
CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  username VARCHAR(80) UNIQUE NOT NULL,
  nombre VARCHAR(160) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS instructores (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(160) NOT NULL,
  email VARCHAR(200),
  telefono VARCHAR(40),
  licencia VARCHAR(80),
  ci VARCHAR(30),
  tarifa_hora NUMERIC(10, 2) NOT NULL CHECK (tarifa_hora > 0),
  banco VARCHAR(120),
  cuenta VARCHAR(80),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS clases (
  id SERIAL PRIMARY KEY,
  instructor_id INTEGER NOT NULL REFERENCES instructores(id) ON DELETE RESTRICT,
  fecha DATE NOT NULL,
  materia VARCHAR(200) NOT NULL,
  horas NUMERIC(5, 2) NOT NULL CHECK (horas > 0 AND horas <= 24),
  tarifa_hora NUMERIC(10, 2) NOT NULL CHECK (tarifa_hora > 0),
  monto NUMERIC(12, 2) NOT NULL CHECK (monto >= 0),
  observacion VARCHAR(500),
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente', 'pagado')),
  pago_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pagos (
  id SERIAL PRIMARY KEY,
  instructor_id INTEGER NOT NULL REFERENCES instructores(id) ON DELETE RESTRICT,
  fecha_pago DATE NOT NULL,
  periodo VARCHAR(7) NOT NULL,
  metodo VARCHAR(30) NOT NULL,
  referencia VARCHAR(120),
  notas VARCHAR(500),
  monto_total NUMERIC(12, 2) NOT NULL CHECK (monto_total > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS configuracion (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  dia_corte INTEGER NOT NULL DEFAULT 15 CHECK (dia_corte BETWEEN 1 AND 28),
  notificar_correo BOOLEAN NOT NULL DEFAULT TRUE,
  notificar_app BOOLEAN NOT NULL DEFAULT TRUE,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clases_instructor ON clases (instructor_id);
CREATE INDEX IF NOT EXISTS idx_clases_estado ON clases (estado);
CREATE INDEX IF NOT EXISTS idx_clases_fecha ON clases (fecha);
CREATE INDEX IF NOT EXISTS idx_pagos_instructor ON pagos (instructor_id);
CREATE INDEX IF NOT EXISTS idx_pagos_periodo ON pagos (periodo);

INSERT INTO configuracion (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
