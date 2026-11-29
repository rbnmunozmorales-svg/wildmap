-- LA PÁGINA DE CAPTACIÓN, DENTRO DE LA FICHA DE CADA SALVAJE.
--
-- Al abrir una ficha en Los Salvajes se ve una miniatura de la página
-- de registro de esa persona. Ver lo que han publicado los demás es lo
-- que más empuja a publicar la tuya.
--
-- Solo viaja el `slug`, y solo si la página está PUBLICADA. Ni el
-- borrador, ni los datos legales, ni el píxel, ni nada más de
-- `paginas_captacion`, cuya política sigue siendo "cada uno ve la
-- suya". La vista `familia_salvaje` ya cruza tablas ajenas de la misma
-- forma para la promesa, así que este es el sitio donde vive esa
-- decisión, en uno solo.
--
-- ⛔ La columna nueva va LA ÚLTIMA. `create or replace view` no deja
-- renombrar ni reordenar las que ya existen: meterla en medio devuelve
-- el error 42P16 y la vista se queda como estaba.

create or replace view public.familia_salvaje as
 SELECT f.id,
    f.nombre,
    f.foto_url,
    f.ciudad,
    f.instagram,
    f.youtube,
        CASE
            WHEN f.mostrar_telefono THEN f.telefono
            ELSE NULL::text
        END AS telefono,
        CASE
            WHEN f.mostrar_cumple THEN f.cumple_dia
            ELSE NULL::smallint
        END AS cumple_dia,
        CASE
            WHEN f.mostrar_cumple THEN f.cumple_mes
            ELSE NULL::smallint
        END AS cumple_mes,
    f.modulo_actual,
    f.modulos_totales,
        CASE
            WHEN COALESCE(f.modulos_totales::integer, 0) > 0 THEN round(100.0 * COALESCE(f.modulo_actual::integer, 0)::numeric / f.modulos_totales::numeric)
            ELSE NULL::numeric
        END AS porcentaje,
    f.frase_favorita,
    f.cambio,
    l.name AS evento,
    l.event_date AS proximo_lanzamiento,
    o.promesa,
    ( SELECT sum(r.facturacion) AS sum
           FROM launch_results r
          WHERE r.owner_id = f.id AND r.facturacion IS NOT NULL) AS facturado,
    ( SELECT count(*) AS count
           FROM launch_results r
          WHERE r.owner_id = f.id) AS lanzamientos,
    m.seguidores_ig,
    m.suscriptores_yt,
        CASE
            WHEN m.seguidores_ig IS NOT NULL AND antes.seguidores_ig IS NOT NULL THEN m.seguidores_ig - antes.seguidores_ig
            ELSE NULL::integer
        END AS ig_mes,
        CASE
            WHEN m.suscriptores_yt IS NOT NULL AND antes.suscriptores_yt IS NOT NULL THEN m.suscriptores_yt - antes.suscriptores_yt
            ELSE NULL::integer
        END AS yt_mes,
    f.mision,
    pag.slug AS pagina
   FROM fichas_salvajes f
     LEFT JOIN profiles p ON p.id = f.id
     LEFT JOIN launches l ON l.id = p.active_launch_id
     LEFT JOIN ofertas o ON o.launch_id = l.id
     LEFT JOIN LATERAL ( SELECT pc.slug
           FROM paginas_captacion pc
          WHERE pc.launch_id = l.id AND pc.publicada AND pc.slug IS NOT NULL
          LIMIT 1) pag ON true
     LEFT JOIN LATERAL ( SELECT metricas_salvajes.fecha,
            metricas_salvajes.seguidores_ig,
            metricas_salvajes.suscriptores_yt
           FROM metricas_salvajes
          WHERE metricas_salvajes.salvaje_id = f.id
          ORDER BY metricas_salvajes.fecha DESC
         LIMIT 1) m ON true
     LEFT JOIN LATERAL ( SELECT metricas_salvajes.seguidores_ig,
            metricas_salvajes.suscriptores_yt
           FROM metricas_salvajes
          WHERE metricas_salvajes.salvaje_id = f.id AND metricas_salvajes.fecha <= (m.fecha - '30 days'::interval)
          ORDER BY metricas_salvajes.fecha DESC
         LIMIT 1) antes ON true
  WHERE f.visible;
