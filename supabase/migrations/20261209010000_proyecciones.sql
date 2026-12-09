-- =============================================================
--  LA PROYECCIÓN DEL LANZAMIENTO (calculadora de inversión)
--
--  Una fila por lanzamiento. Guarda lo que la persona mete en el último
--  paso del asistente de "crear lanzamiento": su objetivo, su ticket y
--  los seis ratios del embudo. De ahí sale la estimación de inversión.
--
--  TABLA NUEVA Y AISLADA — NO TOCA NADA EXISTENTE.
--  No modifica `launches`, `profiles`, `ofertas` ni ninguna fila de
--  ningún cliente. Es aditiva: el día que se aplique, lo que ya hay sigue
--  exactamente igual. Mientras no se aplique en producción, el asistente
--  simplemente no persiste la proyección; todo lo demás funciona.
-- =============================================================

create table if not exists public.proyecciones (
  id uuid primary key default gen_random_uuid(),
  owner_id  uuid not null references auth.users(id) on delete cascade,
  launch_id uuid not null unique references public.launches(id) on delete cascade,

  -- 'facturacion' = parte del objetivo de euros y despeja la inversión.
  -- 'inversion'   = parte del presupuesto y proyecta la facturación.
  modo text not null default 'facturacion'
    check (modo in ('facturacion', 'inversion')),

  -- Lo que la persona fija.
  ticket               numeric not null default 0,  -- precio de venta, €
  objetivo_facturacion numeric,                      -- modo 'facturacion'
  inversion            numeric,                      -- modo 'inversion'

  -- Los seis ratios del embudo. CPL en €, el resto en fracción 0-1.
  cpl                     numeric not null default 7,
  pct_asistencia          numeric not null default 0.20,
  pct_retencion           numeric not null default 0.80,
  pct_agendadas           numeric not null default 0.30,
  pct_asistencia_llamada  numeric not null default 0.80,
  pct_cierre              numeric not null default 0.48,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.proyecciones enable row level security;

drop policy if exists "Cada uno ve la suya" on public.proyecciones;
create policy "Cada uno ve la suya" on public.proyecciones for select
  to authenticated using (auth.uid() = owner_id or public.es_admin());

drop policy if exists "Cada uno crea la suya" on public.proyecciones;
create policy "Cada uno crea la suya" on public.proyecciones for insert
  to authenticated with check (auth.uid() = owner_id);

drop policy if exists "Cada uno cambia la suya" on public.proyecciones;
create policy "Cada uno cambia la suya" on public.proyecciones for update
  to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Cada uno borra la suya" on public.proyecciones;
create policy "Cada uno borra la suya" on public.proyecciones for delete
  to authenticated using (auth.uid() = owner_id);
