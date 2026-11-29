-- =============================================================
--  LA PÁGINA DE CAPTACIÓN DE CADA SALVAJE
--
--  Casi todo lo que la página necesita YA existe: el nombre y la
--  promesa del evento y su fecha están en el lanzamiento, las tres
--  claves en su presentación, y los colores y la tipografía en su
--  marca. Esta tabla guarda solo lo que no vive en ningún otro sitio.
--
--  Por eso el cliente no "construye" una web: sube una foto, pega el
--  enlace de su grupo, y la página ya está hecha.
-- =============================================================

create table if not exists public.paginas_captacion (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  launch_id uuid not null unique references public.launches(id) on delete cascade,

  -- La dirección pública: wildmap.es/e/<slug>
  slug text not null unique,

  /** El subtítulo que tumba la objeción principal. Lo escribe la IA
      desde su avatar y él lo retoca. */
  objecion text not null default '',
  /** Su historia de autoridad, breve, para el último bloque. */
  historia text not null default '',
  /** Su foto, la del bloque de quién imparte el taller. */
  foto_url text,

  publicada boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.paginas_captacion enable row level security;

drop policy if exists "Cada uno ve la suya" on public.paginas_captacion;
create policy "Cada uno ve la suya" on public.paginas_captacion for select
  to authenticated using (auth.uid() = owner_id or public.es_admin());

drop policy if exists "Cada uno crea la suya" on public.paginas_captacion;
create policy "Cada uno crea la suya" on public.paginas_captacion for insert
  to authenticated with check (auth.uid() = owner_id);

drop policy if exists "Cada uno cambia la suya" on public.paginas_captacion;
create policy "Cada uno cambia la suya" on public.paginas_captacion for update
  to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- -------------------------------------------------------------
--  LO QUE VE UN VISITANTE
--
--  Una sola función que junta lo del lanzamiento, la presentación y
--  la marca. El visitante no tiene sesión, así que la tabla no se le
--  abre: solo puede pedir UNA página por su dirección, y solo si está
--  publicada.
-- -------------------------------------------------------------
create or replace function public.pagina_captacion(p_slug text)
returns table (
  evento text,
  promesa text,
  objecion text,
  historia text,
  foto_url text,
  fecha date,
  hora text,
  whatsapp text,
  clave_1 text,
  clave_2 text,
  clave_3 text,
  colores jsonb,
  fuentes jsonb,
  logo_url text
)
language sql
security definer
set search_path = public
as $$
  select
    coalesce(nullif(l.event_name, ''), l.name),
    coalesce(l.event_promise, ''),
    p.objecion,
    p.historia,
    p.foto_url,
    l.event_date,
    l.event_time,
    l.whatsapp_group_url,
    coalesce(pr.clave_1, ''),
    coalesce(pr.clave_2, ''),
    coalesce(pr.clave_3, ''),
    to_jsonb(b.colors),
    to_jsonb(b.fonts),
    b.logo_url
  from public.paginas_captacion p
  join public.launches l on l.id = p.launch_id
  left join public.presentaciones pr on pr.launch_id = p.launch_id
  left join public.brand_identity b on b.launch_id = p.launch_id
  where p.slug = p_slug and p.publicada = true
  limit 1;
$$;

revoke all on function public.pagina_captacion(text) from public;
grant execute on function public.pagina_captacion(text) to anon, authenticated;

-- -------------------------------------------------------------
--  EL REGISTRO
--
--  El visitante no escribe en la tabla de leads: llama a esta función,
--  que decide sola a qué lanzamiento pertenece según la dirección de
--  la página. Así nadie puede meter contactos en la lista de otro
--  aunque conozca su identificador.
-- -------------------------------------------------------------
create or replace function public.registrar_en_evento(
  p_slug text, p_nombre text, p_email text
) returns boolean
language plpgsql security definer set search_path = public as $fn$
declare v_launch uuid;
begin
  if p_nombre is null or length(trim(p_nombre)) < 2 then return false; end if;
  if p_email is null or position('@' in p_email) < 2 or position('.' in split_part(p_email,'@',2)) < 2 then
    return false;
  end if;
  select p.launch_id into v_launch
  from public.paginas_captacion p
  where p.slug = p_slug and p.publicada = true;
  if v_launch is null then return false; end if;
  if exists (select 1 from public.leads where launch_id = v_launch and lower(email) = lower(trim(p_email))) then
    return true;
  end if;
  insert into public.leads (launch_id, full_name, email, source, status)
  values (v_launch, trim(p_nombre), lower(trim(p_email)), 'pagina_captacion', 'NEW');
  return true;
end;
$fn$;

revoke all on function public.registrar_en_evento(text, text, text) from public;
grant execute on function public.registrar_en_evento(text, text, text) to anon, authenticated;
