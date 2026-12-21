-- Esquema de Base de Datos (PostgreSQL - Neon)
-- App de Gestión y Gala de Premios de Equipo de Fútbol

CREATE TABLE IF NOT EXISTS players (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  nickname VARCHAR(60),
  number INT,
  position VARCHAR(30), -- 'Arquero' | 'Defensor' | 'Mediocampista' | 'Delantero'
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  match_date DATE NOT NULL,
  opponent VARCHAR(100) NOT NULL,
  goals_for INT NOT NULL DEFAULT 0,
  goals_against INT NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS match_stats (
  id SERIAL PRIMARY KEY,
  match_id INT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id INT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  played BOOLEAN NOT NULL DEFAULT TRUE,
  goals INT NOT NULL DEFAULT 0,
  assists INT NOT NULL DEFAULT 0,
  yellow_cards INT NOT NULL DEFAULT 0,
  red_cards INT NOT NULL DEFAULT 0,
  UNIQUE(match_id, player_id)
);

CREATE TABLE IF NOT EXISTS voting_sessions (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  title VARCHAR(100) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'LOBBY', -- 'LOBBY' | 'VOTING' | 'RESULTS' | 'FINISHED'
  current_category VARCHAR(30) DEFAULT 'BIDON', -- 'BIDON' | 'REVELACION' | 'MVP' | 'PENALES' | 'CAPITAN'
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS session_participants (
  id SERIAL PRIMARY KEY,
  session_id INT NOT NULL REFERENCES voting_sessions(id) ON DELETE CASCADE,
  voter_token VARCHAR(100) NOT NULL,
  display_name VARCHAR(60) NOT NULL,
  kicked BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE si el admin lo sacó de la sala
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(session_id, voter_token)
);

CREATE TABLE IF NOT EXISTS votes (
  id SERIAL PRIMARY KEY,
  session_id INT NOT NULL REFERENCES voting_sessions(id) ON DELETE CASCADE,
  category VARCHAR(30) NOT NULL, -- 'BIDON' | 'REVELACION' | 'MVP' | 'PENALES' | 'CAPITAN'
  voter_token VARCHAR(100) NOT NULL, -- Anónimo: NO cruzar con display_name en resultados
  player_id INT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  points INT NOT NULL DEFAULT 1, -- 1 para voto simple; 5, 4, 3, 2, 1 para PENALES
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(session_id, category, voter_token, points)
);

-- Migración para bases existentes (idempotente)
ALTER TABLE session_participants ADD COLUMN IF NOT EXISTS kicked BOOLEAN NOT NULL DEFAULT FALSE;
