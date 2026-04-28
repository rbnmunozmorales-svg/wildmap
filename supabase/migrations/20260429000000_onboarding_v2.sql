-- Migration: Onboarding V2 — campos nuevos para flujo unificado Soñador/Experto
--
-- Añade soporte para:
--  · 3 fotos del creador (close, medium, full) — opcional
--  · Estilo visual de slides preseleccionado (template del wizard)
--  · Hora del evento (separada de event_date) + duración del producto del evento
--  · Propuesta seleccionada por el Soñador (snapshot del nicho/avatar/destino elegido)

alter table public.launches
  add column if not exists creator_photo_close_url text,
  add column if not exists creator_photo_medium_url text,
  add column if not exists creator_photo_full_url text,
  add column if not exists slide_template text
    check (slide_template in (
      'minimalist_light', 'dark_accent', 'corporate',
      'modern_geometric', 'warm_textured', 'bold_impact'
    )),
  add column if not exists event_time text,
  add column if not exists event_modality text
    check (event_modality in ('presencial', 'online', 'hibrido')),
  add column if not exists event_seats int,
  add column if not exists selected_proposal jsonb;

comment on column public.launches.selected_proposal is
  'Snapshot del nicho/avatar/destino elegido por el Soñador tras el Ikigai. JSON: {nicho, avatar, destino, formato_producto}';
comment on column public.launches.slide_template is
  'Plantilla visual de slides elegida en onboarding — se aplica auto al generar el deck';

select 'Onboarding V2 schema ready' as status;
