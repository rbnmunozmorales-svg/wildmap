-- WildsLaunch — Evento siempre online
--
-- La modalidad de los eventos siempre es online (decisión de producto
-- jun 2026). Quitamos el selector del UI y dejamos un CHECK
-- constraint que solo permite 'online' o null.

update public.launches
   set event_modality = 'online'
 where event_modality is null
    or event_modality not in ('online');

alter table public.launches drop constraint if exists launches_event_modality_check;
alter table public.launches
  add constraint launches_event_modality_check
  check (event_modality is null or event_modality = 'online');

alter table public.launches
  alter column event_modality set default 'online';
