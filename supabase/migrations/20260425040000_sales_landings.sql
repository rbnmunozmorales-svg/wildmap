-- WildsLaunch — Landing de Venta
-- Tabla paralela a `landings` (que es la captación gratuita) pero específica
-- para la página de VENTA del producto/programa que se muestra al final del
-- evento. Aquí SÍ aparecen precios, módulos del programa, garantía de
-- devolución, opciones de pago y carrito.

create table if not exists public.sales_landings (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null unique references public.launches(id) on delete cascade,

  -- Identidad pública
  slug text unique,
  status public.landing_status not null default 'DRAFT',
  published_at timestamptz,

  -- Configuración visual + countdown del cierre del carrito
  countdown_to timestamptz,
  global_directives text,

  -- Layout (orden + visibilidad + custom blocks)
  blocks jsonb default '[]'::jsonb,

  -- 11 secciones del landing de venta
  hero_venta jsonb default '{}'::jsonb,
  transformacion jsonb default '{}'::jsonb,
  incluye jsonb default '{}'::jsonb,
  modulos_programa jsonb default '{}'::jsonb,
  bonus jsonb default '{}'::jsonb,
  testimonios_venta jsonb default '[]'::jsonb,
  sobre_mi_venta jsonb default '{}'::jsonb,
  pricing jsonb default '{}'::jsonb,
  garantia_venta jsonb default '{}'::jsonb,
  faq_venta jsonb default '[]'::jsonb,
  cta_final_venta jsonb default '{}'::jsonb,

  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists sales_landings_slug_idx
  on public.sales_landings (slug)
  where slug is not null;
create index if not exists sales_landings_status_idx
  on public.sales_landings (status);

alter table public.sales_landings enable row level security;

drop policy if exists "Owner can manage sales_landings" on public.sales_landings;
create policy "Owner can manage sales_landings"
  on public.sales_landings for all
  using (
    exists (
      select 1 from public.launches
      where launches.id = sales_landings.launch_id
        and launches.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches
      where launches.id = sales_landings.launch_id
        and launches.owner_id = auth.uid()
    )
  );

drop policy if exists "Anyone can read published sales_landings"
  on public.sales_landings;
create policy "Anyone can read published sales_landings"
  on public.sales_landings for select
  to anon, authenticated
  using (status = 'PUBLISHED' and slug is not null);

drop trigger if exists sales_landings_set_updated_at on public.sales_landings;
create trigger sales_landings_set_updated_at
  before update on public.sales_landings
  for each row execute procedure public.set_updated_at();

select 'Sales landings schema ready' as status;
