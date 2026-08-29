-- =============================================================
--  MARCA · el brand book del bloque 4
--
--  Tres piezas, y las tres importan por separado:
--
--  respuestas  lo que el alumno contesto (8 preguntas). Se guarda para
--              poder regenerar sin volver a teclearlo todo.
--  brandbook   lo que propuso la IA. Son OPCIONES, no decisiones.
--  elecciones  lo que el alumno ELIGIO. Esto es su marca.
--
--  La separacion es el punto entero de la pantalla: la IA da opciones,
--  la persona decide, y lo que manda es la decision. Sin ella el
--  alumno se queda con 15 colores y 5 factores X, que es justo la
--  falta de claridad que veniamos a resolver.
--
--  Las columnas colors/fonts existentes NO se tocan: las leen las
--  paginas publicas y las landings.
-- =============================================================

alter table public.brand_identity
  add column if not exists respuestas jsonb,
  add column if not exists brandbook  jsonb,
  add column if not exists elecciones jsonb;
