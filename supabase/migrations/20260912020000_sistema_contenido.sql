-- SU FRECUENCIA DE PUBLICACIÓN.
--
-- Cuántas piezas a la semana en Instagram y en YouTube, y en qué días.
-- Va en `brand_identity` porque es una decisión de marca y no de un
-- lanzamiento: la frecuencia sigue siendo la misma el mes que no lanza.
alter table public.brand_identity
  add column if not exists contenido jsonb;
