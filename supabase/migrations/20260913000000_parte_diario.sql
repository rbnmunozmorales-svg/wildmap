-- EL PARTE DIARIO DE LA CAMPAÑA.
--
-- `launch_results` guarda el recuento FINAL de un lanzamiento, una fila
-- por lanzamiento y escrita al terminar. Sirve para la ficha y para el
-- panel, y no sirve para lo único que salva una campaña: mirar los
-- mismos números todos los días mientras todavía se puede corregir.
--
-- Aquí va eso. Una fila por día y por lanzamiento, con las tres cosas
-- que la persona TIENE que escribir porque no las sabemos: lo que ha
-- gastado, las visitas que dice Business Manager y cuánta gente hay en
-- el grupo. Los registros no se piden: ya están en `leads`, con su
-- fecha, y pedir un dato que ya tenemos es la forma más rápida de que
-- alguien deje de rellenar el parte al tercer día.

create table if not exists public.parte_diario (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  launch_id uuid not null references public.launches(id) on delete cascade,
  fecha date not null,
  -- Los tres números. Van sueltos y no obligatorios: quien no hace
  -- publicidad deja el gasto vacío y el parte sigue teniendo sentido.
  gasto numeric,
  visitas integer,
  grupo integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (launch_id, fecha)
);

create index if not exists parte_diario_launch_fecha
  on public.parte_diario (launch_id, fecha desc);

alter table public.parte_diario enable row level security;

drop policy if exists "parte propio" on public.parte_diario;
create policy "parte propio" on public.parte_diario
  for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop trigger if exists parte_diario_set_updated_at on public.parte_diario;
create trigger parte_diario_set_updated_at
  before update on public.parte_diario
  for each row execute function public.set_updated_at();
