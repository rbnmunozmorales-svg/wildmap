-- LA ACADEMIA DEL INTENSIVO SALVAJE · el progreso de cada persona.
--
-- ADITIVA Y SEGURA: solo crea una tabla nueva. No toca ninguna tabla,
-- función ni política existente, así que a los clientes de 11.10K no les
-- cambia nada.
--
-- La academia es el simulador de Rubén servido tal cual. El simulador
-- guardaba todo en el navegador con claves `is-…` (vistas, terminados,
-- retos, respuestas del formulario «Antes de entrar», wins, la última
-- pantalla…). Aquí cada una de esas claves es una fila, por persona:
--
--   · Una fila por clave y no un único bloque: si dos pestañas guardan a
--     la vez cosas distintas, ninguna pisa a la otra.
--   · El valor se guarda tal cual lo escribe el simulador (texto JSON).
--     Así, cuando Rubén añade una pantalla nueva con su propia clave, se
--     guarda sola sin tocar la base de datos.
--   · Sin política de borrado: desde la academia nunca se borra nada.

create table if not exists public.intensivo_estado (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  clave text not null,
  valor text not null,
  actualizado_en timestamptz not null default now(),
  primary key (usuario_id, clave),
  constraint intensivo_estado_clave_valida check (clave ~ '^is-[a-z0-9-]{1,60}$'),
  constraint intensivo_estado_valor_tope check (length(valor) <= 400000)
);

alter table public.intensivo_estado enable row level security;

drop policy if exists "Cada uno ve su progreso" on public.intensivo_estado;
create policy "Cada uno ve su progreso" on public.intensivo_estado
  for select using (auth.uid() = usuario_id);

drop policy if exists "Cada uno guarda su progreso" on public.intensivo_estado;
create policy "Cada uno guarda su progreso" on public.intensivo_estado
  for insert with check (auth.uid() = usuario_id);

drop policy if exists "Cada uno actualiza su progreso" on public.intensivo_estado;
create policy "Cada uno actualiza su progreso" on public.intensivo_estado
  for update using (auth.uid() = usuario_id) with check (auth.uid() = usuario_id);

-- Rubén puede leer el progreso de todos (formulario de compra, retos…)
-- para acompañarles. Solo leer.
drop policy if exists "El admin lee el progreso" on public.intensivo_estado;
create policy "El admin lee el progreso" on public.intensivo_estado
  for select using (public.es_admin());
