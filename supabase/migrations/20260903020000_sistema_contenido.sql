-- =============================================================
--  SISTEMA DE CONTENIDO · el horario y las ideas de la semana
--
--  Una fila por lanzamiento. La frecuencia es lo único que elige la
--  persona; el horario se deduce de ella, no se guarda: un horario
--  guardado se queda viejo en cuanto cambia la frecuencia, y entonces
--  hay dos verdades.
--
--  Las ideas SÍ se guardan, porque las genera la IA y cuestan dinero:
--  regenerarlas en cada visita sería pagar dos veces por lo mismo y
--  además cambiarían solas debajo de quien las está usando.
-- =============================================================

create table if not exists public.sistema_contenido (
  launch_id uuid primary key references public.launches(id) on delete cascade,
  owner_id  uuid not null references auth.users(id) on delete cascade,

  -- Publicaciones por semana. Tres, cinco o siete.
  frecuencia smallint not null default 3 check (frecuencia in (3, 5, 7)),

  -- Las ideas de la semana, tal y como salieron. Se guarda el bloque
  -- entero y no una fila por idea: se generan y se reemplazan juntas,
  -- nunca de una en una.
  ideas jsonb not null default '[]'::jsonb,
  ideas_generadas_en timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sistema_contenido enable row level security;

drop policy if exists "Cada uno ve su sistema" on public.sistema_contenido;
create policy "Cada uno ve su sistema"
  on public.sistema_contenido for select
  to authenticated using (auth.uid() = owner_id);

drop policy if exists "Cada uno escribe su sistema" on public.sistema_contenido;
create policy "Cada uno escribe su sistema"
  on public.sistema_contenido for insert
  to authenticated with check (auth.uid() = owner_id);

drop policy if exists "Cada uno edita su sistema" on public.sistema_contenido;
create policy "Cada uno edita su sistema"
  on public.sistema_contenido for update
  to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
