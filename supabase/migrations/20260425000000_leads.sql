-- WildsLaunch — Fase 3 turno 2: leads + activación de publicación pública

-- ─── 1. Tabla LEADS ───
-- Cada lead pertenece a un launch (cascade). Captura nombre + email + teléfono.
-- Insert público está permitido SOLO si el launch tiene un landing PUBLISHED.

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references public.launches(id) on delete cascade,

  -- Datos capturados
  full_name text not null,
  email text not null,
  phone text,

  -- Metadata
  source text default 'landing',         -- landing | crm-manual | import | api
  status text default 'NEW' check (status in ('NEW', 'CONFIRMED', 'PURCHASED', 'CHURNED')),
  notes text,

  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,

  -- Email único por launch (no spam con mismo email)
  unique (launch_id, email)
);

create index if not exists leads_launch_idx on public.leads (launch_id);
create index if not exists leads_email_idx on public.leads (email);
create index if not exists leads_status_idx on public.leads (status);
create index if not exists leads_created_idx on public.leads (created_at desc);

alter table public.leads enable row level security;

-- Owner del launch puede leer/editar/borrar todos sus leads
drop policy if exists "Owner can manage leads" on public.leads;
create policy "Owner can manage leads"
  on public.leads for all
  using (
    exists (
      select 1 from public.launches l
      where l.id = leads.launch_id
        and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches l
      where l.id = leads.launch_id
        and l.owner_id = auth.uid()
    )
  );

-- Insert público: anónimos pueden crear lead SOLO para launches con landing PUBLISHED
drop policy if exists "Public can insert leads on published landings" on public.leads;
create policy "Public can insert leads on published landings"
  on public.leads for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.landings ld
      where ld.launch_id = leads.launch_id
        and ld.status = 'PUBLISHED'
        and ld.slug is not null
    )
  );

drop trigger if exists leads_set_updated_at on public.leads;
create trigger leads_set_updated_at
  before update on public.leads
  for each row execute procedure public.set_updated_at();

-- ─── 2. Verificación ───
select
  'Leads ready' as status,
  (select count(*) from public.leads) as total_leads,
  (select count(*) from public.landings where status = 'PUBLISHED') as published_landings;
