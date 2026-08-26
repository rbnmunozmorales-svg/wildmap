-- =============================================================
--  BORRADO DE LOS DATOS DE PRUEBA
--
--  Deja la base de datos limpia para empezar de cero, ladrillo a
--  ladrillo. Borra 831 filas de pruebas de desarrollo.
--
--  ⚠️ COPIA DE SEGURIDAD YA HECHA (26 ago 2026):
--     ~/Developer/BACKUP-datos-anha-2026-08-26/
--     20 ficheros JSON, 831 filas, 1,1 MB.
--     Si algun dia hace falta recuperar algo, esta ahi entero.
--
--  QUE SE CONSERVA
--   · auth.users        las cuentas siguen existiendo, no hay que
--                       volver a registrarse
--   · profiles          los perfiles, con active_launch_id a null
--                       porque los lanzamientos desaparecen
--   · launch_results    los cuatro lanzamientos REALES de El Metodo
--                       (abril, mayo, julio, agosto). Esos NO se tocan
--
--  COMO EJECUTARLO
--   Supabase Dashboard → SQL Editor → pegar todo → Run
-- =============================================================

begin;

-- Hijos primero, para no chocar con las claves foraneas.
delete from public.email_nodes;
delete from public.email_metrics;
delete from public.email_flows;

delete from public.slides;
delete from public.slide_decks;

delete from public.whatsapp_messages;

delete from public.lead_activities;
delete from public.leads;
delete from public.pipeline_stages;
delete from public.pipelines;

delete from public.ofertas;
delete from public.avatars;
delete from public.brand_identity;

delete from public.landings;
delete from public.sales_landings;
delete from public.captacion_v2;

delete from public.onboarding_answers;
delete from public.products;

-- El padre al final.
delete from public.launches;

-- Los perfiles apuntaban a lanzamientos que ya no existen.
update public.profiles set active_launch_id = null;

commit;

-- =============================================================
--  COMPROBACION. Ejecuta esto despues y todo debe salir a 0,
--  menos launch_results que debe salir a 4.
-- =============================================================
-- select 'launches' t, count(*) from public.launches
-- union all select 'ofertas', count(*) from public.ofertas
-- union all select 'avatars', count(*) from public.avatars
-- union all select 'slides', count(*) from public.slides
-- union all select 'email_nodes', count(*) from public.email_nodes
-- union all select 'leads', count(*) from public.leads
-- union all select 'launch_results (debe ser 4)', count(*) from public.launch_results;
