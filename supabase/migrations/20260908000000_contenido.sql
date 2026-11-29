-- ─────────────────────────────────────────────────────────────
-- EL SISTEMA DE CONTENIDO
--
-- Tres reels a la semana, siempre los mismos días y con las
-- mismas tres formas. Lo único que cambia es el tema de la
-- semana, contado hacia atrás desde la fecha del evento.
--
-- Aquí solo vive el ESTADO: si está publicado y el tema que el
-- salvaje haya escrito en lugar del sugerido. Las quince piezas
-- viven en el código, igual que las tareas del plan de acción.
-- ─────────────────────────────────────────────────────────────

create table if not exists public.contenido_lanzamiento (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  launch_id uuid not null references public.launches(id) on delete cascade,
  pieza text not null,
  publicado boolean not null default false,
  publicado_at timestamptz,
  -- Su tema, si ha querido cambiar el que le proponemos.
  tema text,
  updated_at timestamptz not null default now(),
  unique (launch_id, pieza)
);

create index if not exists contenido_launch_idx
  on public.contenido_lanzamiento (launch_id);

alter table public.contenido_lanzamiento enable row level security;

drop policy if exists "Cada uno ve el suyo" on public.contenido_lanzamiento;
create policy "Cada uno ve el suyo" on public.contenido_lanzamiento
  for select using (auth.uid() = owner_id);

drop policy if exists "Cada uno crea el suyo" on public.contenido_lanzamiento;
create policy "Cada uno crea el suyo" on public.contenido_lanzamiento
  for insert with check (auth.uid() = owner_id);

drop policy if exists "Cada uno cambia el suyo" on public.contenido_lanzamiento;
create policy "Cada uno cambia el suyo" on public.contenido_lanzamiento
  for update using (auth.uid() = owner_id);
