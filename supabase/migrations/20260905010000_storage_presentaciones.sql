-- =============================================================
--  LAS IMÁGENES DE LA PRESENTACIÓN, cada una en su carpeta
--
--  La regla que ya protegía `fichas-salvajes/` se extiende a
--  `presentaciones/`: dentro de esa carpeta, la siguiente tiene que
--  ser la de quien sube. Sin esto, cualquier usuario con sesión podía
--  sobrescribir la foto de la historia de otro conociendo su ruta.
--
--  El resto del bucket (`slides/`, `logos/`, `creator-photos/`) sigue
--  igual: esas rutas van por lanzamiento y por mazo, no por usuario, y
--  cerrarlas a ciegas rompería las funciones que hoy suben imágenes.
-- =============================================================

create or replace function public.es_mi_carpeta_de_ficha(ruta text)
returns boolean
language sql
immutable
as $$
  select case (storage.foldername(ruta))[1]
    when 'fichas-salvajes' then (storage.foldername(ruta))[2] = auth.uid()::text
    when 'presentaciones'  then (storage.foldername(ruta))[2] = auth.uid()::text
    else true
  end
$$;
