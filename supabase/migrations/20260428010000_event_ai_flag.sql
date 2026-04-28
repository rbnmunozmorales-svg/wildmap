-- Flag idempotente: marca que la IA ya rellenó la primera vez los campos
-- de contenido del evento (promesa, transformacion, why_attend, takeaways,
-- modules). Evita regenerar y pisar las ediciones manuales del usuario.

alter table public.launches
  add column if not exists event_ai_generated boolean not null default false;

comment on column public.launches.event_ai_generated is
  'True una vez la IA ha rellenado promesa/transformacion/why_attend/takeaways/modules. Evita regenerar y sobrescribir ediciones manuales del usuario.';

select 'event_ai_generated flag ready' as status;
