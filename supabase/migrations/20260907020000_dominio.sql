-- EL DOMINIO DE CADA SALVAJE.
--
-- Va en el perfil y no en el lanzamiento: un dominio se compra una
-- vez y sirve para todos los eventos que haga después. Guardarlo por
-- lanzamiento obligaría a volver a escribirlo cada vez y acabaría
-- habiendo tres versiones del mismo dominio.
alter table public.profiles add column if not exists dominio text;

comment on column public.profiles.dominio is
  'El dominio propio del salvaje. Vive en el perfil y no en el lanzamiento porque un dominio se compra una vez y sirve para todos.';
