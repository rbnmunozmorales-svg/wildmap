-- =============================================================
--  LA FAMILIA SALVAJE · la ficha que cada uno comparte
--
--  TABLA APARTE, Y NO UNA POLITICA NUEVA SOBRE `profiles`.
--  En profiles viven el email, el estado de suscripcion, el id de
--  pago y el motivo de baja. Abrir esa tabla al resto de alumnos
--  filtraria los datos de facturacion de unos a otros. Aqui solo
--  entra lo que se comparte a proposito.
--
--  Lo que ya sabe el sistema NO se pide: el nombre del evento, su
--  tematica, la fecha del proximo lanzamiento y la promesa salen de
--  `launches` y `ofertas`. Pedirlo otra vez seria hacerle escribir
--  dos veces lo mismo y acabar con dos versiones distintas.
-- =============================================================

create table if not exists public.fichas_salvajes (
  id uuid primary key references auth.users(id) on delete cascade,

  nombre     text,
  foto_url   text,
  ciudad     text,
  instagram  text,
  youtube    text,
  telefono   text,

  -- Dia y mes, SIN año. Se felicita igual, y nombre + telefono +
  -- fecha completa de nacimiento es material de suplantacion.
  cumple_dia smallint check (cumple_dia between 1 and 31),
  cumple_mes smallint check (cumple_mes between 1 and 12),

  -- Cada uno decide que enseña. El telefono va apagado por defecto:
  -- que compartirlo sea una decision, no un descuido.
  mostrar_telefono boolean not null default false,
  mostrar_cumple   boolean not null default true,

  -- Estar en el listado tambien se elige.
  visible boolean not null default true,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.fichas_salvajes enable row level security;

-- Todo salvaje autenticado ve las fichas visibles de los demas.
drop policy if exists "La familia ve las fichas" on public.fichas_salvajes;
create policy "La familia ve las fichas"
  on public.fichas_salvajes for select
  to authenticated
  using (visible or auth.uid() = id);

-- Pero cada uno solo escribe la suya.
drop policy if exists "Cada uno escribe la suya" on public.fichas_salvajes;
create policy "Cada uno escribe la suya"
  on public.fichas_salvajes for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Cada uno edita la suya" on public.fichas_salvajes;
create policy "Cada uno edita la suya"
  on public.fichas_salvajes for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

/*
  El telefono y el cumple NO se filtran aqui: RLS trabaja por filas, no
  por columnas, asi que si la fila es visible se ve entera. El filtrado
  va en la vista de abajo, que es la unica que lee la pantalla.
*/
create or replace view public.familia_salvaje
with (security_invoker = true) as
select
  f.id,
  f.nombre,
  f.foto_url,
  f.ciudad,
  f.instagram,
  f.youtube,
  case when f.mostrar_telefono then f.telefono end as telefono,
  case when f.mostrar_cumple then f.cumple_dia end as cumple_dia,
  case when f.mostrar_cumple then f.cumple_mes end as cumple_mes,
  l.name       as evento,
  l.event_date as proximo_lanzamiento,
  o.promesa    as promesa
from public.fichas_salvajes f
left join public.profiles p on p.id = f.id
left join public.launches l on l.id = p.active_launch_id
left join public.ofertas  o on o.launch_id = l.id
where f.visible;
