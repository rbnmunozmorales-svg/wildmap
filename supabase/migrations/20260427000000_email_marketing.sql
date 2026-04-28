-- WildsLaunch · Fase 4 — Email Marketing (23 emails / 4 fases)
-- ──────────────────────────────────────────────────────────────────────────
-- Estructura:
--   email_flows  · 4 flujos por launch (calentamiento / evento / carrito / cierre)
--   email_nodes  · nodos del canvas (trigger | wait | send) con position
--   email_metrics· events de Resend webhooks (sent/opened/clicked) por nodo+lead
--
-- Filosofía:
--   · Un flow por phase por launch. Toggle active/paused.
--   · Nodos polimórficos: trigger arriba, wait+send entre medias.
--   · wait_date se calcula al "compilar" el flujo desde launch.event_date +
--     desplazamiento relativo (day_offset, hour, minute).

-- ─── 1. EMAIL_FLOWS ─────────────────────────────────────────────────────────

create table if not exists public.email_flows (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references public.launches(id) on delete cascade,
  phase text not null check (phase in ('pre_event', 'event', 'cart_open', 'close')),
  name text not null,
  status text not null default 'paused' check (status in ('active', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (launch_id, phase)
);

create index if not exists email_flows_launch_idx on public.email_flows (launch_id);

alter table public.email_flows enable row level security;

drop policy if exists "Owner can manage email_flows" on public.email_flows;
create policy "Owner can manage email_flows"
  on public.email_flows for all
  using (
    exists (
      select 1 from public.launches l
      where l.id = email_flows.launch_id and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches l
      where l.id = email_flows.launch_id and l.owner_id = auth.uid()
    )
  );

drop trigger if exists email_flows_set_updated_at on public.email_flows;
create trigger email_flows_set_updated_at
  before update on public.email_flows
  for each row execute procedure public.set_updated_at();


-- ─── 2. EMAIL_NODES ────────────────────────────────────────────────────────

create table if not exists public.email_nodes (
  id uuid primary key default gen_random_uuid(),
  flow_id uuid not null references public.email_flows(id) on delete cascade,
  position integer not null,                        -- orden en el canvas
  type text not null check (type in ('trigger', 'wait', 'send')),

  -- Trigger
  trigger_kind text check (trigger_kind in ('lead_registered', 'tag_assigned')),
  trigger_tag text,                                  -- si trigger_kind = tag_assigned

  -- Wait (calculado dinámicamente desde launch.event_date + offsets relativos)
  day_offset integer,                                -- ej. -3 (3 días antes), 0, +5
  hour integer check (hour is null or (hour between 0 and 23)),
  minute integer check (minute is null or (minute between 0 and 59)),

  -- Send (contenido del email)
  subject text,
  preview_text text,
  body_html text,
  from_name text,
  from_email text,

  -- Estado de envío (para el cron)
  status text not null default 'pending' check (status in ('pending', 'queued', 'sent', 'failed')),
  scheduled_at timestamptz,                          -- = launch.event_date + offset al "compilar"

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (flow_id, position)
);

create index if not exists email_nodes_flow_idx on public.email_nodes (flow_id, position);
create index if not exists email_nodes_scheduled_idx on public.email_nodes (scheduled_at) where status = 'pending';

alter table public.email_nodes enable row level security;

drop policy if exists "Owner can manage email_nodes" on public.email_nodes;
create policy "Owner can manage email_nodes"
  on public.email_nodes for all
  using (
    exists (
      select 1 from public.email_flows f
      join public.launches l on l.id = f.launch_id
      where f.id = email_nodes.flow_id and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.email_flows f
      join public.launches l on l.id = f.launch_id
      where f.id = email_nodes.flow_id and l.owner_id = auth.uid()
    )
  );

drop trigger if exists email_nodes_set_updated_at on public.email_nodes;
create trigger email_nodes_set_updated_at
  before update on public.email_nodes
  for each row execute procedure public.set_updated_at();


-- ─── 3. EMAIL_METRICS ──────────────────────────────────────────────────────

create table if not exists public.email_metrics (
  id uuid primary key default gen_random_uuid(),
  node_id uuid not null references public.email_nodes(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  resend_message_id text,
  sent_at timestamptz,
  delivered_at timestamptz,
  opened_at timestamptz,
  clicked_at timestamptz,
  bounced_at timestamptz,
  complained_at timestamptz,
  unique (node_id, lead_id)
);

create index if not exists email_metrics_node_idx on public.email_metrics (node_id);
create index if not exists email_metrics_lead_idx on public.email_metrics (lead_id);
create index if not exists email_metrics_resend_idx on public.email_metrics (resend_message_id) where resend_message_id is not null;

alter table public.email_metrics enable row level security;

drop policy if exists "Owner can read email_metrics" on public.email_metrics;
create policy "Owner can read email_metrics"
  on public.email_metrics for all
  using (
    exists (
      select 1 from public.email_nodes n
      join public.email_flows f on f.id = n.flow_id
      join public.launches l on l.id = f.launch_id
      where n.id = email_metrics.node_id and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.email_nodes n
      join public.email_flows f on f.id = n.flow_id
      join public.launches l on l.id = f.launch_id
      where n.id = email_metrics.node_id and l.owner_id = auth.uid()
    )
  );


-- ─── 4. RPC: ensure_default_email_flows_for_launch ──────────────────────────
-- Crea los 4 flujos en estado paused si no existen, devuelve sus ids.

create or replace function public.ensure_default_email_flows_for_launch(p_launch_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.email_flows (launch_id, phase, name)
  values
    (p_launch_id, 'pre_event', 'Calentamiento pre-evento'),
    (p_launch_id, 'event',     'Días del evento'),
    (p_launch_id, 'cart_open', 'Carrito abierto'),
    (p_launch_id, 'close',     'Cierre de carrito')
  on conflict (launch_id, phase) do nothing;
end;
$$;

grant execute on function public.ensure_default_email_flows_for_launch(uuid) to authenticated;


-- ─── 5. Verificación ────────────────────────────────────────────────────────

select
  'Email tables ready' as status,
  (select count(*) from public.email_flows) as flows_count,
  (select count(*) from public.email_nodes) as nodes_count;
