-- =============================================================
--  LOS DATOS LEGALES DE CADA SALVAJE
--
--  El formulario de su página pide aceptar una política de privacidad.
--  Hasta hoy esa política no existía, así que se pedía aceptar algo que
--  no se podía leer. Eso no es un detalle de diseño.
--
--  Con estos cuatro datos se redacta la política entera. El resto del
--  texto es igual para todos y no hace falta preguntarlo.
-- =============================================================

alter table public.paginas_captacion
  add column if not exists legal_nombre text not null default '',
  add column if not exists legal_id text not null default '',
  add column if not exists legal_pais text not null default '',
  add column if not exists legal_email text not null default '';

comment on column public.paginas_captacion.legal_nombre is
  'Quién responde de los datos: su nombre y apellidos, o su empresa.';
comment on column public.paginas_captacion.legal_id is 'NIF o CIF, si lo tiene.';
comment on column public.paginas_captacion.legal_pais is 'Dónde reside o está dada de alta.';
comment on column public.paginas_captacion.legal_email is
  'A dónde escribe alguien que quiere borrar sus datos.';

drop function if exists public.pagina_captacion(text);

-- La función pública devuelve también lo legal: la política se lee sin
-- sesión, igual que la página.
create or replace function public.pagina_captacion(p_slug text)
returns table (
  evento text, promesa text, objecion text, historia text, foto_url text,
  fecha date, hora text, whatsapp text,
  clave_1 text, clave_2 text, clave_3 text,
  colores jsonb, fuentes jsonb, logo_url text,
  legal_nombre text, legal_id text, legal_pais text, legal_email text
)
language sql security definer set search_path = public as $$
  select
    coalesce(nullif(l.event_name, ''), l.name),
    coalesce(l.event_promise, ''),
    p.objecion, p.historia, p.foto_url,
    l.event_date, l.event_time, l.whatsapp_group_url,
    coalesce(pr.clave_1, ''), coalesce(pr.clave_2, ''), coalesce(pr.clave_3, ''),
    to_jsonb(b.colors), to_jsonb(b.fonts), b.logo_url,
    p.legal_nombre, p.legal_id, p.legal_pais, p.legal_email
  from public.paginas_captacion p
  join public.launches l on l.id = p.launch_id
  left join public.presentaciones pr on pr.launch_id = p.launch_id
  left join public.brand_identity b on b.launch_id = p.launch_id
  where p.slug = p_slug and p.publicada = true
  limit 1;
$$;

revoke all on function public.pagina_captacion(text) from public;
grant execute on function public.pagina_captacion(text) to anon, authenticated;
