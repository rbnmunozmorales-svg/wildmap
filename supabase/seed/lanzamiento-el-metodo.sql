-- =============================================================
--  TU LANZAMIENTO ACTIVO: EL METODO · AGOSTO 2026
--
--  Sustituye el lanzamiento de prueba "Herencia Nueva" por el real.
--
--  Al borrar el lanzamiento, sus datos hijos (oferta, avatar, slides,
--  correos, WhatsApp, landings, leads...) se van solos por CASCADE.
--  Los resultados historicos NO se tocan: esa relacion es SET NULL.
--
--  Datos, todos confirmados:
--    · Taller 28, 29 y 30 de agosto 2026 a las 11:00 hora de Espana
--      (09:00 UTC, verano)
--    · Ventana de llamadas hasta el 6 de septiembre → 7 dias
--    · Precio de entrada 2.500€ (el segundo pago va ligado a que el
--      alumno alcance los 10.000€, no es un precio de carrito)
--
--  Ejecutar en: Supabase Dashboard → SQL Editor
-- =============================================================

do $$
declare
  v_owner uuid;
  v_launch uuid;
begin

  select id into v_owner
  from auth.users
  where email = 'rbn.munozmorales@gmail.com'
  limit 1;

  if v_owner is null then
    raise exception 'No existe el usuario. Entra una vez en la app antes de ejecutar esto.';
  end if;

  -- 1. Fuera el lanzamiento de prueba, con todo lo que cuelga de el.
  delete from public.launches
   where owner_id = v_owner
     and name = 'Herencia Nueva';

  -- 2. El lanzamiento real.
  insert into public.launches (
    owner_id, name, slug, profile_type, status,
    event_date, cart_open_days, price_final
  ) values (
    v_owner,
    'El Método',
    'el-metodo-agosto-2026',
    'lanzador',
    'CALENTAMIENTO',   -- publicidad desde el 17 ago, WhatsApp desde el 20
    '2026-08-28 09:00:00+00',
    7,
    2500.00
  )
  returning id into v_launch;

  -- 3. Que sea el activo.
  update public.profiles
     set active_launch_id = v_launch
   where id = v_owner;

  -- 4. Enlaza los resultados de agosto con este lanzamiento, para que
  --    al cerrarlo los numeros caigan en su sitio.
  update public.launch_results
     set launch_id = v_launch
   where owner_id = v_owner
     and nombre = 'El Método · Agosto 2026';

end $$;

-- Comprobacion
-- select name, status, event_date, cart_open_days, price_final
--   from public.launches
--  where owner_id = (select id from auth.users where email = 'rbn.munozmorales@gmail.com');
