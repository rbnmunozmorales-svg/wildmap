-- =============================================================
--  GUION OFRENDA · las 21 preguntas de la llamada de venta
--
--  El metodo es de Ruben y es el mismo para todos. Lo que cambia de
--  un alumno a otro son SUS respuestas: como formula cada pregunta
--  con las palabras de su cliente.
--
--  Por eso se guarda un solo jsonb con las notas por pregunta, en vez
--  de 21 columnas. Las preguntas viven en el codigo, no en la base:
--  si Ruben afina una, se afina para todos sin migracion.
-- =============================================================

create table if not exists public.guiones_ofrenda (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  launch_id uuid not null references public.launches(id) on delete cascade,

  -- { "O1": "...", "O2": "...", ... } una clave por pregunta
  notas jsonb not null default '{}'::jsonb,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (launch_id)
);

alter table public.guiones_ofrenda enable row level security;

drop policy if exists "Owner lee su guion" on public.guiones_ofrenda;
create policy "Owner lee su guion"
  on public.guiones_ofrenda for select
  using (auth.uid() = owner_id);

drop policy if exists "Owner crea su guion" on public.guiones_ofrenda;
create policy "Owner crea su guion"
  on public.guiones_ofrenda for insert
  with check (auth.uid() = owner_id);

drop policy if exists "Owner edita su guion" on public.guiones_ofrenda;
create policy "Owner edita su guion"
  on public.guiones_ofrenda for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);
