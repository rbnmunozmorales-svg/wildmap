-- WildsLaunch — Polar.sh Subscriptions
--
-- Añade columnas a `profiles` para trackear suscripciones de Polar y
-- actualiza el check constraint de `plan` para reflejar los 2 tiers
-- vigentes: `starter` (97€/mes) y `professional` (147€/mes).
--
-- Modelo de cobro: tarjeta en signup, 30 días gratis, cobro automático
-- día 31. El estado vive en Polar; las columnas de aquí son una cache
-- local para queries rápidas + lógica de UI.

-- ─────────────────────────────────────────────────────────────────────
-- 1. Renombrar valores legados de `plan` antes de cambiar el check
-- ─────────────────────────────────────────────────────────────────────
update public.profiles set plan = 'professional' where plan = 'pro';
update public.profiles set plan = 'professional' where plan = 'corporate';

-- ─────────────────────────────────────────────────────────────────────
-- 2. Sustituir el check constraint (solo starter + professional)
-- ─────────────────────────────────────────────────────────────────────
alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles
  add constraint profiles_plan_check
  check (plan in ('starter', 'professional'));

-- ─────────────────────────────────────────────────────────────────────
-- 3. Columnas para Polar
-- ─────────────────────────────────────────────────────────────────────
alter table public.profiles
  add column if not exists polar_customer_id text,
  add column if not exists polar_subscription_id text,
  add column if not exists subscription_status text,
    -- 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid' | 'incomplete' | null
  add column if not exists trial_ends_at timestamptz,
  add column if not exists current_period_end timestamptz,
  add column if not exists cancel_at_period_end boolean not null default false,
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancel_reason text,
    -- 'precio' | 'funcionalidad' | 'poco_uso' | 'competidor' | 'otro' | null
  add column if not exists cancel_feedback text;

-- Indice para webhooks: buscar profile por polar_customer_id rápido
create index if not exists profiles_polar_customer_id_idx
  on public.profiles(polar_customer_id)
  where polar_customer_id is not null;

create index if not exists profiles_polar_subscription_id_idx
  on public.profiles(polar_subscription_id)
  where polar_subscription_id is not null;

-- ─────────────────────────────────────────────────────────────────────
-- 4. RLS — los usuarios pueden leer su propio estado de suscripción
--    (las columnas viven en `profiles` que ya tiene RLS, pero
--    confirmamos las policies)
-- ─────────────────────────────────────────────────────────────────────
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_select_own'
  ) then
    create policy profiles_select_own on public.profiles
      for select using (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_update_own'
  ) then
    create policy profiles_update_own on public.profiles
      for update using (auth.uid() = id);
  end if;
end $$;

-- ─────────────────────────────────────────────────────────────────────
-- 5. Verificación
-- ─────────────────────────────────────────────────────────────────────
select
  'Polar subscriptions ready' as status,
  count(*) as total_profiles,
  count(*) filter (where plan = 'starter') as starter_users,
  count(*) filter (where plan = 'professional') as professional_users
from public.profiles;
