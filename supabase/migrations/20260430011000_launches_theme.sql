-- 2026-04-30 — Mirror del theme_id en launches (V6 paso 2/6)
--
-- Durante el onboarding el deck no existe todavía (se crea en
-- runFullGeneration). Necesitamos guardar el themeId elegido
-- temporalmente en launches → cuando el deck nace, lo hereda.
--
-- Mismo set de valores válidos que slide_decks.theme_id.

ALTER TABLE launches
  ADD COLUMN IF NOT EXISTS theme_id TEXT;

ALTER TABLE launches
  ADD CONSTRAINT launches_theme_id_check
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
