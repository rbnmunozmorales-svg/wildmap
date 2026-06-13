-- WildsLaunch — Captación V2 (4 agentes especializados)
--
-- Antes vivía en launches.selected_proposal.captacion como blob JSONB.
-- Ahora tabla dedicada para que cada pieza (hooks_pack, reels,
-- meta_ads, calendar) sea addressable y regenerable individualmente.

create table if not exists public.captacion_v2 (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references public.launches(id) on delete cascade,
  -- Paquetes generados por los 4 agentes
  hooks_pack jsonb,
  reels jsonb,
  meta_ads jsonb,
  calendar jsonb,
  -- Metadata
  generated_at timestamptz,
  last_block_regenerated text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (launch_id)
);

alter table public.captacion_v2 enable row level security;

create policy "captacion_v2_select_own" on public.captacion_v2
  for select using (
    exists (select 1 from public.launches l where l.id = launch_id and l.owner_id = auth.uid())
  );

create policy "captacion_v2_insert_own" on public.captacion_v2
  for insert with check (
    exists (select 1 from public.launches l where l.id = launch_id and l.owner_id = auth.uid())
  );

create policy "captacion_v2_update_own" on public.captacion_v2
  for update using (
    exists (select 1 from public.launches l where l.id = launch_id and l.owner_id = auth.uid())
  );

create policy "captacion_v2_delete_own" on public.captacion_v2
  for delete using (
    exists (select 1 from public.launches l where l.id = launch_id and l.owner_id = auth.uid())
  );

create index if not exists captacion_v2_launch_id_idx
  on public.captacion_v2(launch_id);
