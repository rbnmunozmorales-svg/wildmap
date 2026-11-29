-- LA PRESENTACIÓN COMPARTIDA, CON SU MARCA.
--
-- El enlace que se abre para presentar desde otro ordenador salía con
-- los colores de la casa y no con los del cliente: la función devolvía
-- las diapositivas pero no su branding, así que quien había elegido su
-- paleta la veía en WildMap y la perdía justo el día del directo.

drop function if exists public.presentacion_publica(text);
create function public.presentacion_publica(p_token text)
returns table(nombre_evento text, promesa text, diapositivas jsonb, colores jsonb, fuentes jsonb)
language sql
security definer
set search_path to 'public'
as $function$
  select p.nombre_evento, p.promesa, p.diapositivas,
         to_jsonb(b.colors), to_jsonb(b.fonts)
  from public.presentaciones p
  left join public.brand_identity b on b.launch_id = p.launch_id
  where p.token = p_token and p.publica = true
  limit 1;
$function$;
grant execute on function public.presentacion_publica(text) to anon, authenticated;
