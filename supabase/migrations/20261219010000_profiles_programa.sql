-- EL PROGRAMA DE CADA PERSONA: 11.10K, 11.100K o Intensivo Salvaje.
--
-- ⛔ CAMBIA COMPORTAMIENTO. Aplicar solo con el OK de Rubén y a la vez
-- que el despliegue que lo usa.
--
-- Qué hace:
--   1. Añade `profiles.programa`, SIN valor por defecto. Una cuenta nueva
--      que no venga de una ficha de «Tus clientes» se queda en NULL: no
--      hereda 11.10K. Antes de esto, cualquiera que entrara con Google se
--      habría tratado como cliente de 11.10K.
--   2. Rellena el programa de quien ya es cliente (tiene ficha atada en
--      `clientes.usuario_id`): 11.100K si su ficha es de 11.100K, 11.10K
--      en todos los demás casos. Así los clientes de hoy se quedan
--      exactamente como están. Las cuentas sin ficha se quedan en NULL.
--   3. Una cuenta creada desde la ficha («Enviar admisión») trae su
--      programa en los metadatos de la invitación; un disparador lo copia
--      al perfil al nacer. NO se toca `handle_new_user`.
--   4. Nadie puede cambiarse su propio programa desde el navegador: solo
--      la clave de servicio o un administrador.

alter table public.profiles add column if not exists programa text;

alter table public.profiles drop constraint if exists profiles_programa_valido;
alter table public.profiles
  add constraint profiles_programa_valido
  check (programa is null or programa in ('intensivo', '11.10k', '11.100k'));

update public.profiles p
set programa = case
  when exists (
    select 1 from public.clientes c
    where c.usuario_id = p.id and c.producto = '11.100K'
  ) then '11.100k'
  else '11.10k'
end
where p.programa is null
  and exists (select 1 from public.clientes c where c.usuario_id = p.id);

-- 3 · el programa viene en la invitación (raw_user_meta_data.programa)
create or replace function public.perfil_programa_al_nacer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  pedido text;
begin
  if new.programa is null then
    select u.raw_user_meta_data->>'programa' into pedido
    from auth.users u where u.id = new.id;
    if pedido in ('intensivo', '11.10k', '11.100k') then
      new.programa := pedido;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists perfil_programa_al_nacer on public.profiles;
create trigger perfil_programa_al_nacer
  before insert on public.profiles
  for each row execute procedure public.perfil_programa_al_nacer();

-- 4 · el programa no se lo cambia uno mismo
create or replace function public.perfil_programa_protegido()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.programa is distinct from old.programa
     and coalesce(auth.jwt()->>'role', '') <> 'service_role'
     and auth.uid() is not null
     and not public.es_admin() then
    new.programa := old.programa;
  end if;
  return new;
end;
$$;

drop trigger if exists perfil_programa_protegido on public.profiles;
create trigger perfil_programa_protegido
  before update on public.profiles
  for each row execute procedure public.perfil_programa_protegido();
