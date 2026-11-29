-- =============================================================
--  LA FAMILIA SALVAJE · los numeros de cada uno, cada 15 dias
--
--  Ruben quiere crear el habito de meter los numeros cada quince
--  dias y que cada salvaje VEA su curva. Ver la curva es lo que
--  sostiene el habito: un numero suelto no dice nada, la linea si.
--
--  UNA FILA POR FECHA, no un contador que se pisa. Guardar solo el
--  ultimo numero seria mas simple y no habria grafica nunca. El
--  historico es el producto, no un extra.
--
--  `unique (salvaje_id, fecha)` con upsert: meter los numeros dos
--  veces el mismo dia corrige el dato de ese dia en vez de crear dos
--  puntos pegados que ensucian la linea.
-- =============================================================

create table if not exists public.metricas_salvajes (
  id uuid primary key default gen_random_uuid(),
  salvaje_id uuid not null references auth.users(id) on delete cascade,

  fecha date not null default current_date,

  -- Nulos permitidos: quien no tiene YouTube deja ese lado vacio y
  -- su linea de Instagram sigue dibujandose. `null` es "no lo
  -- sabemos", jamas un cero.
  seguidores_ig   integer check (seguidores_ig   >= 0),
  suscriptores_yt integer check (suscriptores_yt >= 0),

  created_at timestamptz not null default now(),

  unique (salvaje_id, fecha)
);

create index if not exists metricas_salvajes_por_persona
  on public.metricas_salvajes (salvaje_id, fecha);

alter table public.metricas_salvajes enable row level security;

-- Los numeros crudos son de cada uno. Lo que ve la familia es el
-- ULTIMO dato, y eso sale por la vista, que no pasa por RLS.
drop policy if exists "Cada uno ve sus metricas" on public.metricas_salvajes;
create policy "Cada uno ve sus metricas"
  on public.metricas_salvajes for select
  to authenticated
  using (auth.uid() = salvaje_id);

drop policy if exists "Cada uno escribe sus metricas" on public.metricas_salvajes;
create policy "Cada uno escribe sus metricas"
  on public.metricas_salvajes for insert
  to authenticated
  with check (auth.uid() = salvaje_id);

drop policy if exists "Cada uno corrige sus metricas" on public.metricas_salvajes;
create policy "Cada uno corrige sus metricas"
  on public.metricas_salvajes for update
  to authenticated
  using (auth.uid() = salvaje_id)
  with check (auth.uid() = salvaje_id);

drop policy if exists "Cada uno borra sus metricas" on public.metricas_salvajes;
create policy "Cada uno borra sus metricas"
  on public.metricas_salvajes for delete
  to authenticated
  using (auth.uid() = salvaje_id);

-- -------------------------------------------------------------
--  La vista suma los ultimos numeros de cada uno.
--
--  `distinct on` es la forma barata en Postgres de decir "la fila
--  mas reciente de cada persona". Se usa una sola vez y sirve para
--  las dos redes.
-- -------------------------------------------------------------
drop view if exists public.familia_salvaje;

create view public.familia_salvaje
with (security_invoker = false) as
select
  f.id,
  f.nombre,
  f.foto_url,
  f.ciudad,
  f.instagram,
  f.youtube,
  case when f.mostrar_telefono then f.telefono end as telefono,
  case when f.mostrar_cumple   then f.cumple_dia end as cumple_dia,
  case when f.mostrar_cumple   then f.cumple_mes end as cumple_mes,
  f.modulo_actual,
  f.modulos_totales,
  case
    when coalesce(f.modulos_totales, 0) > 0
    then round(100.0 * coalesce(f.modulo_actual, 0) / f.modulos_totales)
  end as porcentaje,
  f.testimonio,
  l.name       as evento,
  l.event_date as proximo_lanzamiento,
  o.promesa    as promesa,
  (
    select sum(r.facturacion)
    from public.launch_results r
    where r.owner_id = f.id and r.facturacion is not null
  ) as facturado,
  (
    select count(*)
    from public.launch_results r
    where r.owner_id = f.id
  ) as lanzamientos,
  m.seguidores_ig,
  m.suscriptores_yt
from public.fichas_salvajes f
left join public.profiles p on p.id = f.id
left join public.launches l on l.id = p.active_launch_id
left join public.ofertas  o on o.launch_id = l.id
left join lateral (
  select seguidores_ig, suscriptores_yt
  from public.metricas_salvajes
  where salvaje_id = f.id
  order by fecha desc
  limit 1
) m on true
where f.visible;

revoke all on public.familia_salvaje from public, anon;
grant select on public.familia_salvaje to authenticated;
