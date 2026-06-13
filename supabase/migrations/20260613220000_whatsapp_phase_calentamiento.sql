-- WildsLaunch — Permitir fase 'calentamiento' en whatsapp_messages
--
-- El constraint original solo aceptaba pre_evento/evento/carrito/cierre.
-- La fase 'calentamiento' (7 encuestas WhatsApp en la semana antes del
-- evento) se introdujo después pero el check no se actualizó.
-- Por eso el bootstrap fallaba silenciosamente con:
--   new row for relation "whatsapp_messages" violates check constraint
--   "whatsapp_messages_phase_check"

alter table public.whatsapp_messages drop constraint if exists whatsapp_messages_phase_check;
alter table public.whatsapp_messages
  add constraint whatsapp_messages_phase_check
  check (phase in ('calentamiento', 'pre_evento', 'evento', 'carrito', 'cierre'));
