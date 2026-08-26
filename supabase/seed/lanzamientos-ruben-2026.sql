-- =============================================================
--  LANZAMIENTOS DE EL METODO · 2026 · Ruben Salvaje
--
--  ⚠️ Todos los valores salen de datos marcados como REAL en
--  `Producto/1. EL METODO/comparativa-lanzamientos.html` y de las
--  confirmaciones de Ruben. Donde no hay confirmacion va NULL.
--  Prohibido rellenar un hueco con una estimacion.
--
--  Los ratios (CPL, ROAS, coste por venta) NO se escriben aqui.
--  Los calcula la base de datos a partir de los datos crudos.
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

  delete from public.launch_results
   where owner_id = v_owner
     and nombre like 'El Método · %2026';

  -- ---------------------------------------------------------
  -- ABRIL 2026 · el mas rentable en ROAS, el mas caro en CPL
  -- ---------------------------------------------------------
  insert into public.launch_results (
    owner_id, nombre, fecha_evento, estado, es_referencia,
    inversion_ads, leads, llamadas, ventas, facturacion, notas
  ) values (
    v_owner,
    'El Método · Abril 2026',
    null,
    'cerrado', true,
    710.00,
    70,
    10,
    4,
    10000.00,
    'Primera campana con publicidad de pago. CPL 10,14€, el mas alto '
    'de la serie, pero ROAS ~14x por la baja inversion. '
    'Cierre en llamada 40%. Hook rate de video 42,1%, muy por encima '
    'de lo normal. 49 registros organicos adicionales. '
    'PENDIENTE, fecha exacta del taller.'
  );

  -- ---------------------------------------------------------
  -- MAYO 2026 · mas inversion, peor eficiencia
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
    2500.00,
    209,
    14,
    4,          -- netas, confirmado por Ruben el 27 jul 2026
    10000.00,
    11, 27500.00,
    'Ventas brutas 5, netas 4. Cierre en llamada 35,7%. '
    'Mejor anuncio, AD F2 con 146 leads (88% del total) y 14.093 '
    'interacciones. Estructura de 6 conjuntos con duplicados que '
    'fragmentaban el aprendizaje, con Advantage+ de publico y '
    'presupuesto activados. De ahi salieron los 8 aprendizajes '
    'aplicados en julio. '
    'OJO, la comparativa dice CPL 7,85€ y ROAS 4,48x, pero con '
    '2.500€, 209 registros y 10.000€ facturados salen 11,96€ y '
    '4,00x. Hay que resolver esa contradiccion.'
  );

  -- ---------------------------------------------------------
  -- JULIO 2026 · el mas eficiente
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
    12,         -- 11 nuevas + 1 arrastre de mayo
    5,          -- 4 del ciclo + 1 arrastre
    12500.00,
    'Mejor lanzamiento del ano. Beneficio bruto 10.901€, ROAS 7,82x, '
    'cierre en llamada 41,6%. '
    'Conjuntos, FRIO 1.199€ y 210 leads (CPL 5,71€), LAL 200€ y 52 '
    'leads (CPL 3,84€, el mejor, CPM 20€, frecuencia 1,42), '
    'CALIENTE 200€ y 23 leads (CPL 8,69€, CPM 31,50€, frecuencia '
    '2,32, quema por audiencia pequena). '
    'Anuncio ganador F1 POV, 242 leads (85%) a 5,59€. F4 y F5 no '
    'aportaron, retirados. '
    'Punto debil, asistencia real a los directos ~20%. Esa es la '
    'palanca, no la publicidad.'
  );

  -- ---------------------------------------------------------
  -- AGOSTO 2026 · en curso, privado hasta que cierre
  -- ---------------------------------------------------------
  insert into public.launch_results (
    owner_id, nombre, fecha_evento, fecha_cierre, estado, es_referencia,
    objetivo_ventas, objetivo_facturacion, notas
  ) values (
    v_owner,
    'El Método · Agosto 2026',
    '2026-08-28', '2026-09-06',
    'en_curso', false,
    8, 20000.00,
    'Test de escala mas palancas. Inversion prevista 2.000€, un 25% '
    'mas que julio, buscando un 60% mas de ventas. '
    'Publicidad desde el 17 ago, calentamiento WhatsApp desde el 20. '
    'Dos palancas nuevas, subir asistencia del 20% al 40% y acortar '
    'los directos de 3h a 90-120 min. '
    'Objetivos derivados de ratios reales de julio, 20-24 reservas de '
    'llamada y 40% de cierre. '
    'Rellenar inversion, leads, llamadas, ventas y facturacion al '
    'cerrar la ventana de llamadas el 6 sep.'
  );

end $$;
