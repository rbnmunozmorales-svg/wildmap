-- LA PÁGINA DE GRACIAS, EDITABLE.
--
-- Hasta ahora su texto estaba escrito en el código, igual para todos.
-- Es la pantalla que ve el 100 % de quien se registra y la que decide
-- si entra al grupo o se va, así que la escribe su dueño.
--
-- Se quedan a null a propósito: null quiere decir "usa el texto de
-- fábrica", que es el que ya estaba y funciona.
alter table public.paginas_captacion
  add column if not exists gracias_titulo text,
  add column if not exists gracias_texto text,
  add column if not exists gracias_nota text,
  add column if not exists gracias_boton text;

drop function if exists public.pagina_captacion(text);

create function public.pagina_captacion(p_slug text)
returns table(evento text, promesa text, objecion text, historia text, foto_url text, fecha date, hora text, whatsapp text, clave_1 text, clave_2 text, clave_3 text, colores jsonb, fuentes jsonb, logo_url text, legal_nombre text, legal_id text, legal_pais text, legal_email text, pixel_meta text, logo_pagina text, logo_alto smallint, titulo_tamano text, clave_1_img text, clave_2_img text, clave_3_img text, gracias_titulo text, gracias_texto text, gracias_nota text, gracias_boton text)
language sql
security definer
set search_path to 'public'
as $function$
  select
    coalesce(nullif(l.event_name, ''), l.name),
    coalesce(l.event_promise, ''),
    p.objecion, p.historia, p.foto_url,
    l.event_date::date, l.event_time, l.whatsapp_group_url,
    coalesce(pr.clave_1, ''), coalesce(pr.clave_2, ''), coalesce(pr.clave_3, ''),
    to_jsonb(b.colors), to_jsonb(b.fonts), b.logo_url,
    p.legal_nombre, p.legal_id, p.legal_pais, p.legal_email,
    p.pixel_meta,
    p.logo_url, p.logo_alto, coalesce(p.titulo_tamano, 'M'),
    p.clave_1_img, p.clave_2_img, p.clave_3_img,
    p.gracias_titulo, p.gracias_texto, p.gracias_nota, p.gracias_boton
  from public.paginas_captacion p
  join public.launches l on l.id = p.launch_id
  left join public.presentaciones pr on pr.launch_id = p.launch_id
  left join public.brand_identity b on b.launch_id = p.launch_id
  where p.slug = p_slug and p.publicada = true
  limit 1;
$function$;

grant execute on function public.pagina_captacion(text) to anon, authenticated;
