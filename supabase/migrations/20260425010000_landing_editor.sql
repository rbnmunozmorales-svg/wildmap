-- WildsLaunch — Editor de landing estilo Systeme
-- Añade dos campos a landings:
--   · global_directives  → instrucciones globales de la IA (ej. "más cálido",
--                          "paleta más clara", "tono experto") que se aplican
--                          a TODAS las regeneraciones posteriores.
--   · custom_domain      → dominio externo conectado (Chunk 3).

alter table public.landings
  add column if not exists global_directives text,
  add column if not exists custom_domain text;

-- Índice para lookup público por dominio personalizado
create unique index if not exists landings_custom_domain_idx
  on public.landings (custom_domain)
  where custom_domain is not null;

select 'Landing editor schema ready' as status;
