-- LA PANTALLA DE BIENVENIDA, UNA SOLA VEZ.
--
-- El vídeo que da entrada a WildMap se ve al elegir la contraseña, y
-- nunca más. Ni al volver a entrar, ni al cambiar la contraseña.
--
-- A todas las cuentas que YA existen se les pone la fecha de hoy, es
-- decir, se marcan como vistas. Quien lleva seis semanas dentro no
-- tiene que tragarse una bienvenida: la pantalla es para quien entra
-- desde ahora. Para que alguien la vuelva a ver, basta con poner su
-- `bienvenida_vista_en` a null.
alter table public.profiles
  add column if not exists bienvenida_vista_en timestamptz;

update public.profiles
set bienvenida_vista_en = now()
where bienvenida_vista_en is null;
