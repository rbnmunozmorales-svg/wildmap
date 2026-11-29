-- =============================================================
--  LOS DIRECTOS · uno por semana, los sube Rubén, los ve la familia
--
--  Dos tablas y no una: quién puede publicar es una decisión aparte
--  de qué se publica.
--
--  `admins` en vez de un id escrito a mano en el código. Un id
--  incrustado obliga a tocar el código y desplegar para dar acceso a
--  otra persona, y ese es justo el tipo de atajo que se paga durante
--  años. Con la tabla, dar acceso es una fila.
-- =============================================================

create table if not exists public.admins (
  id uuid primary key references auth.users(id) on delete cascade,
  creado_en timestamptz not null default now()
);

alter table public.admins enable row level security;

-- Nadie lee ni escribe esta tabla desde la aplicación. Solo la
-- consulta la función de abajo, que corre con permisos propios.
drop policy if exists "Nadie toca admins" on public.admins;

create or replace function public.es_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.admins where id = auth.uid())
$$;

-- -------------------------------------------------------------

create table if not exists public.directos (
  id uuid primary key default gen_random_uuid(),

  titulo text not null,
  fecha date not null,

  -- El id del vídeo de YouTube, no la URL entera. Así la pantalla
  -- decide cómo incrustarlo y no depende del formato del enlace que
  -- se pegó ese día.
  youtube text,

  -- De qué se habló. Sirve para buscarlo meses después, que es
  -- cuando de verdad se usan los directos.
  resumen text,

  publicado boolean not null default true,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists directos_por_fecha on public.directos (fecha desc);

alter table public.directos enable row level security;

-- Toda la familia los ve.
drop policy if exists "La familia ve los directos" on public.directos;
create policy "La familia ve los directos"
  on public.directos for select
  to authenticated
  using (publicado or public.es_admin());

-- Solo quien esté en admins los sube, edita y borra.
drop policy if exists "Solo un admin publica" on public.directos;
create policy "Solo un admin publica"
  on public.directos for insert
  to authenticated
  with check (public.es_admin());

drop policy if exists "Solo un admin edita" on public.directos;
create policy "Solo un admin edita"
  on public.directos for update
  to authenticated
  using (public.es_admin())
  with check (public.es_admin());

drop policy if exists "Solo un admin borra" on public.directos;
create policy "Solo un admin borra"
  on public.directos for delete
  to authenticated
  using (public.es_admin());
