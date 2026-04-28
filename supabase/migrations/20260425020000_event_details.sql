-- WildsLaunch — Detalles del Evento
-- Amplía launches con campos que la IA usa para construir la landing de
-- captación SIN colarse en conceptos de producto/programa.

alter table public.launches
  add column if not exists event_format text
    check (event_format in (
      'taller_live', 'masterclass', 'reto', 'webinar', 'workshop', 'sesion_live'
    )),
  add column if not exists event_transformation text,
  add column if not exists event_takeaways jsonb default '[]'::jsonb,
  add column if not exists event_why_attend text,
  add column if not exists event_modules jsonb default '[]'::jsonb;

select 'Event details schema ready' as status;
