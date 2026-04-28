-- Calendario de mensajes de WhatsApp del lanzamiento.
-- Sembrado por la IA al entrar al módulo /whatsapp por primera vez.
-- Fechas absolutas calculadas desde event_date + duration + cart_open_days.
-- NO se envían automáticamente — el usuario los copia manualmente.

create table if not exists public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references public.launches(id) on delete cascade,
  position int not null,
  phase text not null check (phase in ('pre_evento', 'evento', 'carrito', 'cierre')),
  kind text not null,
  scheduled_date date not null,
  send_window text not null default 'morning'
    check (send_window in ('morning', 'afternoon', 'evening')),
  title text not null,
  body text not null,
  copied_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists whatsapp_messages_launch_idx
  on public.whatsapp_messages (launch_id, scheduled_date, send_window);

alter table public.whatsapp_messages enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'whatsapp_messages' and policyname = 'wa_owner_select'
  ) then
    create policy wa_owner_select on public.whatsapp_messages
      for select using (
        exists (
          select 1 from public.launches l
          where l.id = whatsapp_messages.launch_id and l.owner_id = auth.uid()
        )
      );
  end if;
  if not exists (
    select 1 from pg_policies
    where tablename = 'whatsapp_messages' and policyname = 'wa_owner_all'
  ) then
    create policy wa_owner_all on public.whatsapp_messages
      for all using (
        exists (
          select 1 from public.launches l
          where l.id = whatsapp_messages.launch_id and l.owner_id = auth.uid()
        )
      ) with check (
        exists (
          select 1 from public.launches l
          where l.id = whatsapp_messages.launch_id and l.owner_id = auth.uid()
        )
      );
  end if;
end $$;
