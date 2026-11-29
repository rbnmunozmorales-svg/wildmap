-- =============================================================
--  LA FAMILIA SALVAJE · progreso y facturacion
--
--  Ruben lo quiere gamificado: que se vean entre todos, se inspiren y
--  compitan por acciones y por facturacion.
--
--  UNA DECISION DE DISEÑO QUE IMPORTA: en el ranking aparecen TODOS,
--  pero solo enseña cifra quien ya ha facturado. A quien esta en cero
--  se le pinta "empezando", no un 0 EUR. La competicion sigue viva y
--  nadie queda etiquetado publicamente como un cero, que es la forma
--  mas rapida de que alguien deje de entrar.
--
--  La facturacion sale de launch_results, que es donde el alumno mete
--  sus numeros. No se pide dos veces.
-- =============================================================

drop view if exists public.familia_salvaje;

create view public.familia_salvaje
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
  f.modulo_actual,
  f.modulos_totales,
  -- El porcentaje se calcula aqui para que todos lo vean igual y no
  -- dependa de como redondee cada pantalla.
  case
    when coalesce(f.modulos_totales, 0) > 0
    then round(100.0 * coalesce(f.modulo_actual, 0) / f.modulos_totales)
  end as porcentaje,
  l.name       as evento,
  l.event_date as proximo_lanzamiento,
  o.promesa    as promesa,
  -- Solo lo COBRADO y confirmado. Los lanzamientos sin cerrar no
  -- cuentan: null significa "no lo sabemos" y no se suma como cero.
  (
    select sum(r.facturacion)
    from public.launch_results r
    where r.owner_id = f.id and r.facturacion is not null
  ) as facturado
from public.fichas_salvajes f
left join public.profiles p on p.id = f.id
left join public.launches l on l.id = p.active_launch_id
left join public.ofertas  o on o.launch_id = l.id
where f.visible;
