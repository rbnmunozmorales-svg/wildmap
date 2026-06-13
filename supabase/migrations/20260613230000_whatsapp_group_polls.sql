-- WildsLaunch — Grupo WhatsApp + polls separados
--
-- Pensado para que los copies vayan a un GRUPO o COMUNIDAD (no DM 1-a-1).
-- WhatsApp envía texto y encuesta (poll) por mensajes SEPARADOS, así que:
--   - whatsapp_messages.body = texto introductorio
--   - whatsapp_messages.poll_question = pregunta de la encuesta
--   - whatsapp_messages.poll_options = opciones de la encuesta
--
-- La usuaria conecta su grupo (URL del grupo de WhatsApp Web o nombre)
-- al inicio del calentamiento para poder enviar con un solo clic.

alter table public.launches
  add column if not exists whatsapp_group_url text,
  add column if not exists whatsapp_group_label text;

alter table public.whatsapp_messages
  add column if not exists poll_question text,
  add column if not exists poll_options jsonb;
