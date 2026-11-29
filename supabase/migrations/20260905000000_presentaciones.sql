-- =============================================================
--  LA PRESENTACIÓN DEL EVENTO
--
--  Una fila por lanzamiento. El mazo entero vive en una sola columna
--  JSON en vez de en una tabla de diapositivas.
--
--  Podría estar normalizado, con su tabla de diapositivas y su orden.
--  No lo está a propósito: una presentación se lee entera, se guarda
--  entera y se regenera entera. Partirla en filas obliga a coserla en
--  cada lectura y a mantener el orden a mano, y no compra nada.
--
--  El enlace público va por `token` y NO por una política abierta a
--  anónimos: con una política así, cualquiera con la clave pública
--  podría listar todas las presentaciones publicadas. Aquí el anónimo
--  no ve la tabla, solo puede llamar a una función que devuelve UNA
--  presentación si acierta su token entero.
-- =============================================================

create table if not exists public.presentaciones (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  launch_id uuid not null unique references public.launches(id) on delete cascade,

  -- Las cinco respuestas de las que sale todo lo demás.
  nombre_evento text not null default '',
  promesa       text not null default '',
  clave_1       text not null default '',
  clave_2       text not null default '',
  clave_3       text not null default '',

  -- El mazo. Un array de diapositivas, cada una con su título, sus
  -- bloques que se revelan, su nota de presentador y, si toca, su
  -- hueco de imagen y su prompt de mockup.
  diapositivas jsonb not null default '[]'::jsonb,

  -- Para el enlace que se comparte al presentar desde otro sitio.
  token text not null unique default encode(gen_random_bytes(12), 'hex'),
  publica boolean not null default false,

  generada_en timestamptz,
  updated_at  timestamptz not null default now()
);

alter table public.presentaciones enable row level security;

drop policy if exists "Cada uno ve la suya" on public.presentaciones;
create policy "Cada uno ve la suya" on public.presentaciones for select
  to authenticated using (auth.uid() = owner_id or public.es_admin());

drop policy if exists "Cada uno crea la suya" on public.presentaciones;
create policy "Cada uno crea la suya" on public.presentaciones for insert
  to authenticated with check (auth.uid() = owner_id);

drop policy if exists "Cada uno cambia la suya" on public.presentaciones;
create policy "Cada uno cambia la suya" on public.presentaciones for update
  to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Cada uno borra la suya" on public.presentaciones;
create policy "Cada uno borra la suya" on public.presentaciones for delete
  to authenticated using (auth.uid() = owner_id);

-- -------------------------------------------------------------
--  EL ENLACE PÚBLICO
--
--  Devuelve la presentación solo si el token es exacto y está
--  publicada. Sin token no hay nada que listar.
-- -------------------------------------------------------------
create or replace function public.presentacion_publica(p_token text)
returns table (
  nombre_evento text,
  promesa text,
  diapositivas jsonb
)
language sql
security definer
set search_path = public
as $$
  select p.nombre_evento, p.promesa, p.diapositivas
  from public.presentaciones p
  where p.token = p_token and p.publica = true
  limit 1;
$$;

revoke all on function public.presentacion_publica(text) from public;
grant execute on function public.presentacion_publica(text) to anon, authenticated;
