-- AVISOS DE WHOP QUE NO SE PUDIERON COMPLETAR · para no perder ninguna compra.
--
-- ADITIVA Y SEGURA: solo crea una tabla nueva. No toca nada existente.
--
-- Cuando Whop avisa de una compra del Intensivo y el aviso llega sin el
-- correo del comprador (o el alta falla por otro motivo que reintentar no
-- arregla), el aviso entero se guarda aquí con estado 'pendiente'. Desde
-- WildMap se reintenta después (`/api/whop/reintentar`, solo admin), por
-- ejemplo cuando exista la clave de la API de Whop para pedir el correo.
--
-- Solo la clave de servicio la lee y escribe: RLS activa y sin políticas.

create table if not exists public.whop_avisos (
  pago text primary key,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'hecho', 'descartado')),
  motivo text,
  cuerpo jsonb not null,
  intentos integer not null default 1,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

alter table public.whop_avisos enable row level security;
