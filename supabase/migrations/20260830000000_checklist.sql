-- =============================================================
--  EL CHECKLIST DEL LANZAMIENTO
--
--  Las fechas NO se guardan: se calculan contando hacia atras desde
--  launches.event_date cada vez que se pinta la pantalla. Guardarlas
--  significaria que al mover el evento un dia, todo el calendario se
--  quedaria mintiendo.
--
--  Aqui solo vive lo que el alumno decide: que ha hecho, y si ha
--  movido alguna tarea de su dia por defecto.
-- =============================================================

create table if not exists public.tareas_lanzamiento (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  launch_id uuid not null references public.launches(id) on delete cascade,

  -- El id de la tarea en plan.ts. Texto y no enum a proposito: el plan
  -- se afina a menudo y una migracion por cada cambio no compensa.
  tarea text not null,

  hecha boolean not null default false,
  hecha_at timestamptz,

  -- Dias respecto al evento, solo si el alumno lo movio. Null es "el
  -- que dice el metodo".
  dias_ajustados smallint,

  unique (launch_id, tarea)
);

create index if not exists tareas_lanzamiento_launch_idx
  on public.tareas_lanzamiento (launch_id);

alter table public.tareas_lanzamiento enable row level security;

drop policy if exists "Owner gestiona sus tareas" on public.tareas_lanzamiento;
create policy "Owner gestiona sus tareas"
  on public.tareas_lanzamiento for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);
