-- LA SEGUNDA ACCIÓN DE UN MÓDULO.
--
-- Un módulo se cerraba con tres casillas: lo he visto, lo he hecho y no
-- me quedan dudas. Captación no cabe en eso, porque son dos trabajos
-- distintos y separados en el tiempo: crear el Business Manager es una
-- tarde de configuración, y montar y lanzar la campaña es otra cosa que
-- pasa días después. Meterlos en una sola casilla obliga a mentir en la
-- primera mitad o a esperar a la segunda para marcar nada.
--
-- La columna es opcional a propósito: los módulos que solo tengan una
-- acción no la usan y siguen cerrándose con tres casillas.
alter table public.cierres_modulo
  add column if not exists hecho_2 boolean not null default false;
