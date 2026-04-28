-- WildsLaunch — Separación clara entre Evento (launch) y Producto (product)
-- El LAUNCH es el evento gratis de captación (taller 3 días, webinar, reto...)
-- El PRODUCT es lo que se vende al final del evento (membresía, curso, mentoría, etc.)

-- 1. Ampliar launches con datos del EVENTO
alter table public.launches
  add column if not exists event_name text,
  add column if not exists event_promise text,
  add column if not exists event_duration_days int default 3
    check (event_duration_days > 0 and event_duration_days <= 14);

-- Backfill: event_name = name para launches existentes
update public.launches
set event_name = name
where event_name is null and name is not null;

-- 2. Nueva tabla products (1:1 con launch, al menos por ahora)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null unique references public.launches(id) on delete cascade,

  -- Identidad del producto
  tipo text not null check (tipo in (
    'formacion_curso',
    'masterclass_taller',
    'membresia_suscripcion',
    'mentoria_consultoria',
    'descargable',
    'programa_resultados',
    'comunidad_privada'
  )),
  nombre text not null,

  -- Qué promete y a quién
  resultado_prometido text,
  para_quien text,
  que_incluye text,

  -- Pricing (el tipo determina cuál es relevante)
  precio_final numeric(10, 2),
  precio_mensual numeric(10, 2),
  precio_anual numeric(10, 2),
  precio_early_bird numeric(10, 2),

  -- Campos específicos por tipo
  duracion_programa text,                 -- formacion_curso, programa_resultados
  duracion_horas numeric(5, 1),           -- masterclass_taller
  periodicidad text check (periodicidad in ('semanal', 'quincenal', 'mensual')),
                                          -- membresia, comunidad
  num_sesiones int check (num_sesiones > 0),     -- mentoria
  modalidad text check (modalidad in ('individual', 'grupo')), -- mentoria
  num_plazas int check (num_plazas > 0),  -- mentoria, programa

  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists products_launch_idx on public.products (launch_id);

alter table public.products enable row level security;

drop policy if exists "Owner can manage products" on public.products;
create policy "Owner can manage products"
  on public.products for all
  using (
    exists (
      select 1 from public.launches
      where launches.id = products.launch_id
        and launches.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches
      where launches.id = products.launch_id
        and launches.owner_id = auth.uid()
    )
  );

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute procedure public.set_updated_at();

-- 3. Backfill: para launches existentes sin product, crear uno por defecto
-- (tipo inferido como formacion_curso por defecto, campos desde launches y onboarding_answers)
insert into public.products (launch_id, tipo, nombre, precio_final, precio_early_bird)
select
  l.id,
  coalesce(
    (select oa.answers->>'tipo_producto' from public.onboarding_answers oa where oa.launch_id = l.id),
    'formacion_curso'
  ),
  l.name,
  l.price_final,
  l.price_early_bird
from public.launches l
where not exists (select 1 from public.products p where p.launch_id = l.id);

select
  'Products migration ready' as status,
  (select count(*) from public.launches) as total_launches,
  (select count(*) from public.products) as total_products;
