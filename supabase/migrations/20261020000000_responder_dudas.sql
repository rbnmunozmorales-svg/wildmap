-- CONTESTAR LAS DUDAS DENTRO DE WILDMAP.
--
-- Hasta hoy una duda solo se podía marcar como contestada, y la
-- respuesta se daba fuera, por WhatsApp o en la mentoría. Funciona,
-- pero la respuesta se pierde: queda enterrada en un chat y el alumno
-- no la vuelve a encontrar cuando la necesita, que es justo cuando
-- está otra vez en ese módulo.
--
-- Con la respuesta aquí, se queda pegada a la duda y al módulo donde
-- nació. El alumno la ve en su camino, debajo de lo que preguntó.
--
-- Una columna. La duda ya tiene su dueño, su módulo y su fecha.

alter table public.dudas
  add column if not exists respuesta text;

-- Quién puede responder lo decide la política de la tabla, no la
-- pantalla. Solo un administrador escribe en `respuesta`.
drop policy if exists "Admin responde dudas" on public.dudas;
create policy "Admin responde dudas"
  on public.dudas for update
  using (exists (select 1 from public.admins a where a.id = auth.uid()))
  with check (exists (select 1 from public.admins a where a.id = auth.uid()));
