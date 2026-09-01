-- =============================================================
--  El modulo por el que va cada salvaje, en su ficha.
--
--  Se guarda aqui y no se deduce en la vista porque las señales que
--  cierran un modulo (avatar relleno, pagina publicada, paleta
--  elegida) se calculan en TypeScript, no en SQL. Lo escribe el propio
--  camino cada vez que se pinta, que es cuando se sabe de verdad.
--
--  Se guarda el modulo y el total, no un porcentaje ya calculado: un
--  numero crudo se puede volver a presentar de otra forma, un
--  porcentaje ya no.
-- =============================================================

alter table public.fichas_salvajes
  add column if not exists modulo_actual smallint,
  add column if not exists modulos_totales smallint;

-- `create or replace` no deja meter columnas en medio, hay que rehacerla.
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
  l.name       as evento,
  l.event_date as proximo_lanzamiento,
  o.promesa    as promesa
from public.fichas_salvajes f
left join public.profiles p on p.id = f.id
left join public.launches l on l.id = p.active_launch_id
left join public.ofertas  o on o.launch_id = l.id
where f.visible;
