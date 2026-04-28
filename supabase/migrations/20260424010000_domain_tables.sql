-- WildsLaunch — Tablas de dominio Fase 1
-- launches, brand_identity, ofertas, avatars, onboarding_answers
-- + columna profile_type en profiles
-- RLS: solo el owner puede leer/escribir

-- =========================================================
-- 1. Extender profiles con profile_type y onboarded_at
-- =========================================================

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'profile_type'
  ) then
    alter table public.profiles
      add column profile_type text
        check (profile_type in ('sonador', 'lanzador'));
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'onboarded_at'
  ) then
    alter table public.profiles
      add column onboarded_at timestamptz;
  end if;
end $$;

-- =========================================================
-- 2. Enum launch_status
-- =========================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'launch_status') then
    create type public.launch_status as enum (
      'DRAFT',
      'CALENTAMIENTO',
      'EVENTO',
      'CARRITO',
      'CERRADO'
    );
  end if;
end $$;

-- =========================================================
-- 3. Trigger helper: updated_at
-- =========================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =========================================================
-- 4. launches — lanzamientos (1 usuario → N lanzamientos)
-- =========================================================

create table if not exists public.launches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text unique,
  profile_type text not null check (profile_type in ('sonador', 'lanzador')),
  status public.launch_status not null default 'DRAFT',
  event_date timestamptz,
  cart_open_days int default 5 check (cart_open_days between 1 and 30),
  price_final numeric(10, 2),
  price_early_bird numeric(10, 2),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists launches_owner_id_idx on public.launches (owner_id);
create index if not exists launches_status_idx on public.launches (status);

alter table public.launches enable row level security;

drop policy if exists "Owner can select launches" on public.launches;
create policy "Owner can select launches"
  on public.launches for select
  using (auth.uid() = owner_id);

drop policy if exists "Owner can insert launches" on public.launches;
create policy "Owner can insert launches"
  on public.launches for insert
  with check (auth.uid() = owner_id);

drop policy if exists "Owner can update launches" on public.launches;
create policy "Owner can update launches"
  on public.launches for update
  using (auth.uid() = owner_id);

drop policy if exists "Owner can delete launches" on public.launches;
create policy "Owner can delete launches"
  on public.launches for delete
  using (auth.uid() = owner_id);

drop trigger if exists launches_set_updated_at on public.launches;
create trigger launches_set_updated_at
  before update on public.launches
  for each row execute procedure public.set_updated_at();

-- =========================================================
-- 5. brand_identity — identidad visual por lanzamiento (1:1)
-- =========================================================

create table if not exists public.brand_identity (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null unique references public.launches(id) on delete cascade,
  colors jsonb default '{}'::jsonb,
  logo_url text,
  fonts jsonb default '{}'::jsonb,
  tone text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.brand_identity enable row level security;

drop policy if exists "Owner can manage brand_identity" on public.brand_identity;
create policy "Owner can manage brand_identity"
  on public.brand_identity for all
  using (
    exists (
      select 1 from public.launches
      where launches.id = brand_identity.launch_id
        and launches.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches
      where launches.id = brand_identity.launch_id
        and launches.owner_id = auth.uid()
    )
  );

drop trigger if exists brand_identity_set_updated_at on public.brand_identity;
create trigger brand_identity_set_updated_at
  before update on public.brand_identity
  for each row execute procedure public.set_updated_at();

-- =========================================================
-- 6. ofertas — 8 bloques de la oferta (1:1 con launch)
-- =========================================================

create table if not exists public.ofertas (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null unique references public.launches(id) on delete cascade,
  headline text,
  problema text,
  solucion text,
  incluye jsonb default '[]'::jsonb,
  escasez_urgencia_garantia text,
  nombre_evento text,
  cta text,
  validacion text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.ofertas enable row level security;

drop policy if exists "Owner can manage ofertas" on public.ofertas;
create policy "Owner can manage ofertas"
  on public.ofertas for all
  using (
    exists (
      select 1 from public.launches
      where launches.id = ofertas.launch_id
        and launches.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches
      where launches.id = ofertas.launch_id
        and launches.owner_id = auth.uid()
    )
  );

drop trigger if exists ofertas_set_updated_at on public.ofertas;
create trigger ofertas_set_updated_at
  before update on public.ofertas
  for each row execute procedure public.set_updated_at();

-- =========================================================
-- 7. avatars — Cliente Ideal + Tu Autoridad (1:1 con launch)
-- =========================================================

create table if not exists public.avatars (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null unique references public.launches(id) on delete cascade,
  cliente_ideal jsonb default '{}'::jsonb,
  tu_autoridad jsonb default '{}'::jsonb,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.avatars enable row level security;

drop policy if exists "Owner can manage avatars" on public.avatars;
create policy "Owner can manage avatars"
  on public.avatars for all
  using (
    exists (
      select 1 from public.launches
      where launches.id = avatars.launch_id
        and launches.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches
      where launches.id = avatars.launch_id
        and launches.owner_id = auth.uid()
    )
  );

drop trigger if exists avatars_set_updated_at on public.avatars;
create trigger avatars_set_updated_at
  before update on public.avatars
  for each row execute procedure public.set_updated_at();

-- =========================================================
-- 8. onboarding_answers — respuestas del cuestionario
-- =========================================================

create table if not exists public.onboarding_answers (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null unique references public.launches(id) on delete cascade,
  profile_type text not null check (profile_type in ('sonador', 'lanzador')),
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz default now() not null
);

alter table public.onboarding_answers enable row level security;

drop policy if exists "Owner can manage onboarding_answers" on public.onboarding_answers;
create policy "Owner can manage onboarding_answers"
  on public.onboarding_answers for all
  using (
    exists (
      select 1 from public.launches
      where launches.id = onboarding_answers.launch_id
        and launches.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches
      where launches.id = onboarding_answers.launch_id
        and launches.owner_id = auth.uid()
    )
  );
