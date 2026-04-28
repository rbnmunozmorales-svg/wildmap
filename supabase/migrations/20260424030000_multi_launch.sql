-- WildsLaunch — Multi-lanzamiento
-- Añade soporte para tener múltiples lanzamientos simultáneos + plan del usuario.

-- 1. Columnas nuevas en profiles
alter table public.profiles
  add column if not exists active_launch_id uuid references public.launches(id) on delete set null,
  add column if not exists plan text not null default 'starter';

-- Check constraint para plan (separado para poder re-ejecutar sin error)
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_plan_check'
  ) then
    alter table public.profiles
      add constraint profiles_plan_check
      check (plan in ('starter', 'pro', 'corporate'));
  end if;
end $$;

-- 2. Backfill: para usuarios existentes, setear active_launch_id al último launch
update public.profiles p
set active_launch_id = (
  select l.id
  from public.launches l
  where l.owner_id = p.id
  order by l.created_at desc
  limit 1
)
where p.active_launch_id is null
  and exists (select 1 from public.launches where owner_id = p.id);

-- 3. Verificación
select
  'Multi-launch ready' as status,
  count(*) filter (where active_launch_id is not null) as users_with_active,
  count(*) as total_profiles
from public.profiles;
