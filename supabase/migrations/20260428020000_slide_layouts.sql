-- WildsLaunch · Slides — layouts variados estilo Gamma
-- ──────────────────────────────────────────────────────────────────────────
-- Cada slide tiene un `layout` que determina cómo se renderiza:
--   · hero_image_side    — texto izq (60%) + imagen dcha (40%)
--   · text_only          — sin imagen, tipografía grande centrada
--   · image_full_overlay — imagen full-bg + overlay oscuro (solo Bienvenida y Cierre)
--   · image_inline       — texto arriba, imagen abajo/inline
--   · data_metrics       — grid de tarjetas con iconos + cifras

ALTER TABLE public.slides
  ADD COLUMN IF NOT EXISTS layout text NOT NULL DEFAULT 'text_only'
  CHECK (layout IN (
    'hero_image_side',
    'text_only',
    'image_full_overlay',
    'image_inline',
    'data_metrics'
  ));

SELECT 'slides.layout ready' AS status;
