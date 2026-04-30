-- 2026-04-30 — V5 layouts del editor de slides
--
-- El constraint `slides_layout_check` solo permitía los 5 layouts
-- originales. Añadimos 4 nuevos (V5):
--   · quote        — frase potente / cita
--   · compare      — antes vs después
--   · question     — pregunta retórica
--   · module_intro — introducción de módulo
--
-- Sin esto, INSERT/UPDATE con los nuevos valores fallan con:
--   "new row for relation 'slides' violates check constraint
--    'slides_layout_check'"

ALTER TABLE slides DROP CONSTRAINT IF EXISTS slides_layout_check;

ALTER TABLE slides
  ADD CONSTRAINT slides_layout_check
  CHECK (
    layout = ANY (
      ARRAY[
        'hero_image_side'::text,
        'text_only'::text,
        'image_full_overlay'::text,
        'image_inline'::text,
        'data_metrics'::text,
        'quote'::text,
        'compare'::text,
        'question'::text,
        'module_intro'::text
      ]
    )
  );
