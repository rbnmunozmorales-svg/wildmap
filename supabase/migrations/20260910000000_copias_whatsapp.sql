-- LOS MENSAJES DEL CALENTAMIENTO, RETOCADOS POR SU DUEÑO.
--
-- El texto de fábrica vive en el código y se rellena con los datos de
-- su evento. Aquí solo se guarda lo que alguien haya reescrito a mano,
-- mensaje a mensaje. Lo que no toque sigue saliendo de la plantilla,
-- así que el día que mejoremos un copy lo mejoramos para todos menos
-- para quien ya escribió el suyo, que es justo lo que se quiere.
alter table public.launches
  add column if not exists copias_whatsapp jsonb;
