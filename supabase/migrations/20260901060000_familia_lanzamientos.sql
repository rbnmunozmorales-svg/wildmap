-- =============================================================
--  LA FAMILIA SALVAJE · el puesto se gana por tres cosas
--
--  Ruben fija el orden del ranking, y es este:
--
--    1. Dinero facturado
--    2. Lanzamientos realizados
--    3. Porcentaje de avance
--
--  El segundo criterio no existia, asi que se añade aqui.
--
--  Un lanzamiento cuenta como REALIZADO cuando tiene una fila en
--  `launch_results`, que es donde el alumno mete los numeros despues
--  del evento. No se cuentan las filas de `launches`: ahi hay
--  lanzamientos planificados, a medias y abandonados, y contarlos
--  premiaria a quien mas empieza en vez de a quien mas termina.
-- =============================================================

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
  -- Aqui SI se cuenta desde cero: no haber lanzado nunca es un dato
  -- que sabemos, no un dato que falta. Por eso `count`, que devuelve
  -- 0, y no `sum`, que devolveria null.
  (
    select count(*)
    from public.launch_results r
    where r.owner_id = f.id
  ) as lanzamientos
from public.fichas_salvajes f
left join public.profiles p on p.id = f.id
left join public.launches l on l.id = p.active_launch_id
left join public.ofertas  o on o.launch_id = l.id
where f.visible;

revoke all on public.familia_salvaje from public, anon;
grant select on public.familia_salvaje to authenticated;
