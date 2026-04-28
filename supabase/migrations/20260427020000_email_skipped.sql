-- WildsLaunch · Email · marca leads que entraron tarde
-- ──────────────────────────────────────────────────────────────────────────
-- Cambio de modelo: el envío se programa por FECHA ABSOLUTA (event_date +
-- offset_dias), no por días desde el registro del lead. Si un lead entra
-- DESPUÉS de que un nodo ya tenía scheduled_at en el pasado, ese nodo se
-- marca como `skipped = true` para ese lead y nunca se envía.

ALTER TABLE public.email_metrics
  ADD COLUMN IF NOT EXISTS skipped boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS email_metrics_skipped_idx
  ON public.email_metrics (node_id)
  WHERE skipped = true;

SELECT 'email_metrics.skipped ready' AS status;
