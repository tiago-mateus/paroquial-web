BEGIN;

-- Configuração da página pública de links, por paróquia (modelo, cabeçalho, estilo e atalhos).
-- Mesmo formato do payload `linksPage`; a API valida as chaves e os valores permitidos.
-- Linhas existentes ficam NULL: a página continua com o modelo Institucional que já tinham.
ALTER TABLE public.parishes
  ADD COLUMN links_page jsonb CHECK (jsonb_typeof(links_page) = 'object');

-- O DEFAULT vale só para paróquias criadas depois desta migração: elas começam no modelo Clássico.
ALTER TABLE public.parishes
  ALTER COLUMN links_page SET DEFAULT '{"version": 1, "template": "classic"}'::jsonb;

-- Campos opcionais dos canais usados pelos modelos (descrição, destaque e imagem do destaque).
ALTER TABLE public.parish_links
  ADD COLUMN description text CHECK (description IS NULL OR length(description) <= 120),
  ADD COLUMN image_url text CHECK (image_url IS NULL OR image_url ~ '^https?://'),
  ADD COLUMN is_featured boolean NOT NULL DEFAULT false;

COMMIT;
