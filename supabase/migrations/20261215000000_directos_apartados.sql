-- APARTADOS DENTRO DE UNA SALA DE DIRECTOS.
--
-- Rubén quiere, dentro de los directos de 11.10K, un apartado aparte
-- para las sesiones de FeedBack de Lanzamientos (15 dic 2026), sin
-- mezclarlas con la mentoría semanal.
--
-- Una columna opcional. Vacía = la lista de siempre, así que las filas
-- que ya existen no se mueven y nada hay que migrar a mano.

alter table public.directos
  add column if not exists seccion text;

alter table public.directos
  drop constraint if exists directos_seccion_valida;
alter table public.directos
  add constraint directos_seccion_valida
  check (seccion is null or seccion in ('feedback-lanzamientos'));
