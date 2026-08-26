-- =============================================================
--  FUNDAMENTOS DE EL METODO · datos reales de Ruben
--
--  Todo lo de aqui sale de la documentacion del negocio (CLAUDE.md,
--  avatar-salvaje.md, casos-exito.html y las memorias del proyecto).
--  Nada esta inventado. Donde no hay dato confirmado, no hay campo.
--
--  El evento es EL METODO. La oferta que se vende dentro es 11.10K.
--
--  Ejecutar en: Supabase Dashboard → SQL Editor
-- =============================================================

do $$
declare
  v_owner uuid;
  v_launch uuid;
begin

  select id into v_owner from auth.users
   where email = 'rbn.munozmorales@gmail.com' limit 1;

  select id into v_launch from public.launches
   where owner_id = v_owner and name = 'El Método' limit 1;

  if v_launch is null then
    raise exception 'No existe el lanzamiento El Método. Ejecuta antes lanzamiento-el-metodo.sql';
  end if;

  -- ---------------------------------------------------------
  --  AVATAR
  --  Avatar confirmado (abril 2026): NO es quien empieza de cero.
  --  Es el emprendedor con negocio caotico, que ya tiene
  --  conocimiento, clientes y algo de audiencia, pero sin sistema.
  --  Julio 2026 lo afino: profesional que YA factura 3-8K/mes.
  -- ---------------------------------------------------------
  delete from public.avatars where launch_id = v_launch;
  insert into public.avatars (launch_id, cliente_ideal, tu_autoridad)
  values (
    v_launch,
    $ci${
      "nombre_ficticio": "Carla, 38",
      "contexto": "Coach o terapeuta con años de experiencia y clientes reales. Factura entre 3.000 y 8.000 euros al mes, pero de forma irregular, y todo depende de que ella esté delante. Tiene conocimiento de sobra y ningún sistema.",
      "dolores": [
        "Tengo meses buenos y meses en cero, y nunca sé cuál me toca",
        "No puedo ganar más sin trabajar más horas, y ya no me quedan horas",
        "Dependo de las sesiones una a una para todo",
        "Llevo años preparándome y sigo sin lanzarme del todo",
        "Creo contenido, cursos y apuntes para sentirme ocupada, pero no vendo"
      ],
      "miedos": [
        "Que descubran que no soy tan buena como parece",
        "Cobrar más y que nadie me lo pague",
        "Haber invertido ya en formación y volver a quedarme igual",
        "Que se me pase el momento mientras otros avanzan"
      ],
      "sueños": [
        "Facturar entre 5.000 y 10.000 euros al mes de forma predecible",
        "Trabajar desde donde quiera, con mis horarios",
        "Dejar de depender de las sesiones una a una",
        "Que me reconozcan como referente en lo mío"
      ],
      "objeciones": [
        "No tengo el dinero",
        "Necesito pensarlo",
        "Ya invertí una vez y no funcionó",
        "No tengo suficientes seguidores",
        "No es el momento"
      ],
      "dónde_está": [
        "Instagram, siguiendo a referentes de su sector",
        "YouTube, buscando cómo estructurar su negocio",
        "Formaciones online que ya compró y no terminó"
      ],
      "palabras_que_usa": [
        "Sé que puedo ayudar a la gente pero no sé cómo hacer que me paguen bien por ello",
        "Llevaba años preparándome y nunca me lanzaba",
        "Tenía el conocimiento pero no el sistema",
        "¿Quién soy yo para cobrar tanto?",
        "Los demás tienen más seguidores, más experiencia y más credibilidad que yo",
        "Llevo meses haciendo cosas y no veo resultados"
      ]
    }$ci$::jsonb,
    $ta${
      "posicionamiento_una_linea": "Ayudo a coaches, terapeutas y mentores a dominar su mente y vivir de su conocimiento, construyendo una marca personal sólida y un negocio digital escalable.",
      "historia_origen": "Nací en Aceuchal, el menor de seis hermanos. A los 26 me fui solo a Londres sin nada resuelto: empecé fregando platos y acabé de técnico en una empresa de ingeniería estructural. En 2019 batí un Récord Guinness corriendo 50 maratones en 50 países en 50 días consecutivos, y escribí un libro contándolo. Después lo invertí todo en Emprendimiento Salvaje y me arruiné. Tuve que reconstruirlo desde cero, y esa segunda vez fue cuando entendí lo que de verdad falta: no es conocimiento, es sistema. Por eso enseño exactamente el orden que a mí no me dio nadie.",
      "pruebas": [
        "Récord Guinness: 50 maratones en 50 países en 50 días consecutivos",
        "Más de 500 mentorías impartidas",
        "Libro publicado, Corre, siente, viaja",
        "13 clientes de 11.10K cerrados en 2026, 32.500 euros de primer pago",
        "Mejor lanzamiento del año: 12.500 euros con 1.599 de inversión publicitaria"
      ],
      "preguntas_para_recopilar_testimonios": [
        "¿Qué problema estabas intentando resolver cuando me encontraste? En tus palabras, no la versión oficial",
        "¿Cuál fue la razón principal por la que decidiste contactarme justo cuando lo hiciste?",
        "Hay otros que ayudan con contenido y marca. ¿Por qué yo en concreto?",
        "¿Qué resultado concreto has conseguido, y en cuánto tiempo?",
        "¿Qué parte del programa te sorprendió?"
      ],
      "señales_visibles": [
        "Récord Guinness verificable",
        "Más de 500 mentorías impartidas",
        "Libro publicado en Amazon",
        "Canal de YouTube documentando el camino en directo",
        "Casos de éxito con nombre y cifras"
      ]
    }$ta$::jsonb
  );

  -- ---------------------------------------------------------
  --  OFERTA: lo que se vende dentro de El Método
  -- ---------------------------------------------------------
  delete from public.ofertas where launch_id = v_launch;
  insert into public.ofertas (
    launch_id, headline, problema, solucion, incluye,
    escasez_urgencia_garantia, nombre_evento, cta, validacion
  ) values (
    v_launch,
    'Los 11 pasos exactos para generar tus primeros 10.000 euros en internet',
    'Tienes el conocimiento, tienes clientes y llevas años preparándote. Lo que no tienes es un sistema. Por eso los meses buenos y los meses en cero se alternan sin que sepas por qué, y por eso sigues cambiando horas por dinero.',
    'El Método 11.10K: cuatro pilares en once semanas. Claridad para definir tu avatar y una oferta irresistible. Activos para crear el contenido que convierte. Ventas para dominar la comunicación y el cierre. Lanzamiento para ejecutar y conseguir tus primeros clientes.',
    $inc$[
      "Academia con los 11 pasos, paso a paso",
      "Mentorías grupales cada semana",
      "Mentorías individuales",
      "Comunidad privada de salvajes",
      "Aura Dorada incluida durante 6 meses"
    ]$inc$::jsonb,
    'Si no consigues los 10.000 euros en 6 meses, sigues dentro gratis hasta conseguirlo. El segundo pago solo lo haces cuando ya los has generado: si no los generas, no lo pagas.',
    'El Método',
    'Reserva tu sesión estratégica',
    'Marta, Mariola, Israel y Miriam. Casos reales con nombre, cifras y proceso documentado.'
  );

  -- ---------------------------------------------------------
  --  MARCA
  -- ---------------------------------------------------------
  delete from public.brand_identity where launch_id = v_launch;
  insert into public.brand_identity (launch_id, colors, fonts, tone)
  values (
    v_launch,
    $col${
      "negro": "#000000",
      "teal": "#244B4B",
      "oro": "#F9CB85",
      "blanco": "#FFFFFF"
    }$col$::jsonb,
    $fon${
      "display": "Bebas Neue",
      "firma": "Dancing Script",
      "cuerpo": "Poppins"
    }$fon$::jsonb,
    'Directo, sin filtros, ofensivo con amor. Empático pero sin condescendencia. Dice lo que el cliente necesita oír, no lo que quiere escuchar. Todo desde experiencia vivida, nunca desde teoría.'
  );

  -- ---------------------------------------------------------
  --  PRODUCTO
  -- ---------------------------------------------------------
  delete from public.products where launch_id = v_launch;
  insert into public.products (
    launch_id, tipo, nombre, resultado_prometido, para_quien,
    que_incluye, precio_final, duracion_programa, modalidad, periodicidad
  ) values (
    v_launch,
    -- 'programa_resultados' es exactamente lo que es 11.10K: el
    -- segundo pago va ligado a que el alumno alcance el resultado.
    'programa_resultados',
    '11.10K',
    'Generar tus primeros 10.000 euros vendiendo lo que ya sabes',
    'Coaches, terapeutas y mentores que ya tienen conocimiento, clientes o algo de audiencia, pero viven en el caos y sin sistema.',
    'Academia con los 11 pasos, mentorías grupales e individuales, comunidad privada y Aura Dorada incluida 6 meses.',
    2500.00,
    '11 semanas, con extensión gratuita hasta lograr el objetivo',
    'grupo',
    'semanal'
  );

end $$;
