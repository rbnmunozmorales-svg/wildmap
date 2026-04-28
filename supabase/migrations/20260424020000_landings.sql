-- WildsLaunch — Fase 3: landings (captación + publicación)
-- Tabla 1:1 con launches. Secciones jsonb para máxima flexibilidad
-- mientras iteramos el copy con IA.

-- Crear enum idempotente (Postgres no soporta IF NOT EXISTS en CREATE TYPE)
do $$
begin
  if not exists (select 1 from pg_type where typname = 'landing_status') then
    create type public.landing_status as enum ('DRAFT', 'PUBLISHED');
  end if;
end $$;

create table if not exists public.landings (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null unique references public.launches(id) on delete cascade,

  -- Identidad pública
  slug text unique,
  status public.landing_status not null default 'DRAFT',
  published_at timestamptz,

  -- Configuración visual (heredada del brand_identity pero editable aquí)
  color_primary text default '#8B1A2B',
  color_bg text default '#0F2024',
  countdown_to timestamptz,

  -- Las 11 secciones del landing de captación (estilo "El Método")
  hero jsonb default '{}'::jsonb,
  casos_exito jsonb default '[]'::jsonb,
  cta_intermedio jsonb default '{}'::jsonb,
  pregunta_transicion jsonb default '{}'::jsonb,
  problema jsonb default '{}'::jsonb,
  solucion jsonb default '{}'::jsonb,
  que_aprenderas jsonb default '[]'::jsonb,
  sobre_mi jsonb default '{}'::jsonb,
  garantia jsonb default '{}'::jsonb,
  faq jsonb default '[]'::jsonb,
  cta_final jsonb default '{}'::jsonb,

  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists landings_slug_idx on public.landings (slug) where slug is not null;
create index if not exists landings_status_idx on public.landings (status);

alter table public.landings enable row level security;

drop policy if exists "Owner can manage landings" on public.landings;
create policy "Owner can manage landings"
  on public.landings for all
  using (
    exists (
      select 1 from public.launches
      where launches.id = landings.launch_id
        and launches.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches
      where launches.id = landings.launch_id
        and launches.owner_id = auth.uid()
    )
  );

-- Lectura pública SOLO de landings PUBLISHED (para la ruta /[slug])
drop policy if exists "Anyone can read published landings" on public.landings;
create policy "Anyone can read published landings"
  on public.landings for select
  to anon, authenticated
  using (status = 'PUBLISHED' and slug is not null);

drop trigger if exists landings_set_updated_at on public.landings;
create trigger landings_set_updated_at
  before update on public.landings
  for each row execute procedure public.set_updated_at();
