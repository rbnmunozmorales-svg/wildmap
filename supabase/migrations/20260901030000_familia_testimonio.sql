-- =============================================================
--  La ficha, servible como CASO DE EXITO.
--
--  Ruben quiere que lo de la familia valga tambien como prueba
--  social. Para eso a la ficha solo le faltaba una cosa: SU FRASE.
--
--  Todo lo demas ya lo tiene y no hace falta pedirlo otra vez: la
--  foto, el nombre, a quien ayuda (su promesa), su evento y lo que ha
--  facturado. Con la frase, una ficha ES una tarjeta de caso de exito
--  sin escribir nada aparte.
-- =============================================================

alter table public.fichas_salvajes
  add column if not exists testimonio text;

drop view if exists public.familia_salvaje;

create view public.familia_salvaje
with (security_invoker = true) as
select
  f.id, f.nombre, f.foto_url, f.ciudad, f.instagram, f.youtube,
  case when f.mostrar_telefono then f.telefono end as telefono,
  case when f.mostrar_cumple then f.cumple_dia end as cumple_dia,
  case when f.mostrar_cumple then f.cumple_mes end as cumple_mes,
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
  ) as facturado
from public.fichas_salvajes f
left join public.profiles p on p.id = f.id
left join public.launches l on l.id = p.active_launch_id
left join public.ofertas  o on o.launch_id = l.id
where f.visible;
