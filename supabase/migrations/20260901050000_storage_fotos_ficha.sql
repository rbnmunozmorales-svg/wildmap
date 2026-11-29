-- =============================================================
--  LAS FOTOS DE LA FICHA · cada uno solo escribe en su carpeta
--
--  LO QUE HABIA, comprobado leyendo pg_policies y no suponiendo:
--
--    INSERT  with_check  bucket_id = 'wildslaunch-assets'
--    UPDATE  using       bucket_id = 'wildslaunch-assets'
--    DELETE  using       bucket_id = 'wildslaunch-assets'
--
--  Es decir, CUALQUIER usuario con sesion podia escribir, pisar o
--  borrar CUALQUIER archivo del bucket. Con un solo cliente daba
--  igual. Con la Familia Salvaje ya no: un salvaje podria borrarle la
--  foto a otro sabiendo su id, que se ve en el listado.
--
--  LO QUE SE HACE AQUI. Se reescriben las tres reglas de escritura
--  añadiendo una sola condicion: si la ruta empieza por
--  `fichas-salvajes/`, la carpeta siguiente tiene que ser la tuya.
--
--    fichas-salvajes/<tu id>/foto-1234.jpg   -> si
--    fichas-salvajes/<id de otro>/...        -> no
--
--  Todo lo demas del bucket (`slides/`, `logos/`, `creator-photos/`)
--  se queda EXACTAMENTE como estaba. No se toca porque esas rutas van
--  por launch y por deck, no por usuario, y cambiarlas a ciegas
--  romperia cinco funciones que hoy suben imagenes. Queda anotado
--  como lo siguiente que hay que cerrar.
-- =============================================================

create or replace function public.es_mi_carpeta_de_ficha(ruta text)
returns boolean
language sql
immutable
as $$
  select
    (storage.foldername(ruta))[1] is distinct from 'fichas-salvajes'
    or (storage.foldername(ruta))[2] = auth.uid()::text
$$;

drop policy if exists "Authenticated upload wildslaunch-assets" on storage.objects;
create policy "Authenticated upload wildslaunch-assets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'wildslaunch-assets'
    and public.es_mi_carpeta_de_ficha(name)
  );

drop policy if exists "Authenticated update own wildslaunch-assets" on storage.objects;
create policy "Authenticated update own wildslaunch-assets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'wildslaunch-assets'
    and public.es_mi_carpeta_de_ficha(name)
  )
  with check (
    bucket_id = 'wildslaunch-assets'
    and public.es_mi_carpeta_de_ficha(name)
  );

drop policy if exists "Authenticated delete own wildslaunch-assets" on storage.objects;
create policy "Authenticated delete own wildslaunch-assets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'wildslaunch-assets'
    and public.es_mi_carpeta_de_ficha(name)
  );
