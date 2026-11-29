-- EL TESTIMONIO DE QUIEN LLEGA A LA META.
--
-- Va en el perfil y no en el lanzamiento: el testimonio es de la
-- persona y de todo el camino, no de un evento suyo concreto. Quien
-- haga tres lanzamientos tiene un testimonio, no tres.
alter table public.profiles
  add column if not exists testimonio jsonb;
