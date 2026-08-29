-- =============================================================
--  EL CAMINO · progreso del alumno por los 11 bloques
--
--  Un bloque se cierra cuando el alumno ENTREGA su activo, no cuando
--  ve el video. Algunos cierres se detectan solos (si hay avatar y
--  oferta rellenos, Fundamentos esta hecho). Otros los marca el
--  alumno a mano.
--
--  Esta tabla guarda solo los cierres MANUALES. Los derivados se
--  calculan al vuelo desde los datos reales, para que no puedan
--  desincronizarse.
-- =============================================================

create table if not exists public.bloques_completados (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  launch_id uuid not null references public.launches(id) on delete cascade,

  -- 1 a 11, segun la lista oficial de bloques de 11.10K
  bloque smallint not null check (bloque between 1 and 11),

  completado_at timestamptz not null default now(),

  unique (launch_id, bloque)
);

create index if not exists bloques_completados_launch_idx
  on public.bloques_completados (launch_id);

alter table public.bloques_completados enable row level security;

drop policy if exists "Owner lee su progreso" on public.bloques_completados;
create policy "Owner lee su progreso"
  on public.bloques_completados for select
  using (auth.uid() = owner_id);

drop policy if exists "Owner marca su progreso" on public.bloques_completados;
create policy "Owner marca su progreso"
  on public.bloques_completados for insert
  with check (auth.uid() = owner_id);

drop policy if exists "Owner desmarca su progreso" on public.bloques_completados;
create policy "Owner desmarca su progreso"
  on public.bloques_completados for delete
  using (auth.uid() = owner_id);
