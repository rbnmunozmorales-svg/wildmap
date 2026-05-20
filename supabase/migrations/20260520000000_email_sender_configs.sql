-- WildsLaunch · Email Sender Configs
-- Cada launch puede configurar su propio remitente de email.
-- provider = 'platform' usa el API key de la plataforma (RESEND_API_KEY de env).
-- provider = 'resend'   usa el API key propio del cliente.

create table if not exists public.email_sender_configs (
  id           uuid        primary key default gen_random_uuid(),
  launch_id    uuid        not null references public.launches(id) on delete cascade,
  sender_name  text        not null default 'Mi empresa',
  sender_email text        not null default 'hola@wildslaunch.com',
  reply_to     text,
  provider     text        not null default 'platform'
                           check (provider in ('platform', 'resend')),
  -- Solo se usa cuando provider = 'resend'
  resend_api_key text,
  verified     boolean     not null default false,
  verified_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (launch_id)
);

alter table public.email_sender_configs enable row level security;

drop policy if exists "Owner manage email_sender_configs" on public.email_sender_configs;
create policy "Owner manage email_sender_configs"
  on public.email_sender_configs for all
  using (
    exists (
      select 1 from public.launches l
      where l.id = email_sender_configs.launch_id
        and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.launches l
      where l.id = email_sender_configs.launch_id
        and l.owner_id = auth.uid()
    )
  );

drop trigger if exists email_sender_configs_set_updated_at on public.email_sender_configs;
create trigger email_sender_configs_set_updated_at
  before update on public.email_sender_configs
  for each row execute procedure public.set_updated_at();

-- El cron (service-role) necesita leer la config para saber qué API key usar
grant select on public.email_sender_configs to service_role;
