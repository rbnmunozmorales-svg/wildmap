-- =============================================================
--  EL ALMACÉN DE WILDMAP
--
--  Hasta hoy los archivos vivían en `wildslaunch-assets`, un almacén
--  heredado y compartido con la aplicación de Anha, que sigue viva
--  sobre esta misma base de datos.
--
--  No se renombra el viejo: su nombre está dentro de la dirección de
--  cada una de las 312 imágenes que ya existen, y borrarlo dejaría a
--  su producto sin fotos. Lo que se hace es abrir el de WildMap y que
--  todo lo nuevo nazca aquí.
--
--  Y se aprovecha para arreglar de raíz lo que en el viejo estaba mal:
--  allí cualquier usuario con sesión podía escribir en las carpetas de
--  otro salvo en dos de ellas. Aquí la regla es UNA y no admite
--  excepciones:
--
--      <id de quien sube>/<lo que sea>
--
--  La primera carpeta es siempre tu identificador. No hace falta
--  consultar nada para saber de quién es un archivo, se lee en su
--  ruta, y eso es lo que hace que la regla no se pueda equivocar.
-- =============================================================

insert into storage.buckets (id, name, public)
values ('wildmap', 'wildmap', true)
on conflict (id) do nothing;

create or replace function public.es_mi_carpeta(ruta text)
returns boolean
language sql
stable
as $$
  select (storage.foldername(ruta))[1] = auth.uid()::text
$$;

drop policy if exists "wildmap lectura publica" on storage.objects;
create policy "wildmap lectura publica"
  on storage.objects for select
  to public
  using (bucket_id = 'wildmap');

drop policy if exists "wildmap subir en la mia" on storage.objects;
create policy "wildmap subir en la mia"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'wildmap' and public.es_mi_carpeta(name));

drop policy if exists "wildmap cambiar la mia" on storage.objects;
create policy "wildmap cambiar la mia"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'wildmap' and public.es_mi_carpeta(name))
  with check (bucket_id = 'wildmap' and public.es_mi_carpeta(name));

drop policy if exists "wildmap borrar la mia" on storage.objects;
create policy "wildmap borrar la mia"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'wildmap' and public.es_mi_carpeta(name));
