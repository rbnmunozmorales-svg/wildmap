-- WildsLaunch · CRM completo (clon UX GoHighLevel)
-- ──────────────────────────────────────────────────────────────────────────
-- Añade pipelines + stages personalizables, tags reutilizables, log de
-- actividades por lead, y columnas extra en `leads` para soportar la vista
-- kanban + ficha unificada.
--
-- Filosofía: un lead = un único registro. La tabla y el kanban leen/escriben
-- el mismo objeto. Mover en kanban actualiza `stage_id` y se refleja en la
-- columna "Estado en pipeline" de la tabla.

-- ─── 1. PIPELINES ───────────────────────────────────────────────────────────

create table if not exists public.pipelines (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references public.launches(id) on delete cascade,
  name text not null,
  position integer not null default 0,        -- orden cuando hay varios
  is_default boolean not null default false,  -- el primero del launch
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists pipelines_launch_idx on public.pipelines (launch_id);

alter table public.pipelines enable row level security;

drop policy if exists "Owner can manage pipelines" on public.pipelines;
create policy "Owner can manage pipelines"
  on public.pipelines for all
  using (
    exists (
      select 1 from public.launches l
      where l.id = pipelines.launch_id and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches l
      where l.id = pipelines.launch_id and l.owner_id = auth.uid()
    )
  );

drop trigger if exists pipelines_set_updated_at on public.pipelines;
create trigger pipelines_set_updated_at
  before update on public.pipelines
  for each row execute procedure public.set_updated_at();


-- ─── 2. PIPELINE_STAGES ─────────────────────────────────────────────────────

create table if not exists public.pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines(id) on delete cascade,
  name text not null,
  position integer not null default 0,
  color text default 'neutral',  -- neutral | blue | green | orange | red | garnet
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists pipeline_stages_pipeline_idx on public.pipeline_stages (pipeline_id, position);

alter table public.pipeline_stages enable row level security;

drop policy if exists "Owner can manage pipeline_stages" on public.pipeline_stages;
create policy "Owner can manage pipeline_stages"
  on public.pipeline_stages for all
  using (
    exists (
      select 1 from public.pipelines p
      join public.launches l on l.id = p.launch_id
      where p.id = pipeline_stages.pipeline_id and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.pipelines p
      join public.launches l on l.id = p.launch_id
      where p.id = pipeline_stages.pipeline_id and l.owner_id = auth.uid()
    )
  );

drop trigger if exists pipeline_stages_set_updated_at on public.pipeline_stages;
create trigger pipeline_stages_set_updated_at
  before update on public.pipeline_stages
  for each row execute procedure public.set_updated_at();


-- ─── 3. EXTENDER LEADS ──────────────────────────────────────────────────────
-- Añade pipeline_id, stage_id, value, tags[], last_activity_at.
-- El status legacy (NEW|CONFIRMED|PURCHASED|CHURNED) se mantiene para
-- compatibilidad con captureLead actual; cuando hay stage_id, ese gana.

alter table public.leads
  add column if not exists pipeline_id uuid references public.pipelines(id) on delete set null,
  add column if not exists stage_id uuid references public.pipeline_stages(id) on delete set null,
  add column if not exists value numeric(10, 2),
  add column if not exists tags text[] default '{}'::text[],
  add column if not exists last_activity_at timestamptz default now();

create index if not exists leads_stage_idx on public.leads (stage_id);
create index if not exists leads_pipeline_idx on public.leads (pipeline_id);
create index if not exists leads_last_activity_idx on public.leads (last_activity_at desc);
create index if not exists leads_tags_idx on public.leads using gin (tags);


-- ─── 4. LEAD_ACTIVITIES ─────────────────────────────────────────────────────
-- Timeline central de la ficha del lead. Cada acción (creación, cambio de
-- stage, nota, email, llamada, form-submit landing) se loggea aquí.

create table if not exists public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  -- Tipos de actividad — extensible
  kind text not null check (kind in (
    'created',
    'form_submit',
    'stage_change',
    'tag_added',
    'tag_removed',
    'note',
    'email_sent',
    'email_opened',
    'email_clicked',
    'call_logged',
    'whatsapp_sent',
    'whatsapp_received',
    'value_changed',
    'imported'
  )),
  payload jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now() not null
);

create index if not exists lead_activities_lead_idx on public.lead_activities (lead_id, created_at desc);
create index if not exists lead_activities_kind_idx on public.lead_activities (kind);

alter table public.lead_activities enable row level security;

drop policy if exists "Owner can manage lead_activities" on public.lead_activities;
create policy "Owner can manage lead_activities"
  on public.lead_activities for all
  using (
    exists (
      select 1 from public.leads ld
      join public.launches l on l.id = ld.launch_id
      where ld.id = lead_activities.lead_id and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.leads ld
      join public.launches l on l.id = ld.launch_id
      where ld.id = lead_activities.lead_id and l.owner_id = auth.uid()
    )
  );

-- Permitir insert público para form_submit (necesario para captureLead público)
drop policy if exists "Public can insert form_submit activity" on public.lead_activities;
create policy "Public can insert form_submit activity"
  on public.lead_activities for insert
  to anon, authenticated
  with check (
    kind = 'form_submit'
    and exists (
      select 1 from public.leads ld
      join public.landings ldn on ldn.launch_id = ld.launch_id
      where ld.id = lead_activities.lead_id
        and ldn.status = 'PUBLISHED'
        and ldn.slug is not null
    )
  );


-- ─── 5. AUTOMATIZACIÓN: stage_change → log actividad ────────────────────────

create or replace function public.log_lead_stage_change()
returns trigger
language plpgsql
security definer
as $$
begin
  if (tg_op = 'UPDATE') and (old.stage_id is distinct from new.stage_id) then
    insert into public.lead_activities (lead_id, kind, payload, created_by)
    values (
      new.id,
      'stage_change',
      jsonb_build_object(
        'from_stage_id', old.stage_id,
        'to_stage_id', new.stage_id
      ),
      auth.uid()
    );
    new.last_activity_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists leads_log_stage_change on public.leads;
create trigger leads_log_stage_change
  before update on public.leads
  for each row execute procedure public.log_lead_stage_change();


-- ─── 6. SEED por launch: si un launch no tiene pipelines, créale uno default ─

create or replace function public.ensure_default_pipeline_for_launch(p_launch_id uuid)
returns uuid
language plpgsql
security definer
as $$
declare
  v_pipeline_id uuid;
  v_launch_name text;
begin
  -- ¿Ya existe alguno?
  select id into v_pipeline_id
  from public.pipelines
  where launch_id = p_launch_id
  order by position asc, created_at asc
  limit 1;

  if v_pipeline_id is not null then
    return v_pipeline_id;
  end if;

  select name into v_launch_name from public.launches where id = p_launch_id;

  insert into public.pipelines (launch_id, name, position, is_default)
  values (p_launch_id, coalesce(v_launch_name, 'Lanzamiento'), 0, true)
  returning id into v_pipeline_id;

  -- Seed de etapas por defecto (mockup §2.12 + GHL standard)
  insert into public.pipeline_stages (pipeline_id, name, position, color) values
    (v_pipeline_id, 'Registrado',         0, 'neutral'),
    (v_pipeline_id, 'Confirmó asistencia', 1, 'blue'),
    (v_pipeline_id, 'Asistió al evento',  2, 'orange'),
    (v_pipeline_id, 'Oferta enviada',     3, 'garnet'),
    (v_pipeline_id, 'Cliente',            4, 'green'),
    (v_pipeline_id, 'Bajó',               5, 'red');

  return v_pipeline_id;
end;
$$;


-- ─── 7. BACKFILL: para launches existentes, crear pipeline default ──────────

do $$
declare
  l record;
  v_pipeline_id uuid;
  v_first_stage_id uuid;
begin
  for l in select id from public.launches loop
    v_pipeline_id := public.ensure_default_pipeline_for_launch(l.id);

    -- Stage "Registrado" (position=0) para asignar a leads sin stage
    select id into v_first_stage_id
    from public.pipeline_stages
    where pipeline_id = v_pipeline_id
    order by position asc
    limit 1;

    -- Asignar pipeline + primera stage a leads existentes que no tengan
    update public.leads
    set pipeline_id = v_pipeline_id,
        stage_id = v_first_stage_id
    where launch_id = l.id and stage_id is null;
  end loop;
end $$;


-- ─── 8. Verificación ────────────────────────────────────────────────────────

select
  'CRM ready' as status,
  (select count(*) from public.pipelines)        as total_pipelines,
  (select count(*) from public.pipeline_stages)  as total_stages,
  (select count(*) from public.leads where stage_id is not null) as leads_with_stage,
  (select count(*) from public.lead_activities)  as total_activities;
