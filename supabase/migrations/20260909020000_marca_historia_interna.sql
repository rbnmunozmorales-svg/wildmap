-- LAS DOS PANTALLAS NUEVAS DE MARCA.
--
-- Tu historia (los seis pasos del StorySelling) y Marca interna
-- (visión, enemigo común y factor X).
--
-- Van como dos columnas de `brand_identity` y no como dos tablas
-- nuevas: son de la marca del lanzamiento, uno por lanzamiento, y ya
-- hay una fila para eso. Dos tablas más serían dos sitios más donde
-- mirar cada vez que algo no cuadre.
alter table public.brand_identity
  add column if not exists historia jsonb,
  add column if not exists interna jsonb;
