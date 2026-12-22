-- =====================================================================
-- LO DE 11.10K, SOLO PARA LOS DE 11.10K (22 dic 2026)
--
-- Hasta hoy, cualquier cuenta con sesión podía leer, llamando a la base
-- de datos directamente:
--   · los directos publicados de 11.10K (tabla directos);
--   · las fichas visibles de la familia (fichas_salvajes);
--   · la vista familia_salvaje, con lo facturado y las métricas de cada
--     salvaje (se salta las reglas de las tablas: corre con permisos
--     propios);
--   · la vista referencias_lanzamiento (los números de referencia).
-- Desde que existe el Intensivo, eso incluye a quien SOLO pagó el
-- Intensivo. Ahora lo ve únicamente quien es de 11.10K: admin, cuenta
-- con programa 11.10K/11.100K o con ficha de 11.10K en «Tus clientes»
-- (lo mismo que mira el portero, features/acceso/comprobar.ts).
--
-- A los 27 clientes de 11.10K no les cambia nada: todos tienen su
-- programa puesto. Cada uno sigue viendo SIEMPRE lo suyo.
-- Las vistas se reescriben a partir de su definición VIVA, añadiendo
-- solo la condición: no se pisa ningún cambio hecho fuera del repo.
-- Si algo no cuadra, la migración se para entera y no cambia nada.
-- =====================================================================

begin;

create or replace function public.es_de_oncediez()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.es_admin()
    or exists (
      select 1 from public.profiles
      where id = auth.uid() and programa in ('11.10k', '11.100k')
    )
    or exists (
      select 1 from public.clientes
      where usuario_id = auth.uid() and producto in ('11.10K', '11.100K')
    )
$$;

revoke all on function public.es_de_oncediez() from public;
grant execute on function public.es_de_oncediez() to authenticated;

-- directos: los publicados, solo para 11.10K; el admin, todos
drop policy if exists "La familia ve los directos" on public.directos;
create policy "La familia ve los directos"
  on public.directos for select
  to authenticated
  using ((publicado and public.es_de_oncediez()) or public.es_admin());

-- fichas: las visibles, solo para 11.10K; la suya, cada uno siempre
drop policy if exists "La familia ve las fichas" on public.fichas_salvajes;
create policy "La familia ve las fichas"
  on public.fichas_salvajes for select
  to authenticated
  using ((visible and public.es_de_oncediez()) or auth.uid() = id);

-- las dos vistas: su definición de hoy + «y es de 11.10K»
do $mig$
declare
  d text;
  n text;
begin
  d := pg_get_viewdef('public.familia_salvaje'::regclass, true);
  n := regexp_replace(d, 'WHERE f\.visible;?\s*$', 'WHERE f.visible AND public.es_de_oncediez()');
  if n = d then raise exception 'familia_salvaje: no encuentro el WHERE f.visible del final'; end if;
  execute 'create or replace view public.familia_salvaje with (security_invoker = false) as ' || n;

  d := pg_get_viewdef('public.referencias_lanzamiento'::regclass, true);
  n := regexp_replace(d, $re$estado = 'cerrado'::text;?\s*$$re$, $rep$estado = 'cerrado'::text AND public.es_de_oncediez()$rep$);
  if n = d then raise exception 'referencias_lanzamiento: no encuentro el final esperado'; end if;
  execute 'create or replace view public.referencias_lanzamiento with (security_invoker = false) as ' || n;
end $mig$;

commit;
