-- ─────────────────────────────────────────────────────────────
-- TUS CLIENTES · la primera pieza de 11.100K
--
-- No es un panel de administración de Rubén. Es la tabla de
-- clientes que cada salvaje tendrá en 11.100K, y Rubén es el
-- primero en usarla, con sus alumnos de 11.10K dentro.
--
-- Por eso todo cuelga de `owner_id` y no hay nada de admin: el
-- día que se abra 11.100K, funciona tal cual para cualquiera.
-- ─────────────────────────────────────────────────────────────

create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,

  nombre text not null,
  email text not null,
  telefono text,

  -- Qué te compró. Texto libre porque en 11.100K cada uno vende lo suyo.
  producto text not null default '11.10K',

  -- El dinero. Dos pagos porque así es 11.10K: la mitad al entrar y
  -- la otra mitad cuando el cliente pasa los 10.000€.
  importe_1 numeric(10,2),
  fecha_pago_1 date,
  importe_2 numeric(10,2),
  fecha_pago_2 date,

  -- El día que arranca de verdad, la sesión Brújula. De aquí sale
  -- en qué semana va y cuándo se le acaba el programa.
  inicio date,

  estado text not null default 'nuevo'
    check (estado in ('nuevo', 'admitido', 'activo', 'completado', 'baja')),

  notas text,

  -- Su cuenta, cuando ya se le ha dado acceso. Es lo que ata esta
  -- ficha con su progreso, su facturación y su última entrada.
  usuario_id uuid references auth.users(id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Un correo no puede estar dos veces en la lista de la misma persona.
create unique index if not exists clientes_owner_email_idx
  on public.clientes (owner_id, lower(email));

create index if not exists clientes_owner_idx on public.clientes (owner_id);

alter table public.clientes enable row level security;

drop policy if exists "Cada uno ve los suyos" on public.clientes;
create policy "Cada uno ve los suyos" on public.clientes
  for select using (auth.uid() = owner_id);

drop policy if exists "Cada uno crea los suyos" on public.clientes;
create policy "Cada uno crea los suyos" on public.clientes
  for insert with check (auth.uid() = owner_id);

drop policy if exists "Cada uno cambia los suyos" on public.clientes;
create policy "Cada uno cambia los suyos" on public.clientes
  for update using (auth.uid() = owner_id);

drop policy if exists "Cada uno borra los suyos" on public.clientes;
create policy "Cada uno borra los suyos" on public.clientes
  for delete using (auth.uid() = owner_id);
