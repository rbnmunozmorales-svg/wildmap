-- WildsLaunch — Añade columna `carousels` a captacion_v2 + limpia las
-- captaciones existentes para que se regeneren con el nuevo schema
-- (reels con script narrativo, ads con reels+posts separados,
-- carruseles 80/20, calendario en días alternos).

alter table public.captacion_v2
  add column if not exists carousels jsonb;

-- Reset de datos viejos (todavía estamos en desarrollo). La próxima
-- vez que el usuario entre a /mi-lanzamiento/captacion regenerará
-- todo con la nueva estructura.
update public.captacion_v2
  set hooks_pack = null,
      reels = null,
      meta_ads = null,
      carousels = null,
      calendar = null,
      generated_at = null,
      last_block_regenerated = null;
