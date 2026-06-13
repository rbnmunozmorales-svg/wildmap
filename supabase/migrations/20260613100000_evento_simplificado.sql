-- WildsLaunch — Simplificación del evento
--
-- Cambios:
--   1. event_duration_days restringido a 1, 2 o 3 (eliminamos
--      eventos largos de 7+ días — la metodología "El Método" solo
--      cubre 1, 2 o 3 días).
--   2. event_format DEPRECADO. Antes tenía 6 valores
--      (taller_live, masterclass, reto, webinar, workshop,
--      sesion_live). Ya no se usa — el "formato" pasa a ser
--      sólo la duración. Eliminamos el check constraint pero
--      dejamos la columna por compat (no se escribe).
--   3. event_transformation + event_why_attend SE MUEVEN al
--      bloque de Calentamiento (nuevas columnas
--      calentamiento_transformation, calentamiento_why_now).
--      Backfill copia los datos. Columnas viejas se quedan
--      (read-only) por seguridad de rollback.

-- ─── 1. event_duration_days ∈ {1, 2, 3} ──────────────────────────
alter table public.launches drop constraint if exists launches_event_duration_days_check;
alter table public.launches
  add constraint launches_event_duration_days_check
  check (event_duration_days is null or event_duration_days in (1, 2, 3));

-- Para filas existentes con duración rara, normalizamos a 3 días
update public.launches
   set event_duration_days = 3
 where event_duration_days is not null
   and event_duration_days not in (1, 2, 3);

-- ─── 2. event_format DEPRECADO — drop del check ──────────────────
alter table public.launches drop constraint if exists launches_event_format_check;
-- (NO eliminamos la columna; queda como histórico)

-- ─── 3. Nuevos campos en calentamiento ───────────────────────────
alter table public.launches
  add column if not exists calentamiento_transformation text,
  add column if not exists calentamiento_why_now text;

-- Backfill: lo que estaba en event_* pasa a calentamiento_*
update public.launches
   set calentamiento_transformation = coalesce(calentamiento_transformation, event_transformation),
       calentamiento_why_now        = coalesce(calentamiento_why_now,        event_why_attend);

-- ─── 4. Verificación ─────────────────────────────────────────────
select
  'Evento simplificado OK' as status,
  count(*) as total_launches,
  count(*) filter (where event_duration_days = 1) as one_day,
  count(*) filter (where event_duration_days = 2) as two_days,
  count(*) filter (where event_duration_days = 3) as three_days,
  count(*) filter (where calentamiento_transformation is not null) as with_transform,
  count(*) filter (where calentamiento_why_now is not null) as with_why_now
from public.launches;
