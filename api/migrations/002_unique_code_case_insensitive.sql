-- Migração: unicidade do código ignorando maiúsculas/minúsculas.
-- Antes de aplicar, o migrate() verifica colisões existentes em lower(code)
-- e aborta com mensagem clara, sem apagar dados, se houver duplicados.
CREATE UNIQUE INDEX IF NOT EXISTS idx_links_code_lower ON links (lower(code));
