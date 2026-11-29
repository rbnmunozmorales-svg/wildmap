-- =============================================================
--  LA VARIACIÓN DEL ÚLTIMO MES, bajo los seguidores
--
--  Un número suelto no dice nada. 9.000 seguidores puede ser un año
--  parado o un mes disparado, y lo que empuja a alguien a moverse es
--  ver el signo delante.
--
--  Se compara la última anotación con la ÚLTIMA ANTERIOR a hace 30
--  días, no con "la de hace justo 30 días", que casi nunca existe:
--  cada uno apunta el día que puede.
--
--  Si no hay ninguna anotación anterior, el resultado es `null` y la
--  ficha no enseña nada. Un cero ahí sería mentira: significaría "no
--  ha crecido", cuando lo cierto es que no lo sabemos todavía.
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
  m.suscriptores_yt,
  case
    when m.seguidores_ig is not null and antes.seguidores_ig is not null
    then m.seguidores_ig - antes.seguidores_ig
  end as ig_mes,
  case
    when m.suscriptores_yt is not null and antes.suscriptores_yt is not null
    then m.suscriptores_yt - antes.suscriptores_yt
  end as yt_mes
from public.fichas_salvajes f
left join public.profiles p on p.id = f.id
left join public.launches l on l.id = p.active_launch_id
left join public.ofertas  o on o.launch_id = l.id
left join lateral (
  select fecha, seguidores_ig, suscriptores_yt
  from public.metricas_salvajes
  where salvaje_id = f.id
  order by fecha desc
  limit 1
) m on true
left join lateral (
  -- La última anotación que quedó por detrás de hace un mes.
  select seguidores_ig, suscriptores_yt
  from public.metricas_salvajes
  where salvaje_id = f.id
    and fecha <= m.fecha - interval '30 days'
  order by fecha desc
  limit 1
) antes on true
where f.visible;

revoke all on public.familia_salvaje from public, anon;
grant select on public.familia_salvaje to authenticated;
