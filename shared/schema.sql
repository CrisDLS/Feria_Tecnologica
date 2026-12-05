-- shared/schema.sql — Modelo de Datos Compartido (Parte 1)
-- Define las 3 tablas maestras (participantes, proyectos, evaluadores)
-- y las 2 tablas puente (proyecto_participantes, evaluaciones) en SQLite.

PRAGMA foreign_keys = ON;

-- Equipo 1: Módulo de Participantes
CREATE TABLE IF NOT EXISTS participantes (
    matricula       VARCHAR(12)  PRIMARY KEY NOT NULL,
    nombre_completo VARCHAR(120) NOT NULL,
    semestre        INTEGER      NOT NULL CHECK (semestre BETWEEN 1 AND 9),
    grupo           VARCHAR(10)  NOT NULL,
    estatus         VARCHAR(15)  NOT NULL DEFAULT 'ACTIVO' CHECK (estatus IN ('ACTIVO', 'BAJA DEFINITIVA')),
    fecha_baja      TEXT,
    motivo_baja     TEXT
);

-- Auditoría de cambios del Módulo 1 (Equipo 1)
CREATE TABLE IF NOT EXISTS participantes_auditoria (
    id_auditoria   INTEGER     PRIMARY KEY AUTOINCREMENT,
    matricula      VARCHAR(12) NOT NULL,
    accion         VARCHAR(15) NOT NULL CHECK (accion IN ('ALTA', 'EDICION', 'BAJA')),
    actor          TEXT        NOT NULL,
    fecha_hora     TEXT        NOT NULL,
    valor_anterior TEXT,
    motivo         TEXT,
    FOREIGN KEY (matricula) REFERENCES participantes(matricula)
);

-- Equipo 2: Módulo de Proyectos
CREATE TABLE IF NOT EXISTS proyectos (
    id_proyecto INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo      TEXT    NOT NULL,
    categoria   TEXT    NOT NULL,
    descripcion TEXT    NOT NULL
);

-- Equipo 3: Módulo de Evaluaciones (Catálogo de evaluadores)
CREATE TABLE IF NOT EXISTS evaluadores (
    id_evaluador     INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre_evaluador TEXT    NOT NULL,
    especialidad     TEXT    NOT NULL
);

-- Puente Participante - Proyecto
CREATE TABLE IF NOT EXISTS proyecto_participantes (
    id_proyecto INTEGER     NOT NULL,
    matricula   VARCHAR(12) NOT NULL,
    PRIMARY KEY (id_proyecto, matricula),
    FOREIGN KEY (id_proyecto) REFERENCES proyectos(id_proyecto),
    FOREIGN KEY (matricula)   REFERENCES participantes(matricula)
);

-- Puente Proyecto - Evaluación
CREATE TABLE IF NOT EXISTS evaluaciones (
    id_evaluacion INTEGER PRIMARY KEY AUTOINCREMENT,
    id_proyecto   INTEGER NOT NULL,
    id_evaluador  INTEGER NOT NULL,
    calificacion  REAL    NOT NULL CHECK (calificacion BETWEEN 0.0 AND 100.0),
    observaciones TEXT,
    FOREIGN KEY (id_proyecto)  REFERENCES proyectos(id_proyecto),
    FOREIGN KEY (id_evaluador) REFERENCES evaluadores(id_evaluador)
);
