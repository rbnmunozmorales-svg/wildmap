-- =============================================================
--  EL CICLO DE UN LANZAMIENTO
--
--  Un salvaje tiene UN camino, no varios. Lo que se repite cada
--  trimestre no es su avatar, ni su marca, ni su oferta: es el EVENTO.
--
--  Por eso el siguiente lanzamiento no crea una fila nueva de
--  `launches` duplicando a la persona. Se queda en la suya y se marca
--  cuándo empieza el ciclo. Todo lo que se cuente "de este ciclo"
--  (leads, sobre todo) se cuenta desde esa fecha.
--
--  El histórico no se pierde: cada ciclo cerrado deja su fila en
--  `launch_results`, que es lo que alimenta el panel de resultados.
-- =============================================================

alter table public.launches
  add column if not exists ciclo_inicio timestamptz,
  add column if not exists ciclos_cerrados smallint not null default 0;

comment on column public.launches.ciclo_inicio is
  'Desde cuándo cuenta el ciclo actual. Null = desde que se creó el lanzamiento.';
comment on column public.launches.ciclos_cerrados is
  'Cuántos lanzamientos ha terminado ya esta persona.';
