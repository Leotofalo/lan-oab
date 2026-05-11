-- ============================================================
-- BAIA DE TRABALHO COMPARTILHADO OABSP/CAASP
-- Supabase Schema
-- Execute este SQL no Supabase SQL Editor
-- ============================================================

-- Tabela de usuários
CREATE TABLE IF NOT EXISTS users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  oab_number VARCHAR(6) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de sessões ativas
CREATE TABLE IF NOT EXISTS sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  station_number INTEGER NOT NULL CHECK (station_number >= 1 AND station_number <= 4),
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  ended_by_admin BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_sessions_active ON sessions(is_active, station_number);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_users_oab ON users(oab_number);

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Inserir admin padrão (senha: Admin@OAB2024)
-- IMPORTANTE: Troque a senha após o primeiro acesso!
INSERT INTO users (oab_number, password_hash, full_name, is_admin)
VALUES (
  'ADMIN1',
  '$2b$10$placeholder_change_this',
  'Administrador Principal',
  TRUE
) ON CONFLICT (oab_number) DO NOTHING;

-- RLS (Row Level Security) - desabilitado para uso via API server-side
-- O controle de acesso é feito na aplicação Next.js

-- Política básica: apenas a service key tem acesso total
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE sessions DISABLE ROW LEVEL SECURITY;

-- View útil para admin: sessões ativas com dados do usuário
CREATE OR REPLACE VIEW active_sessions_view AS
SELECT 
  s.id AS session_id,
  s.station_number,
  s.started_at,
  s.last_heartbeat,
  s.is_active,
  u.id AS user_id,
  u.oab_number,
  u.full_name,
  EXTRACT(EPOCH FROM (NOW() - s.started_at))::INTEGER AS elapsed_seconds
FROM sessions s
JOIN users u ON s.user_id = u.id
WHERE s.is_active = TRUE
ORDER BY s.station_number;
