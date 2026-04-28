-- WildsLaunch · Slides — encuadre de imagen estilo Canva
-- ──────────────────────────────────────────────────────────────────────────
-- Cuando el usuario hace doble click en la imagen del slide, entra en modo
-- edición y puede arrastrarla / escalarla dentro de su contenedor para
-- elegir el encuadre. El estado se persiste por slide:
--   · image_scale       — zoom 1.0 (sin zoom) hasta 4.0
--   · image_position_x  — pan horizontal en % (-100..100, 0=centro)
--   · image_position_y  — pan vertical en %   (-100..100, 0=centro)
-- Se aplica como transform: translate(x%, y%) scale(N) sobre el <img>
-- (que tiene object-fit: cover dentro de un contenedor con overflow: hidden).

ALTER TABLE public.slides
  ADD COLUMN IF NOT EXISTS image_scale numeric(4, 2) NOT NULL DEFAULT 1.00
    CHECK (image_scale BETWEEN 1.00 AND 4.00),
  ADD COLUMN IF NOT EXISTS image_position_x numeric(5, 2) NOT NULL DEFAULT 0.00
    CHECK (image_position_x BETWEEN -100.00 AND 100.00),
  ADD COLUMN IF NOT EXISTS image_position_y numeric(5, 2) NOT NULL DEFAULT 0.00
    CHECK (image_position_y BETWEEN -100.00 AND 100.00);

SELECT 'slides image transform ready' AS status;
