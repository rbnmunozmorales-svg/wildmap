-- =============================================================
--  LANZAMIENTOS DE EL METODO · 2026 · Ruben Salvaje
--
--  ⚠️ TODOS los valores de aqui salen de datos confirmados por
--  Ruben. Donde no hay confirmacion va NULL, nunca una estimacion.
--  Los NULL estan listados al final para que los completes.
--
--  COMO EJECUTARLO
--    1. Entra en el SaaS con tu cuenta de Google (para que exista
--       tu usuario en auth.users).
--    2. Supabase Dashboard → SQL Editor → pega esto → Run.
--       El script busca tu usuario por email, no hace falta que
--       copies ningun identificador.
-- =============================================================

do $$
declare
  v_owner uuid;
begin

  select id into v_owner
  from auth.users
  where email = 'rbn.munozmorales@gmail.com'
  limit 1;

  if v_owner is null then
    raise exception 'No existe el usuario rbn.munozmorales@gmail.com. Entra una vez en la app antes de ejecutar esto.';
  end if;

  -- ---------------------------------------------------------
  -- ABRIL 2026
  -- Primera campana documentada con publicidad de pago.
  -- Fuente: memoria project_campana_metodo_abril_2026
  -- ---------------------------------------------------------
  insert into public.launch_results (
    owner_id, nombre, fecha_evento, estado, es_referencia,
    inversion_ads, leads, llamadas, ventas, facturacion, notas
  ) values (
    v_owner,
    'El Método · Abril 2026',
    null,                    -- ❓ fecha exacta del taller sin confirmar
    'cerrado', true,
    710.01,                  -- Meta Ads, 25 mar a 23 abr
    70,                      -- registros por pixel (Systeme marcaba 68)
    10,
    4,
    null,                    -- ❓ facturacion sin confirmar
    'Primera campana de pago. CPL 10,14€, el mas alto de la serie. '
    'Hook rate de video 42,1%, muy por encima del rango normal. '
    'Conversion de landing 16,6% sobre trafico de Meta. '
    'PENDIENTE, fecha del taller y facturacion.'
  ) on conflict do nothing;

  -- ---------------------------------------------------------
  -- MAYO 2026
  -- Ventas y facturacion confirmadas por Ruben el 27 jul 2026.
  -- El resto sigue pendiente y por eso va en NULL.
  -- ---------------------------------------------------------
  insert into public.launch_results (
    owner_id, nombre, fecha_evento, fecha_cierre, estado, es_referencia,
    inversion_ads, leads, llamadas, ventas, facturacion,
    objetivo_ventas, objetivo_facturacion, notas
  ) values (
    v_owner,
    'El Método · Mayo 2026',
    '2026-05-22', '2026-05-29',
    'cerrado', true,
    null,                    -- ❓ plan era 2.500€, gasto real sin confirmar
    null,                    -- ❓ objetivo era 190 registros
    null,                    -- ❓ objetivo eran 28 llamadas
    4,                       -- confirmado por Ruben, 27 jul 2026
    10000.00,                -- confirmado
    11, 27500.00,
    'Objetivo declarado, 11 ventas. Reales, 4. '
    'PENDIENTE, inversion real, leads y llamadas.'
  ) on conflict do nothing;

  -- ---------------------------------------------------------
  -- JULIO 2026 · el mejor lanzamiento del ano
  -- Datos completos confirmados el 27 jul 2026.
  -- ---------------------------------------------------------
  insert into public.launch_results (
    owner_id, nombre, fecha_evento, fecha_cierre, estado, es_referencia,
    inversion_ads, leads, llamadas, ventas, facturacion, notas
  ) values (
    v_owner,
    'El Método · Julio 2026',
    '2026-07-17', '2026-07-24',
    'cerrado', true,
    1599.00,
    285,
    12,                      -- 11 nuevas + 1 arrastre de mayo
    5,                       -- 4 del ciclo + 1 arrastre
    12500.00,
    'Mejor lanzamiento del ano. Beneficio bruto 10.901€. '
    'Desglose de conjuntos, FRIO 1.199€ y 210 leads (CPL 5,71€), '
    'LAL 200€ y 52 leads (CPL 3,84€, el mejor), '
    'CALIENTE 200€ y 23 leads (CPL 8,69€). '
    'Anuncio ganador F1 POV, 242 leads (85% del total) a 5,59€. '
    'Retirados F4 y F5 por no rendir. '
    'Asistencia real a los directos, ~20%. '
    'Palanca prioritaria, el ratio de lead a llamada.'
  ) on conflict do nothing;

  -- ---------------------------------------------------------
  -- AGOSTO 2026 · en curso
  -- Se rellena solo cuando cierre la ventana de llamadas.
  -- ---------------------------------------------------------
  insert into public.launch_results (
    owner_id, nombre, fecha_evento, fecha_cierre, estado, es_referencia,
    objetivo_ventas, objetivo_facturacion, notas
  ) values (
    v_owner,
    'El Método · Agosto 2026',
    '2026-08-28', '2026-09-06',
    'en_curso', false,       -- privado hasta que cierre
    8, 20000.00,
    'Objetivo, superar 20.000€ upfront. Publicidad desde el 17 ago. '
    'Calentamiento WhatsApp intenso desde el 20 ago. '
    'Tres palancas de mejora sobre julio, subir asistencia a los '
    'directos, acortarlos a 90-120 min, y calentamiento mas incisivo. '
    'Rellenar inversion, leads, llamadas, ventas y facturacion al cierre.'
  ) on conflict do nothing;

end $$;

-- =============================================================
--  HUECOS QUE FALTAN POR CONFIRMAR
--
--  ABRIL  · fecha del taller, facturacion
--  MAYO   · inversion real en ads, leads, llamadas
--
--  Para rellenarlos:
--    update public.launch_results
--       set inversion_ads = 0000, leads = 000, llamadas = 00
--     where nombre = 'El Método · Mayo 2026';
-- =============================================================
