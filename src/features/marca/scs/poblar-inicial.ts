/**
 * SCS · AUTO POBLADO INICIAL.
 *
 * Primer arranque, evita empezar con el Brand Brain vacio. Carga
 * piezas verificadas desde la memoria de Ruben, biografia, casos,
 * principios, cliente ideal, ofertas, vocabulario.
 *
 * Se llama UNA vez desde la UI (boton "Poblar desde memoria") o desde
 * un script de setup. Si detecta que ya hay piezas con
 * fuente = 'auto-populated' no vuelve a insertar (idempotente).
 *
 * Todo lo que aqui se guarda esta VERIFICADO en la memoria persistente
 * de Ruben (CLAUDE.md y ficheros memory/*). Cero invencion.
 */

import type { SCSCategoria } from './tipos'

export interface SemillaBrain {
  categoria: SCSCategoria
  titulo: string
  contenido: Record<string, unknown>
  tags: string[]
}

// ──────────────────────────────────────────────────────────────────────────
// IDENTIDAD (1)
// ──────────────────────────────────────────────────────────────────────────

const IDENTIDAD: SemillaBrain[] = [
  {
    categoria: 'identidad',
    titulo: 'Quien es Ruben Salvaje',
    contenido: {
      nombre_real: 'Ruben Munoz Morales',
      nombre_marca: 'Ruben Salvaje',
      origen: 'Aceuchal, Badajoz',
      formacion: 'Master de Arquitectura de Interiores en Espana',
      hitos: [
        '2014, Londres solo con 26 anos, de fregar platos a tecnico en ingenieria estructural',
        '2016, 15 paises y salario duplicado',
        '2019, Record Guinness, 50 maratones en 50 paises en 50 dias',
        '2022, primera ruina completa',
        '2024, primera vez que factura consistente',
        '2026, vive en Lombok con Anha',
      ],
      libro: 'Corre, siente, viaja (2019)',
      lo_que_hace: 'Ayuda a coaches, terapeutas y mentores a dominar su mente y vivir de su conocimiento',
      por_que: 'Enseñar herramientas mentales para que la gente reconozca su grandeza y se comparta con Ofensivo Amor',
    },
    tags: ['identidad', 'biografia', 'raiz'],
  },
]

// ──────────────────────────────────────────────────────────────────────────
// HISTORIAS (10 verificadas)
// ──────────────────────────────────────────────────────────────────────────

const HISTORIAS: SemillaBrain[] = [
  {
    categoria: 'historia',
    titulo: 'Record Guinness 2019',
    contenido: {
      que_ocurrio: '50 maratones en 50 paises en 50 dias consecutivos',
      contexto: 'Preparacion mental de casi un ano previa a la gesta',
      problema: 'Nadie lo habia hecho, no habia mapa',
      decision: 'Aceptar la incomodidad como camino',
      resultado: 'Record homologado por Guinness',
      aprendizaje: 'Lo extraordinario no es fisico, es mental sostenido en el tiempo',
      emocion: 'Vertigo y calma a la vez',
    },
    tags: ['guinness', 'record', 'disciplina', 'mentalidad', 'historia-madre'],
  },
  {
    categoria: 'historia',
    titulo: 'Londres 2014, de fregar platos a ingenieria',
    contenido: {
      que_ocurrio: 'A los 26 anos se fue solo a Londres sin ingles, empezo fregando platos, termino como tecnico en empresa de ingenieria estructural',
      contexto: 'Se sentia estancado en Espana, sin futuro visible',
      decision: 'Coger un vuelo solo sin plan B',
      resultado: 'Duplico su vida en un ano',
      aprendizaje: 'El entorno decide el techo, cambiar entorno cambia todo',
    },
    tags: ['londres', 'entorno', 'accion', 'valentia'],
  },
  {
    categoria: 'historia',
    titulo: 'Folio en blanco 2015',
    contenido: {
      que_ocurrio: 'Un dia se sento con un folio en blanco y se hizo dos preguntas, personal y profesional, escribio los objetivos',
      contexto: 'Ya en Londres pero perdido',
      decision: 'Escribir las preguntas exactas y contestarlas',
      resultado: 'Marco su rumbo para todo el ano siguiente',
      aprendizaje: 'La claridad no viene sola, hay que sentarse y escribirla',
    },
    tags: ['claridad', 'objetivos', 'folio', 'ritual'],
  },
  {
    categoria: 'historia',
    titulo: 'Bar irlandes Edimburgo 2016',
    contenido: {
      que_ocurrio: 'Primer viaje solo a Edimburgo, entro en un bar irlandes, conversacion con un desconocido que le cambio la perspectiva',
      contexto: 'Recien salido de la comodidad, poniendo a prueba viajar solo',
      aprendizaje: 'Los momentos que mas te cambian ocurren fuera del plan',
    },
    tags: ['viaje', 'edimburgo', 'incomodidad', 'conexion'],
  },
  {
    categoria: 'historia',
    titulo: '15 paises en 2016',
    contenido: {
      que_ocurrio: 'Cumplio el objetivo del folio, visito 15 paises en un ano y duplico su salario',
      aprendizaje: 'Escribir el objetivo y decidir es la mitad del camino',
    },
    tags: ['objetivos', 'viaje', 'salario'],
  },
  {
    categoria: 'historia',
    titulo: 'Primera ruina 2022',
    contenido: {
      que_ocurrio: 'Invirtio todo lo que tenia en Emprendimiento Salvaje, se arruino completamente',
      decision: 'No rendirse, reconstruir desde cero',
      resultado: 'Volvio a levantar el negocio y hoy es mas solido',
      aprendizaje: 'La ruina no es el final, es el filtro que separa quien se queda de quien se va',
    },
    tags: ['ruina', 'reconstruccion', 'reinvencion'],
  },
  {
    categoria: 'historia',
    titulo: 'Conoce a Anha en Madrid',
    contenido: {
      que_ocurrio: 'Post ruina, en Madrid, conoce a su pareja Anha',
      aprendizaje: 'Cuando dejas de perseguir, llega lo que tenia que llegar',
    },
    tags: ['anha', 'pareja', 'no-necesidad'],
  },
  {
    categoria: 'historia',
    titulo: 'Lombok 2026',
    contenido: {
      que_ocurrio: 'Desde 17 junio 2026 vive en Senggigi, Lombok, con Anha',
      escenas: [
        'Primera manana corriendo por la playa',
        'Chiste con Anha del hotel',
        'El chaval del hotel',
        'La villa del vecino que compraron sin verla',
      ],
      frase_madre: 'Primero el paso, despues se abren las aguas',
    },
    tags: ['lombok', 'anha', 'presente'],
  },
  {
    categoria: 'historia',
    titulo: 'Caso Miriam, principio del permiso',
    contenido: {
      que_ocurrio: 'Miriam llevaba 2 anos cobrando 60 euros por sesion. Pregunta, quien soy yo para cobrar tanto. Le hice una sola pregunta. Un mes despues cerro su primera venta de 1.500 euros.',
      aprendizaje: 'No cambio lo que hacia, cambio lo que se atrevio a pedir',
    },
    tags: ['miriam', 'permiso', 'precios', 'caso'],
  },
  {
    categoria: 'historia',
    titulo: 'Master Arquitectura, primer dia de clase',
    contenido: {
      que_ocurrio: 'Primer dia de master de Arquitectura de Interiores, compañeros profesionales de Mexico, Republica Dominicana, Brasil y Europa, se dio cuenta de su ignorancia real',
      aprendizaje: 'El entorno mantiene tu estandar bajo o alto sin que te des cuenta',
    },
    tags: ['master', 'entorno', 'estandar'],
  },
]

// ──────────────────────────────────────────────────────────────────────────
// CREENCIAS (6)
// ──────────────────────────────────────────────────────────────────────────

const CREENCIAS: SemillaBrain[] = [
  {
    categoria: 'creencia',
    titulo: 'Manifestar por expansion desde la no necesidad',
    contenido: {
      enunciado: 'No quiero mas, manifiesto por expansion constante desde la no necesidad',
      por_que: 'Necesitar ahuyenta. La calma imanta. Toda venta, relacion y dinero funcionan igual',
      ejemplo: 'El cliente que necesita cerrar la venta, no cierra. El que sirve sin necesitar, cierra',
    },
    tags: ['no-necesidad', 'decreto', 'manifestacion'],
  },
  {
    categoria: 'creencia',
    titulo: 'Principio del voto de identidad',
    contenido: {
      enunciado: 'Cada accion es un voto a favor de la identidad actual o de la deseada',
      por_que: 'La identidad no cambia de golpe, se cambia voto a voto',
      ejemplo: 'Si te levantas a las 6 y entrenas, votas por el tu fuerte. Si abres Instagram, votas por el que se queja de no tener tiempo',
    },
    tags: ['voto', 'identidad', 'habitos'],
  },
  {
    categoria: 'creencia',
    titulo: 'El mentor no desaparece en la maxima expansion',
    contenido: {
      enunciado: 'Cuando el alumno lanza, mas necesita al mentor. Y ahi la mayoria desaparecen',
      por_que: 'Emerge de los casos Marta y Mariola',
      uso: 'Diferenciador clave de 11.10K',
    },
    tags: ['mentor', '11-10k', 'diferenciador'],
  },
  {
    categoria: 'creencia',
    titulo: 'Principio del permiso',
    contenido: {
      enunciado: 'Cuando pagas un high ticket, te permites cobrarlo',
      por_que: 'La barrera del precio no es tecnica, es identitaria',
      ejemplo: 'Miriam paso de cobrar 60 a 1500 el mismo mes que se dio permiso',
    },
    tags: ['permiso', 'precios', 'high-ticket'],
  },
  {
    categoria: 'creencia',
    titulo: 'Bienes buenos y bienes malos',
    contenido: {
      malos: ['sexo', 'dinero', 'exito'],
      buenos: ['virtud', 'verdad', 'integridad', 'respeto', 'excelencia', 'orden', 'armonia'],
      regla: 'En copy nunca vender malos como fin, siempre como consecuencia de los buenos',
    },
    tags: ['brujula', 'filosofia', 'bienes'],
  },
  {
    categoria: 'creencia',
    titulo: 'La accion trae la claridad',
    contenido: {
      enunciado: 'La claridad no viene antes de la accion, viene despues',
      por_que: 'Esperar a estar listo es no empezar nunca',
    },
    tags: ['accion', 'claridad'],
  },
]

// ──────────────────────────────────────────────────────────────────────────
// ANTICREENCIAS (4)
// ──────────────────────────────────────────────────────────────────────────

const ANTICREENCIAS: SemillaBrain[] = [
  {
    categoria: 'anticreencia',
    titulo: 'Necesitas mas seguidores para vender',
    contenido: {
      enunciado_popular: 'Cuando tenga X seguidores, entonces vendere',
      por_que_es_falso: 'Con 500 seguidores bien filtrados se puede vender formacion de 2500 euros',
      posicion_ruben: 'El problema no son los seguidores, es lo que haces con los que tienes',
    },
    tags: ['anti-crecimiento', 'ventas'],
  },
  {
    categoria: 'anticreencia',
    titulo: 'Bajar el precio para atraer mas gente',
    contenido: {
      enunciado_popular: 'Si bajo el precio, entrara mas gente',
      por_que_es_falso: 'Bajar el precio atrae al peor cliente. Al que regatea, al que no valora',
      posicion_ruben: 'El precio alto filtra al que esta listo para transformarse',
    },
    tags: ['anti-descuento', 'precios'],
  },
  {
    categoria: 'anticreencia',
    titulo: 'Necesito mas formacion antes de lanzar',
    contenido: {
      enunciado_popular: 'Necesito mas formacion antes de lanzar mi programa',
      por_que_es_falso: 'La formacion se convirtio en tu escondite para no exponerte',
      posicion_ruben: 'Deja de aprender. Empieza a cobrar',
    },
    tags: ['anti-estudiar-mas', 'lanzar'],
  },
  {
    categoria: 'anticreencia',
    titulo: 'El amor propio es spa y velas',
    contenido: {
      enunciado_popular: 'El amor propio son dias de spa y vino',
      por_que_es_falso: 'Eso es marketing. El amor propio es poner estandares altos y no bajarlos jamas',
      posicion_ruben: 'El amor propio huele a decisiones incomodas, no a lavanda',
    },
    tags: ['anti-selfcare-blando', 'estandares'],
  },
]

// ──────────────────────────────────────────────────────────────────────────
// VALORES (5)
// ──────────────────────────────────────────────────────────────────────────

const VALORES: SemillaBrain[] = [
  {
    categoria: 'valor',
    titulo: 'Responsabilidad total',
    contenido: {
      que_significa: 'Nadie va a salvarte, solo tu',
      en_decisiones_reales: 'No culpar al mercado, ni al gobierno, ni al pasado. Aceptar 100 % que la vida es lo que tu hagas con ella',
    },
    tags: ['responsabilidad', 'valor-raiz'],
  },
  {
    categoria: 'valor',
    titulo: 'Accion masiva',
    contenido: {
      que_significa: 'La claridad viene de la accion, no de la planificacion infinita',
      en_decisiones_reales: 'Ante duda, ejecutar y ajustar en marcha en vez de perfeccionar antes',
    },
    tags: ['accion', 'ejecucion'],
  },
  {
    categoria: 'valor',
    titulo: 'Disciplina',
    contenido: {
      que_significa: 'La libertad se construye con disciplina, no a pesar de ella',
      en_decisiones_reales: 'Ritual matutino, entreno diario, no negociables sostenidos por anos',
    },
    tags: ['disciplina', 'habitos'],
  },
  {
    categoria: 'valor',
    titulo: 'Autenticidad',
    contenido: {
      que_significa: 'Directo, sin filtros, Ofensivo con Amor',
      en_decisiones_reales: 'Decir lo que el cliente necesita oir, no lo que quiere escuchar',
    },
    tags: ['autenticidad', 'ofensivo-amor'],
  },
  {
    categoria: 'valor',
    titulo: 'Expansion constante',
    contenido: {
      que_significa: 'La incomodidad es el camino',
      en_decisiones_reales: 'Elegir siempre la opcion que asusta un poco, no la que da paz falsa',
    },
    tags: ['expansion', 'incomodidad'],
  },
]

// ──────────────────────────────────────────────────────────────────────────
// FRAMEWORKS (6)
// ──────────────────────────────────────────────────────────────────────────

const FRAMEWORKS: SemillaBrain[] = [
  {
    categoria: 'framework',
    titulo: 'Metodo OFRENDA de ventas',
    contenido: {
      nombre: 'OFRENDA',
      descripcion: 'Sistema propio para llamadas 1 a 1',
      estructura: '21 preguntas en 7 fases',
      fases: ['Objetivo', 'Frenos racionales', 'Frenos emocionales', 'Nueva identidad', 'Destino', 'Antivision', 'Cierre'],
      filosofia: 'Sirve, no convence',
      donde_se_enseña: 'M04 de 11.10K',
    },
    tags: ['ofrenda', 'ventas', 'metodo-propio'],
  },
  {
    categoria: 'framework',
    titulo: 'Arquitectura de Influencia',
    contenido: {
      nombre: 'Arquitectura de Influencia',
      descripcion: 'Instafunnel de 4 capas que se enseña en el Dia 1 de El Metodo',
      capas: ['Problema', 'Solucion', 'Mentalidad', 'Venta'],
      guino_biografico: 'Ruben fue arquitecto de interiores',
    },
    tags: ['arquitectura-influencia', 'metodo', 'el-metodo'],
  },
  {
    categoria: 'framework',
    titulo: 'Los 4 ingredientes de toda oferta',
    contenido: {
      nombre: '4 Ingredientes',
      ingredientes: [
        'Lo que el avatar mas desea',
        'Facil, evidente y razonable',
        'Sin riesgo',
        'En tiempo claro',
      ],
      uso: 'Criterio de auditoria de cualquier oferta',
    },
    tags: ['oferta', '4-ingredientes'],
  },
  {
    categoria: 'framework',
    titulo: 'Los 4 motores de persuasion',
    contenido: {
      nombre: '4 Motores',
      motores: [
        'Añadir bueno si actua',
        'Quitar malo si actua',
        'Añadir malo si no actua',
        'Quitar bueno si no actua',
      ],
      cuando: 'En el momento de la decision',
    },
    tags: ['persuasion', '4-motores'],
  },
  {
    categoria: 'framework',
    titulo: 'Decreto Salvaje',
    contenido: {
      nombre: 'Decreto Salvaje',
      estructura: 'Yo Ruben Salvaje, me siento pleno, feliz y agradecido ahora que...',
      areas: ['Riqueza', 'Cuerpo', 'Familia', 'Referente', 'Libertad'],
      esencia: 'No lo necesito para ser quien soy. Lo manifiesto porque soy quien soy',
      imagen_ancla: 'Viajando en primera clase a Bali con Anha embarazada',
    },
    tags: ['decreto', 'identidad', 'manifestacion'],
  },
  {
    categoria: 'framework',
    titulo: 'Ritual matutino con El Sabio, 22 minutos',
    contenido: {
      nombre: 'El Sabio',
      duracion: '22 minutos',
      pasos: ['Apertura, desde donde te despiertas hoy', 'Identidad, quien soy hoy', 'Nucleo, que pide ser mirado', 'Accion desde quien soy', 'Claridad objetivos del dia'],
      voz: 'Ofensivo Amor directo',
    },
    tags: ['ritual', 'matutino', 'sabio'],
  },
]

// ──────────────────────────────────────────────────────────────────────────
// FRASES Y LENGUAJE (5)
// ──────────────────────────────────────────────────────────────────────────

const FRASES: SemillaBrain[] = [
  {
    categoria: 'frase',
    titulo: 'Ofensivo Amor',
    contenido: {
      expresion: 'Con Ofensivo Amor',
      cuando_la_uso: 'Cierre de cada email y de conversaciones directas donde hace falta decir la verdad sin blandenguerias',
      significado: 'Decir lo que el cliente necesita oir, no lo que quiere escuchar',
    },
    tags: ['ofensivo-amor', 'firma', 'voz'],
  },
  {
    categoria: 'frase',
    titulo: 'Obra de arte',
    contenido: {
      expresion: 'Obra de arte',
      cuando_la_uso: 'La formacion que crea cada alumno de 11.10K. Gratuita = evento. De pago = formacion vendida',
    },
    tags: ['obra-de-arte', '11-10k', 'vocabulario'],
  },
  {
    categoria: 'frase',
    titulo: 'Los salvajes',
    contenido: {
      expresion: 'los salvajes',
      cuando_la_uso: 'Los alumnos de 11.10K se llaman los salvajes',
    },
    tags: ['salvajes', 'vocabulario', 'comunidad'],
  },
  {
    categoria: 'frase',
    titulo: 'Primero el paso, despues se abren las aguas',
    contenido: {
      expresion: 'Primero el paso, despues se abren las aguas',
      cuando_la_uso: 'Cuando alguien dice que espera a tener claridad antes de actuar',
      origen: 'Frase madre de la etapa Lombok 2026',
    },
    tags: ['accion', 'lombok', 'frase-madre'],
  },
  {
    categoria: 'frase',
    titulo: 'Prohibidas expresiones IA',
    contenido: {
      tipo: 'palabras vetadas',
      lista: [
        'en un mundo cada vez mas',
        'dejame decirte algo',
        'aqui esta la verdad',
        'esto lo cambia todo',
        'la clave esta en',
        'y aqui viene lo interesante',
        'el metodo aburrido',
      ],
      motivo: 'Suenan a IA o a coach generico. No son mi forma de hablar',
    },
    tags: ['veto', 'anti-ia', 'lenguaje'],
  },
]

// ──────────────────────────────────────────────────────────────────────────
// CLIENTE IDEAL (1)
// ──────────────────────────────────────────────────────────────────────────

const CLIENTE_IDEAL: SemillaBrain[] = [
  {
    categoria: 'cliente_ideal',
    titulo: 'Coach terapeuta mentor 30-50 con techo en el 1 a 1',
    contenido: {
      demografia: '30-50 anos, mayoria mujeres, tambien hombres',
      ocupacion: 'Coaches, terapeutas, mentores, consultores, psicologos',
      situacion: 'Ya tienen conocimiento y experiencia, dan sesiones 1 a 1',
      ingresos_actuales: '0 a 2000 euros al mes de forma inconsistente',
      dolores_visibles: ['Ingresos inconsistentes', 'Techo de cristal', 'Sindrome del impostor', 'Parálisis por analisis', 'Comparación constante', 'Autoengaño productivo'],
      dolores_invisibles: [
        'Envidia contenida al ver colegas lanzar',
        'Sensacion de fraude por llevar años preparandose y no cobrar',
        'Soledad profesional',
        'Culpa por querer ganar mas siendo terapeuta',
        'Cansancio de cargar dolores ajenos',
        'Miedo a la mirada del gremio',
      ],
      deseos_visibles: ['Facturar 5000 a 10000 al mes consistente', 'Trabajar desde cualquier sitio', 'Dejar de depender del 1 a 1'],
      deseos_invisibles: ['Trabajar 4 dias', 'Poder decir no a un cliente', 'Volver a sentir ilusion', 'Cobrar bien sin pedir perdon'],
      frase_tipo: 'Se que puedo ayudar a la gente pero no se como hacer que me paguen bien por ello',
    },
    tags: ['avatar', 'cliente-ideal', '11-10k'],
  },
]

// ──────────────────────────────────────────────────────────────────────────
// OFERTAS (3)
// ──────────────────────────────────────────────────────────────────────────

const OFERTAS: SemillaBrain[] = [
  {
    categoria: 'oferta',
    titulo: 'Aura Dorada, comunidad membership',
    contenido: {
      nombre: 'Aura Dorada',
      precio: '150 euros al mes',
      promesa: 'Comunidad para trabajar mentalidad, disciplina y marca personal',
      formato: 'Mentorias grupales + comunidad Telegram + formacion en Systeme.io',
      avatar: 'Cualquier persona que quiera trabajar mentalidad, 25 a 50',
      diferenciadores: ['La familia salvaje', 'Los habitos alineados a identidad', 'La reinterpretacion de la adversidad'],
    },
    tags: ['aura-dorada', 'membership'],
  },
  {
    categoria: 'oferta',
    titulo: '11.10K, formacion estrella',
    contenido: {
      nombre: '11.10K',
      nombre_completo: 'Los 11 pasos exactos para generar tus primeros 10.000 euros en internet',
      precio: '2990 upfront + 2000 al alcanzar los 10.000 euros',
      total: '4990 euros',
      duracion: '11 semanas',
      garantia: 'Si no consigue los 10.000 en 6 meses, sigue gratis hasta conseguirlo',
      diferenciador: 'El mentor no desaparece en el momento de maxima expansion',
      para_quien: 'Coaches, terapeutas y mentores con menos de 20K seguidores',
    },
    tags: ['11-10k', 'formacion', 'high-ticket'],
  },
  {
    categoria: 'oferta',
    titulo: '11.100K, escalado a 100K anuales',
    contenido: {
      nombre: '11.100K',
      precio: '5000 upfront + 5000 al superar los 50.000 de facturacion',
      total: '10.000 euros',
      acceso: 'Solo para clientes que completaron 11.10K y alcanzaron el objetivo',
      promesa: 'Estructurar el negocio para llegar a 100.000 al año',
    },
    tags: ['11-100k', 'escalado'],
  },
]

// ──────────────────────────────────────────────────────────────────────────
// EXPORT UNIFICADO
// ──────────────────────────────────────────────────────────────────────────

/** Todas las semillas del arranque inicial. 41 piezas en total. */
export const SEMILLAS_INICIALES: SemillaBrain[] = [
  ...IDENTIDAD,
  ...HISTORIAS,
  ...CREENCIAS,
  ...ANTICREENCIAS,
  ...VALORES,
  ...FRAMEWORKS,
  ...FRASES,
  ...CLIENTE_IDEAL,
  ...OFERTAS,
]
