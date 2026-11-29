-- MARCA PASA A SER EL MÓDULO 4 Y EVENTO EL 5.
--
-- Las diapositivas del evento se visten con su historia, su marca
-- interna y su branding. Montado al revés, el evento hay que volver a
-- pintarlo entero cuando por fin sabe de qué color es su marca.
--
-- Los cierres y las dudas guardan el NÚMERO del módulo, así que hay que
-- intercambiarlos o alguien que cerró "Evento" vería cerrado "Marca".
--
-- No se puede hacer con un valor intermedio, porque `bloque` tiene un
-- CHECK de 1 a 11 y no hay hueco libre. Y tampoco con un UPDATE ... CASE,
-- porque (launch_id, bloque) es único y chocaría a mitad de camino. Se
-- sacan las filas, se borran y se vuelven a meter con el número nuevo.
begin;

create temp table swap on commit drop as
  select * from public.cierres_modulo where bloque in (4, 5);

delete from public.cierres_modulo where bloque in (4, 5);

insert into public.cierres_modulo
  (id, owner_id, launch_id, bloque, visto, hecho, sin_dudas, updated_at)
select id, owner_id, launch_id,
       case bloque when 4 then 5 else 4 end,
       visto, hecho, sin_dudas, updated_at
from swap;

-- Las dudas no tienen restricción de unicidad, así que van de una vez.
update public.dudas
set bloque = case bloque when 4 then 5 else 4 end
where bloque in (4, 5);

commit;
