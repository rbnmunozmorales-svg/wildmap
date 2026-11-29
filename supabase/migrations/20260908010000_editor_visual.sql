-- ─────────────────────────────────────────────────────────────
-- LO QUE SE PUEDE CAMBIAR A OJO EN LA PÁGINA
--
-- No es un lienzo en blanco: son controles sobre la página que
-- ya existe. Un logo en lugar del nombre, una imagen por cada
-- clave, y el tamaño del titular y del logo.
--
-- Ninguna de estas decisiones puede romper la página, que es la
-- diferencia entre esto y un constructor de bloques.
-- ─────────────────────────────────────────────────────────────

alter table public.paginas_captacion
  add column if not exists logo_url text,
  add column if not exists logo_alto smallint,
  add column if not exists titulo_tamano text default 'M'
    check (titulo_tamano in ('S', 'M', 'L')),
  add column if not exists clave_1_img text,
  add column if not exists clave_2_img text,
  add column if not exists clave_3_img text;
