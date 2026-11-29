-- DOS SALAS DE DIRECTOS, NO UNA.
--
-- Hasta hoy `directos` guardaba solo los de 11.10K. Aura Dorada tiene
-- su propia mentoría semanal y su propia gente, y mezclarlas en una
-- lista obligaría a cada uno a buscar los suyos entre los del otro
-- programa.
--
-- Una columna y nada más. Dos tablas iguales para lo mismo sería
-- duplicar el servicio, la pantalla y los permisos, y luego arreglar
-- cada fallo dos veces.
--
-- Las filas que ya existen son todas de 11.10K, así que el valor por
-- defecto las deja donde estaban. Nada que migrar a mano.

alter table public.directos
  add column if not exists programa text not null default '11.10k';

alter table public.directos
  drop constraint if exists directos_programa_valido;
alter table public.directos
  add constraint directos_programa_valido
  check (programa in ('11.10k', 'aura'));

-- La pantalla siempre pide los de UN programa, publicados y del más
-- reciente al más antiguo. Este es ese camino exacto.
create index if not exists directos_programa_fecha_idx
  on public.directos (programa, fecha desc, created_at desc);
