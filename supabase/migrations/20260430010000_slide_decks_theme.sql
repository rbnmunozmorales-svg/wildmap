-- 2026-04-30 — V6 sistema de temas visuales (paso 2/6)
--
-- Añade `theme_id` a `slide_decks` para que cada deck recuerde qué
-- tema visual eligió el usuario (Elegante Cálido, Dark Luxury, etc.).
--
-- El campo `template` legacy se mantiene por compat con decks
-- existentes — la app prefiere `theme_id` cuando está presente.
-- Eventualmente `template` se eliminará en una migración posterior.
--
-- Sin restricción NOT NULL (decks viejos no lo tienen). El renderer
-- usa el default 'natural_sereno' cuando es null.

ALTER TABLE slide_decks
  ADD COLUMN IF NOT EXISTS theme_id TEXT;

COMMENT ON COLUMN slide_decks.theme_id IS
  'Tema visual del deck. Valores: elegante_calido, dark_luxury, '
  'natural_sereno, minimal_ethereal, bold_pop, corporativo_suave. '
  'NULL = el renderer aplica el default (natural_sereno).';

-- Check constraint para los 6 valores válidos. Permite NULL.
ALTER TABLE slide_decks
  ADD CONSTRAINT slide_decks_theme_id_check
  CHECK (
    theme_id IS NULL OR theme_id = ANY (
      ARRAY[
        'elegante_calido'::text,
        'dark_luxury'::text,
        'natural_sereno'::text,
        'minimal_ethereal'::text,
        'bold_pop'::text,
        'corporativo_suave'::text
      ]
    )
  );
