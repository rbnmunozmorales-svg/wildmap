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
    -- EL NOMBRE DE SU EVENTO, no el de su lanzamiento.
    -- Aquí ponía l.name, que en casi todos vale "Mi primer
    -- lanzamiento", el nombre que WildMap pone de fábrica. Catorce
    -- fichas enseñando lo mismo no dicen nada de nadie. El nombre de
    -- verdad lo escribe cada uno en Tu evento, y vive en event_name.
    -- Si todavía no lo ha puesto, no sale nada en vez de salir un
    -- nombre que no es suyo.
    COALESCE(NULLIF(l.event_name, ''), NULLIF(pr.nombre_evento, '')) AS evento,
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
     LEFT JOIN presentaciones pr ON pr.launch_id = l.id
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