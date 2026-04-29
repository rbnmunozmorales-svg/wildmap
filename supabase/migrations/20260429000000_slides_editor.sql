-- 2026-04-29 — Editor in-place de slides (estilo Canva)
--
-- Añade `editor` JSONB a `slides` con overrides de:
--   · bg.color           — color de fondo de la slide entera
--   · title              — { text?, x?, y?, w?, h?, color?, bg?, fontFamily?,
--                            fontSize?, bold?, italic?, underline?, align?, case? }
--   · body               — idem que title
--   · image              — { x?, y?, w?, h? }
--
-- Todos los overrides son OPCIONALES — si no existen, el SlideCanvas
-- usa el layout default (hero_image_side, text_only, etc.). Esto
-- preserva 100% compat con slides existentes y permite migrar
-- progresivamente al nuevo modelo "free-form".

ALTER TABLE slides
  ADD COLUMN IF NOT EXISTS editor JSONB DEFAULT '{}'::jsonb;

COMMENT ON COLUMN slides.editor IS
  'Overrides del editor in-place: posiciones, estilos y texto por elemento. '
  'NULL/empty = usa el layout default. Forma: { bg?, title?, body?, image? }.';
