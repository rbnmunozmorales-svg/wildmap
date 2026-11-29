-- =============================================================
--  EL CIERRE DE UN MÓDULO · lo declara la persona, no lo adivina el
--  sistema
--
--  Hasta ahora un módulo se cerraba solo cuando ciertos campos de la
--  base de datos estaban llenos. Era listo y era invisible: Rubén
--  terminó Marca, su punto no avanzó, y nada en pantalla le dijo por
--  qué. Un sistema que te bloquea sin explicarte la razón no es
--  exigente, es opaco.
--
--  Ahora cierra un checklist de tres casillas que la persona ve y
--  marca. Sí, se puede marcar sin haberlo hecho. También se puede
--  mentir en un diario: el programa va de responsabilidad, y el que se
--  engaña se queda sin sus diez mil euros, no sin una casilla.
-- =============================================================

create table if not exists public.cierres_modulo (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  launch_id uuid not null references public.launches(id) on delete cascade,

  -- El número del bloque, del 1 al 11.
  bloque smallint not null check (bloque between 1 and 11),

  visto      boolean not null default false,
  hecho      boolean not null default false,
  sin_dudas  boolean not null default false,

  updated_at timestamptz not null default now(),
  unique (launch_id, bloque)
);

alter table public.cierres_modulo enable row level security;

drop policy if exists "Cada uno ve sus cierres" on public.cierres_modulo;
create policy "Cada uno ve sus cierres" on public.cierres_modulo for select
  to authenticated using (auth.uid() = owner_id or public.es_admin());

drop policy if exists "Cada uno marca los suyos" on public.cierres_modulo;
create policy "Cada uno marca los suyos" on public.cierres_modulo for insert
  to authenticated with check (auth.uid() = owner_id);

drop policy if exists "Cada uno cambia los suyos" on public.cierres_modulo;
create policy "Cada uno cambia los suyos" on public.cierres_modulo for update
  to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- -------------------------------------------------------------
--  LAS DUDAS · van directas a Rubén
-- -------------------------------------------------------------
create table if not exists public.dudas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  launch_id uuid references public.launches(id) on delete set null,

  bloque smallint check (bloque between 1 and 11),
  texto text not null,

  -- Se marca cuando Rubén la contesta. No se borra: el histórico de
  -- dudas dice dónde se atasca la gente, y eso vale para mejorar el
  -- módulo, no solo para responder a una persona.
  respondida boolean not null default false,
  respondida_en timestamptz,

  created_at timestamptz not null default now()
);

create index if not exists dudas_pendientes on public.dudas (respondida, created_at desc);

alter table public.dudas enable row level security;

drop policy if exists "Cada uno ve sus dudas" on public.dudas;
create policy "Cada uno ve sus dudas" on public.dudas for select
  to authenticated using (auth.uid() = owner_id or public.es_admin());

drop policy if exists "Cada uno pregunta" on public.dudas;
create policy "Cada uno pregunta" on public.dudas for insert
  to authenticated with check (auth.uid() = owner_id);

drop policy if exists "Solo un admin las cierra" on public.dudas;
create policy "Solo un admin las cierra" on public.dudas for update
  to authenticated using (public.es_admin()) with check (public.es_admin());
