-- SCS · SISTEMA DE CONTENIDO SALVAJE.
--
-- No es un generador de posts. Es un cerebro de la marca que aprende
-- de la historia, las creencias, los resultados y la forma de hablar
-- de cada persona, y cada domingo devuelve siete piezas listas para
-- grabar sin tener que pensar qué decir.
--
-- Cinco tablas. Nada más. Todas cuelgan de la ficha, no del
-- lanzamiento, porque el brand brain sobrevive a cada evento y no
-- empieza de cero cada tres meses.
--
--   · scs_brain          El cerebro. Poliforme por categoria.
--   · scs_ideas          Banco de ideas detectadas al añadir experiencias.
--   · scs_semanas        Historial de semanas generadas.
--   · scs_piezas_semana  Las siete piezas de cada semana.
--   · scs_feedback       Me gusta / no soy yo, con motivo.
--
-- La tabla poliforme scs_brain evita explotar en diez tablas casi
-- iguales. Cada fila lleva su categoria y su contenido en jsonb.
-- Cuando el sistema esté maduro y una categoria pida su propia forma,
-- se saca a su tabla. Antes es prematuro.

-- 1) EL CEREBRO ---------------------------------------------------------------

create table if not exists public.scs_brain (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references public.fichas_salvajes(id) on delete cascade,
  -- historia · creencia · anticreencia · valor · error · resultado ·
  -- framework · frase · identidad · cliente_ideal · oferta
  categoria text not null,
  titulo text not null,
  -- Contenido variable segun categoria. Ver docs de cada tipo en el
  -- feature src/features/marca/scs/tipos.ts. jsonb para no atarnos a
  -- una forma antes de que el uso real la dibuje.
  contenido jsonb not null default '{}'::jsonb,
  -- De donde viene esta pieza. Sirve para saber si es raiz (poblado
  -- inicial), si la escribio Ruben, si vino de una experiencia o si
  -- nacio de un feedback correctivo.
  fuente text not null default 'manual',
  tags text[] not null default '{}',
  -- Peso que decide cuanto la usa el generador. Sube con me_gusta,
  -- baja con no_soy_yo. Empieza en 1.
  peso real not null default 1.0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists scs_brain_ficha_categoria_idx
  on public.scs_brain (ficha_id, categoria);
create index if not exists scs_brain_ficha_tags_idx
  on public.scs_brain using gin (tags);

-- 2) BANCO DE IDEAS -----------------------------------------------------------

create table if not exists public.scs_ideas (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references public.fichas_salvajes(id) on delete cascade,
  idea text not null,
  tema text,
  creencia text,
  -- La entrada de la que salio, para poder volver a leerla con
  -- contexto cuando la idea entre en una semana.
  fuente text,
  brain_id uuid references public.scs_brain(id) on delete set null,
  -- identificacion · ruptura · autoridad · prueba · conexion · deseo · conversion
  tipo_psicologico text,
  prioridad int not null default 3,  -- 1 mas alta, 5 mas baja
  usada boolean not null default false,
  usada_en_semana uuid,               -- FK se anade despues de crear scs_semanas
  fecha_ultimo_uso timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists scs_ideas_ficha_usada_idx
  on public.scs_ideas (ficha_id, usada);

-- 3) HISTORIAL DE SEMANAS ------------------------------------------------------

create table if not exists public.scs_semanas (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references public.fichas_salvajes(id) on delete cascade,
  anio int not null,
  semana int not null check (semana between 1 and 53),
  generada_at timestamptz not null default now(),
  notas text,
  unique (ficha_id, anio, semana)
);

create index if not exists scs_semanas_ficha_idx
  on public.scs_semanas (ficha_id, anio desc, semana desc);

-- Cerrar el ciclo, ahora que scs_semanas existe.
alter table public.scs_ideas
  add constraint scs_ideas_usada_en_semana_fkey
  foreign key (usada_en_semana) references public.scs_semanas(id) on delete set null;

-- 4) LAS SIETE PIEZAS ---------------------------------------------------------

create table if not exists public.scs_piezas_semana (
  id uuid primary key default gen_random_uuid(),
  semana_id uuid not null references public.scs_semanas(id) on delete cascade,
  dia int not null check (dia between 1 and 7),  -- 1 lunes, 7 domingo
  funcion text not null,  -- identificacion, ruptura, autoridad, prueba, conexion, deseo, conversion
  idea text not null,
  creencia text not null,
  hook text not null,
  guion text[] not null default '{}',
  cierre text,
  -- Trazabilidad al brain, para que el feedback vuelva a las piezas
  -- que originaron el contenido, no solo al output final.
  historia_id uuid references public.scs_brain(id) on delete set null,
  creencia_id uuid references public.scs_brain(id) on delete set null,
  -- generado · publicado · descartado
  estado text not null default 'generado',
  publicado_at timestamptz,
  -- Reservado para cuando entren metricas de IG y YT. Diseñar la
  -- estructura ahora evita migrar la tabla dentro de tres meses.
  metricas jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (semana_id, dia)
);

create index if not exists scs_piezas_semana_estado_idx
  on public.scs_piezas_semana (estado);

-- 5) FEEDBACK ------------------------------------------------------------------

create table if not exists public.scs_feedback (
  id uuid primary key default gen_random_uuid(),
  pieza_id uuid not null references public.scs_piezas_semana(id) on delete cascade,
  -- me_gusta · no_soy_yo
  tipo text not null,
  motivo text,
  -- Que elemento fallo, si es no_soy_yo. Sirve para ajustar el
  -- generador y no volver a repetir el error concreto.
  -- lenguaje · hook · tono · estructura · perspectiva · intensidad
  elemento text,
  created_at timestamptz not null default now()
);

create index if not exists scs_feedback_pieza_idx
  on public.scs_feedback (pieza_id);

-- TRIGGERS DE UPDATED_AT ------------------------------------------------------

create or replace function public.scs_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists scs_brain_touch on public.scs_brain;
create trigger scs_brain_touch
  before update on public.scs_brain
  for each row execute function public.scs_touch_updated_at();

-- RLS -------------------------------------------------------------------------

alter table public.scs_brain          enable row level security;
alter table public.scs_ideas          enable row level security;
alter table public.scs_semanas        enable row level security;
alter table public.scs_piezas_semana  enable row level security;
alter table public.scs_feedback       enable row level security;

-- Politica generica. En este proyecto la ficha_salvaje tiene id = auth.uid()
-- (relacion 1 a 1 con el usuario), asi que la comprobacion es directa
-- sin join. Menos tabla en el path, mas rapido.

create policy scs_brain_owner on public.scs_brain
  for all using (scs_brain.ficha_id = auth.uid())
  with check (scs_brain.ficha_id = auth.uid());

create policy scs_ideas_owner on public.scs_ideas
  for all using (scs_ideas.ficha_id = auth.uid())
  with check (scs_ideas.ficha_id = auth.uid());

create policy scs_semanas_owner on public.scs_semanas
  for all using (scs_semanas.ficha_id = auth.uid())
  with check (scs_semanas.ficha_id = auth.uid());

create policy scs_piezas_owner on public.scs_piezas_semana
  for all using (
    exists (select 1 from public.scs_semanas s
            where s.id = scs_piezas_semana.semana_id and s.ficha_id = auth.uid())
  ) with check (
    exists (select 1 from public.scs_semanas s
            where s.id = scs_piezas_semana.semana_id and s.ficha_id = auth.uid())
  );

create policy scs_feedback_owner on public.scs_feedback
  for all using (
    exists (select 1 from public.scs_piezas_semana p
            join public.scs_semanas s on s.id = p.semana_id
            where p.id = scs_feedback.pieza_id and s.ficha_id = auth.uid())
  ) with check (
    exists (select 1 from public.scs_piezas_semana p
            join public.scs_semanas s on s.id = p.semana_id
            where p.id = scs_feedback.pieza_id and s.ficha_id = auth.uid())
  );
