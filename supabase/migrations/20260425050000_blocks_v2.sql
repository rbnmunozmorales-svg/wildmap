-- WildsLaunch — Editor V2: Systeme híbrido
-- Una sola columna `blocks_v2 jsonb` que contiene una lista ordenada de
-- bloques tipados (discriminated union por type). Reemplaza al modelo
-- "11 secciones fijas + bloques custom encima".

alter table public.landings
  add column if not exists blocks_v2 jsonb default '[]'::jsonb;

alter table public.sales_landings
  add column if not exists blocks_v2 jsonb default '[]'::jsonb;

select 'Blocks V2 schema ready' as status;
