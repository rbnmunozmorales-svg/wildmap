-- WildsLaunch — Landing Blocks Layout
-- Añade un array ordenado de bloques que controla qué se renderiza en la
-- landing, en qué orden, y qué bloques personalizados extra (texto libre,
-- imagen, espaciador, cita, etc.) ha añadido el usuario al diseño.
-- El esqueleto AI (las 11 secciones) sigue viviendo en sus columnas; este
-- array es solo el LAYOUT (orden + visibilidad + bloques custom).

alter table public.landings
  add column if not exists blocks jsonb default '[]'::jsonb;

select 'Landing blocks column ready' as status;
