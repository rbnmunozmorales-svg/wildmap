-- =============================================================
--  RESULTADOS DE LANZAMIENTO
--  Historico de metricas por lanzamiento. Alimenta la seccion
--  RESULTADOS de Mi Negocio y los escenarios de CAPTACION.
--
--  Dos principios:
--   1. Solo se guardan datos CRUDOS (inversion, leads, llamadas,
--      ventas, facturacion). Todo ratio se calcula solo, para que
--      nunca haya dos verdades.
--   2. Un lanzamiento es privado por defecto. Marcar `es_referencia`
--      lo expone SOLO como numeros a traves de la vista publica,
--      jamas el contenido ni los datos del negocio.
-- =============================================================

create table if not exists public.launch_results (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,

  -- Opcional: enlaza con un lanzamiento gestionado dentro de la app.
  -- Los lanzamientos historicos (anteriores al SaaS) van sin enlace.
  launch_id uuid references public.launches(id) on delete set null,

  nombre text not null,
  fecha_evento date,
  fecha_cierre date,

  -- ---- DATOS CRUDOS. Nulos si no estan confirmados. ----
  -- Regla: null significa "no lo sabemos". NUNCA poner un cero ni
  -- una estimacion en lugar de un dato que no se ha confirmado.
  inversion_ads   numeric(12, 2),
  leads           integer,
  asistentes      integer,
  llamadas        integer,
  ventas          integer,
  facturacion     numeric(12, 2),

  -- ---- OBJETIVO declarado por el usuario, no una prediccion ----
  objetivo_ventas      integer,
  objetivo_facturacion numeric(12, 2),

  -- ---- RATIOS. Calculados, nunca escritos a mano. ----
  cpl numeric(12, 2) generated always as (
    case when leads > 0 and inversion_ads is not null
         then round(inversion_ads / leads, 2) end
  ) stored,

  roas numeric(12, 2) generated always as (
    case when inversion_ads > 0 and facturacion is not null
         then round(facturacion / inversion_ads, 2) end
  ) stored,

  coste_por_venta numeric(12, 2) generated always as (
    case when ventas > 0 and inversion_ads is not null
         then round(inversion_ads / ventas, 2) end
  ) stored,

  -- Palanca prioritaria de Ruben: subir este ratio duplica ventas
  -- sin tocar publicidad.
  ratio_lead_llamada numeric(5, 2) generated always as (
    case when leads > 0 and llamadas is not null
         then round((llamadas::numeric * 100) / leads, 2) end
  ) stored,

  ratio_llamada_venta numeric(5, 2) generated always as (
    case when llamadas > 0 and ventas is not null
         then round((ventas::numeric * 100) / llamadas, 2) end
  ) stored,

  -- ---- ESTADO Y VISIBILIDAD ----
  estado text not null default 'cerrado'
    check (estado in ('planificado', 'en_curso', 'cerrado')),

  -- false por defecto: privado. Ver comentario de cabecera.
  es_referencia boolean not null default false,

  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists launch_results_owner_idx
  on public.launch_results (owner_id, fecha_evento desc);
create index if not exists launch_results_referencia_idx
  on public.launch_results (es_referencia) where es_referencia;

-- ---------------- SEGURIDAD ----------------
alter table public.launch_results enable row level security;

drop policy if exists "Owner lee sus resultados" on public.launch_results;
create policy "Owner lee sus resultados"
  on public.launch_results for select
  using (auth.uid() = owner_id);

drop policy if exists "Owner inserta sus resultados" on public.launch_results;
create policy "Owner inserta sus resultados"
  on public.launch_results for insert
  with check (auth.uid() = owner_id);

drop policy if exists "Owner actualiza sus resultados" on public.launch_results;
create policy "Owner actualiza sus resultados"
  on public.launch_results for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Owner borra sus resultados" on public.launch_results;
create policy "Owner borra sus resultados"
  on public.launch_results for delete
  using (auth.uid() = owner_id);

-- ---------------- LA PUERTA PEQUENA ----------------
-- Los salvajes ven NUMEROS de referencia. Nunca el nombre del
-- negocio, ni las notas, ni el owner, ni nada que permita
-- identificar de quien son.
create or replace view public.referencias_lanzamiento
with (security_invoker = false) as
select
  nombre,
  fecha_evento,
  inversion_ads,
  leads,
  asistentes,
  llamadas,
  ventas,
  facturacion,
  cpl,
  roas,
  coste_por_venta,
  ratio_lead_llamada,
  ratio_llamada_venta
from public.launch_results
where es_referencia and estado = 'cerrado';

grant select on public.referencias_lanzamiento to authenticated;

-- updated_at automatico
create or replace function public.touch_launch_results()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists launch_results_touch on public.launch_results;
create trigger launch_results_touch
  before update on public.launch_results
  for each row execute function public.touch_launch_results();
