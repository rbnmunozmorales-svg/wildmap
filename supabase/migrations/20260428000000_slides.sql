-- WildsLaunch · Fase 6 — Slides del Evento (~42 slides estructura "El Método")
-- ──────────────────────────────────────────────────────────────────────────
-- Estructura:
--   slide_decks · 1 deck por launch · template + image_mode + status
--   slides     · ~42 slides ordenados, agrupados en 4 fases (despegue, vuelo,
--                aterrizaje, cierre). Cada slide tiene audience_text (lo que
--                ve la audiencia) + script_text (lo que dice el presentador)
--                + duration + direction_notes + image_url.

-- ─── 1. SLIDE_DECKS ─────────────────────────────────────────────────────────

create table if not exists public.slide_decks (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references public.launches(id) on delete cascade,
  template text not null default 'minimalist_light' check (template in (
    'minimalist_light',
    'dark_accent',
    'corporate',
    'modern_geometric',
    'warm_textured',
    'bold_impact'
  )),
  image_mode text not null default 'none' check (image_mode in ('ai', 'manual', 'none')),
  status text not null default 'generating' check (status in ('generating', 'ready', 'error')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (launch_id)  -- 1 deck por launch (puedes regenerarlo, no acumular)
);

create index if not exists slide_decks_launch_idx on public.slide_decks (launch_id);

alter table public.slide_decks enable row level security;

drop policy if exists "Owner can manage slide_decks" on public.slide_decks;
create policy "Owner can manage slide_decks"
  on public.slide_decks for all
  using (
    exists (
      select 1 from public.launches l
      where l.id = slide_decks.launch_id and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches l
      where l.id = slide_decks.launch_id and l.owner_id = auth.uid()
    )
  );

drop trigger if exists slide_decks_set_updated_at on public.slide_decks;
create trigger slide_decks_set_updated_at
  before update on public.slide_decks
  for each row execute procedure public.set_updated_at();


-- ─── 2. SLIDES ──────────────────────────────────────────────────────────────

create table if not exists public.slides (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.slide_decks(id) on delete cascade,
  position integer not null,
  phase text not null check (phase in ('despegue', 'vuelo', 'aterrizaje', 'cierre')),
  function_label text not null,                 -- "Bienvenida", "Clave 1: Teoría", "CTA"…
  audience_text text not null default '',       -- lo que ve la audiencia (puede ser HTML)
  script_text text not null default '',         -- guión del presentador
  duration_estimate text default '~2 min',
  direction_notes text default '',              -- "Pausa dramática", "Mirar a cámara"…
  image_url text,                               -- url de imagen (Supabase Storage o externa)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (deck_id, position)
);

create index if not exists slides_deck_idx on public.slides (deck_id, position);

alter table public.slides enable row level security;

drop policy if exists "Owner can manage slides" on public.slides;
create policy "Owner can manage slides"
  on public.slides for all
  using (
    exists (
      select 1 from public.slide_decks d
      join public.launches l on l.id = d.launch_id
      where d.id = slides.deck_id and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.slide_decks d
      join public.launches l on l.id = d.launch_id
      where d.id = slides.deck_id and l.owner_id = auth.uid()
    )
  );

drop trigger if exists slides_set_updated_at on public.slides;
create trigger slides_set_updated_at
  before update on public.slides
  for each row execute procedure public.set_updated_at();


-- ─── 3. Verificación ───────────────────────────────────────────────────────

select
  'Slides tables ready' as status,
  (select count(*) from public.slide_decks) as decks,
  (select count(*) from public.slides) as slides;
