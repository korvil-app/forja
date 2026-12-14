-- Forja em SQL — memória e registros do foco: geração e criação de coisas novas
CREATE TABLE IF NOT EXISTS registros (
  id INTEGER PRIMARY KEY,
  ia TEXT DEFAULT 'Forja',
  descricao TEXT,
  criado_em TEXT DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO registros (descricao) VALUES ('primeiro registro do Forja');
SELECT * FROM registros WHERE ia = 'Forja';
