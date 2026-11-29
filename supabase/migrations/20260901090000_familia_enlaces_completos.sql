-- =============================================================
--  LOS ENLACES PASAN A SER URLS COMPLETAS
--
--  Antes se guardaba el usuario suelto ("emprendimientosalvaje") y la
--  tarjeta reconstruia el enlace. Ahora se pega y se guarda la URL
--  entera, porque reconstruirla fallaba con los canales de YouTube
--  que no llevan arroba y mandaba a la gente a una pagina que no
--  existe.
--
--  Esto sube las filas que ya estaban escritas al formato nuevo,
--  usando EXACTAMENTE la misma regla que aplicaba la tarjeta vieja.
--  No se inventa nada: se escribe el enlace que ya se estaba
--  generando al vuelo.
-- =============================================================

update public.fichas_salvajes
set instagram = 'https://instagram.com/' || ltrim(instagram, '@')
where instagram is not null
  and instagram !~* '^https?://';

update public.fichas_salvajes
set youtube = 'https://youtube.com/@' || ltrim(youtube, '@')
where youtube is not null
  and youtube !~* '^https?://';
