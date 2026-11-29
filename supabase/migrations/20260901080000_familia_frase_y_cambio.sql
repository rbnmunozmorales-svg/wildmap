-- =============================================================
--  LA FAMILIA SALVAJE · dos textos, no uno
--
--  Habia un solo campo, "tu frase", que pedia a la vez la frase de
--  la persona y su caso de exito. Ruben lo corta en dos porque son
--  dos cosas distintas y mezcladas no servian para ninguna:
--
--    frase_favorita  quien eres. Personalidad.
--    cambio          que ha cambiado en ti desde que entraste en
--                    11.10K. Esto es lo que vale como prueba.
--
--  `testimonio` se renombra a `cambio` en vez de crear una columna
--  nueva y dejar la vieja muerta: es literalmente el mismo dato con
--  el nombre correcto, y renombrar conserva lo ya escrito.
-- =============================================================

alter table public.fichas_salvajes
  rename column testimonio to cambio;

alter table public.fichas_salvajes
  add column if not exists frase_favorita text;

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
  f.frase_favorita,
  f.cambio,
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
