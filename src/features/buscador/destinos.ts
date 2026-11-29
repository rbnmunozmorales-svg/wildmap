/**
 * A DÓNDE SE PUEDE IR DESDE EL BUSCADOR.
 *
 * Un menú de once módulos está bien para quien ya sabe dónde está
 * cada cosa. Para quien entra el martes buscando "la lista de
 * contactos" es un laberinto: tiene que acordarse de que eso vive
 * dentro de Captación y que allí se llama Personas.
 *
 * Por eso cada sitio trae `claves`: las palabras que una persona
 * escribe de verdad, no como lo llamamos nosotros. Quien busca
 * "página web" no sabe que su página se llama "de captación", y
 * tiene razón en no saberlo.
 *
 * PARA AÑADIR UNA PALABRA: se mete en `claves` del destino que toque
 * y ya. Sin tildes y en minúscula, que la búsqueda las ignora de
 * todas formas. Cuantas más, mejor: aquí sobrar no cuesta nada y
 * faltar deja a alguien sin encontrar lo suyo.
 */
export interface Destino {
  ruta: string
  titulo: string
  /** Dónde vive, para que la persona aprenda el camino y no dependa de esto. */
  donde: string
  /** Lo que alguien escribiría buscando esto. */
  claves: string[]
  /**
   * El módulo al que pertenece, si tiene candado.
   * Sin número, se ve siempre.
   */
  modulo?: number
  /** Solo Rubén. */
  soloAdmin?: boolean
  /** Fuera de WildMap: se abre en otra pestaña. */
  fuera?: boolean
}

export const DESTINOS: Destino[] = [
  // ─── Lo que se usa todos los días ───────────────────────────────
  {
    ruta: '/camino',
    titulo: 'Tu camino',
    donde: 'Tu progreso en los 11 módulos',
    claves: ['camino', 'mapa', 'progreso', 'modulos', 'avance', 'ruta', 'por donde voy', 'inicio', 'principio', 'donde estoy'],
  },
  {
    ruta: '/mi-lanzamiento/checklist',
    titulo: 'Plan de acción',
    donde: 'Evento',
    claves: ['plan', 'plan de accion', 'checklist', 'tareas', 'que hago hoy', 'pendientes', 'lista de tareas', 'siguiente paso'],
    modulo: 5,
  },
  {
    ruta: '/familia',
    titulo: 'Los Salvajes',
    donde: 'La comunidad',
    claves: ['salvajes', 'comunidad', 'companeros', 'gente', 'quien mas esta', 'fichas', 'familia', 'grupo', 'alumnos'],
  },

  // ─── Personas y contactos ───────────────────────────────────────
  {
    ruta: '/crm',
    titulo: 'Personas',
    donde: 'Captación',
    claves: [
      'personas', 'contactos', 'lista de contactos', 'mis contactos', 'base de datos',
      'leads', 'registrados', 'inscritos', 'apuntados', 'quien se ha apuntado',
      'correos', 'emails', 'lista de correos', 'suscriptores', 'agenda', 'crm',
    ],
    modulo: 7,
  },
  {
    ruta: '/crm/pipeline',
    titulo: 'Seguimiento',
    donde: 'Captación · Personas',
    claves: ['seguimiento', 'pipeline', 'embudo', 'por donde va cada uno', 'estado', 'conversaciones'],
    modulo: 7,
  },
  {
    ruta: '/clientes',
    titulo: 'Tus clientes',
    donde: 'Tu negocio',
    claves: ['clientes', 'mis clientes', 'quien me ha pagado', 'cobros', 'pagos', 'facturacion por cliente', 'alumnos de pago'],
  },

  // ─── Su página y su evento ──────────────────────────────────────
  {
    ruta: '/landing/captacion',
    titulo: 'Tu página de captación',
    donde: 'Evento',
    claves: [
      'pagina', 'pagina web', 'mi web', 'web', 'sitio web', 'landing', 'landing page',
      'pagina de registro', 'pagina de captacion', 'donde se apuntan', 'formulario',
      'el enlace de mi pagina', 'mi link', 'publicar', 'pixel', 'pixel de meta',
      'politica de privacidad', 'registro',
    ],
    modulo: 5,
  },
  {
    ruta: '/mi-lanzamiento/evento',
    titulo: 'Tu evento',
    donde: 'Evento',
    claves: ['evento', 'mi evento', 'taller', 'masterclass', 'webinar', 'fecha del evento', 'promesa', 'las tres claves', 'nombre del evento'],
    modulo: 5,
  },
  {
    ruta: '/mi-lanzamiento/parte',
    titulo: 'Los tres números',
    donde: 'Captación',
    claves: ['numeros', 'metricas', 'parte diario', 'cuantos van', 'registros', 'resultados de la campana', 'inversion', 'cpl'],
    modulo: 7,
  },

  // ─── Fundamentos del negocio ────────────────────────────────────
  {
    ruta: '/mi-lanzamiento/oferta',
    titulo: 'Oferta',
    donde: 'Fundamentos',
    claves: ['oferta', 'mi oferta', 'precio', 'que vendo', 'producto', 'programa', 'paquete', 'garantia', 'bonus'],
    modulo: 3,
  },
  {
    ruta: '/mi-lanzamiento/avatar',
    titulo: 'Avatar',
    donde: 'Fundamentos',
    claves: ['avatar', 'cliente ideal', 'a quien vendo', 'publico', 'buyer persona', 'dolores', 'deseos', 'mi gente'],
    modulo: 3,
  },
  {
    ruta: '/mision',
    titulo: 'Mi misión',
    donde: 'Brújula',
    claves: ['mision', 'proposito', 'vision', 'para que', 'decreto', 'mi porque', 'legado'],
    modulo: 1,
  },

  // ─── Marca ──────────────────────────────────────────────────────
  {
    ruta: '/marca/historia',
    titulo: 'Tu historia',
    donde: 'Marca',
    claves: ['historia', 'mi historia', 'storytelling', 'de donde vengo', 'relato', 'biografia'],
    modulo: 4,
  },
  {
    ruta: '/marca/interna',
    titulo: 'Marca interna',
    donde: 'Marca',
    claves: ['marca interna', 'factor x', 'mensaje', 'enemigo comun', 'valores', 'como quiero que me vean', 'posicionamiento'],
    modulo: 4,
  },
  {
    ruta: '/marca/branding',
    titulo: 'Marca externa',
    donde: 'Marca',
    claves: ['marca externa', 'branding', 'colores', 'paleta', 'tipografia', 'fuentes', 'logo', 'identidad visual', 'pantone', 'estetica'],
    modulo: 4,
  },
  {
    ruta: '/marca/contenido',
    titulo: 'Sistema de contenido',
    donde: 'Marca',
    claves: ['contenido', 'calendario de contenido', 'que publico', 'reels', 'instagram', 'publicaciones', 'posts', 'ideas'],
    modulo: 4,
  },

  // ─── Vender ─────────────────────────────────────────────────────
  {
    ruta: '/ventas/ofrenda',
    titulo: 'Guion OFRENDA',
    donde: 'Comunicación y ventas',
    claves: ['ofrenda', 'guion', 'guion de venta', 'llamada', 'llamada de venta', 'sesion estrategica', 'como vender', 'objeciones', 'cerrar', 'script'],
    modulo: 6,
  },
  {
    ruta: '/mi-lanzamiento/calentamiento',
    titulo: 'Qué escribir y cuándo',
    donde: 'Calentamiento',
    claves: ['calentamiento', 'que escribir', 'mensajes', 'whatsapp', 'copys', 'que mando', 'recordatorios', 'avisos del evento'],
    modulo: 8,
  },
  {
    ruta: '/post-lanzamiento',
    titulo: 'Datos del lanzamiento',
    donde: 'Post lanzamiento',
    claves: ['cerrar lanzamiento', 'datos del lanzamiento', 'cuanto he facturado', 'ventas', 'balance', 'como me ha ido'],
    modulo: 10,
  },

  // ─── Directos y formación ───────────────────────────────────────
  {
    ruta: '/directos',
    titulo: 'Directos 11.10K',
    donde: 'Grabaciones de las mentorías',
    claves: ['directos', 'directo', 'mentorias', 'mentoria', 'grabaciones', 'sesiones', 'videos', 'clases en directo', 'la sesion del martes'],
  },
  {
    ruta: '/directos/aura',
    titulo: 'Directos Aura Dorada',
    donde: 'Grabaciones de la comunidad',
    claves: ['aura', 'aura dorada', 'directos de aura', 'comunidad', 'sesiones de aura'],
  },

  // ─── Su cuenta ──────────────────────────────────────────────────
  {
    ruta: '/familia/mi-ficha',
    titulo: 'Mi ficha',
    donde: 'Los Salvajes',
    claves: ['mi ficha', 'mi perfil', 'mi foto', 'presentarme', 'mis datos', 'cambiar mi foto', 'instagram'],
  },
  {
    ruta: '/cuenta',
    titulo: 'Cuenta',
    donde: 'Tus datos y tu contraseña',
    claves: ['cuenta', 'contrasena', 'password', 'mis datos', 'correo', 'ajustes', 'configuracion', 'cerrar sesion'],
  },

  // ─── Fuera de WildMap ───────────────────────────────────────────
  {
    ruta: 'https://chat.whatsapp.com/I7SbhD49IL0KfoVTATl5BN?mode=gi_t',
    titulo: 'WhatsApp de 11.10K',
    donde: 'Se abre en otra pestaña',
    claves: ['whatsapp', 'grupo', 'el grupo', 'chat', 'telegram', 'hablar con los demas'],
    fuera: true,
  },
  {
    ruta: 'https://chat.whatsapp.com/CDkSbEYvNBb7R1F5JGEGAT?mode=gi_t',
    titulo: 'WhatsApp de Aura Dorada',
    donde: 'Se abre en otra pestaña',
    claves: ['whatsapp aura', 'grupo de aura', 'chat de aura'],
    fuera: true,
  },

  // ─── Solo Rubén ─────────────────────────────────────────────────
  { ruta: '/admision', titulo: 'Admisión', donde: 'Solo tú', claves: ['admision', 'admitir', 'dar acceso', 'alta', 'nuevo cliente', 'invitar'], soloAdmin: true },
  { ruta: '/email', titulo: 'Correos', donde: 'Solo tú', claves: ['correos', 'email', 'secuencias', 'flujos'], soloAdmin: true },
  { ruta: '/calendario', titulo: 'Calendario', donde: 'Solo tú', claves: ['calendario', 'agenda', 'citas'], soloAdmin: true },
]

/** Los once módulos de formación, metidos de una vez. */
const FORMACION: Array<[number, string, string, string[]]> = [
  [1, 'brujula', 'Brújula', ['brujula', 'vision', 'decreto', 'modulo 1']],
  [2, 'mindset', 'Mindset', ['mindset', 'mentalidad', 'cabeza', 'creencias', 'modulo 2']],
  [3, 'fundamentos', 'Fundamentos', ['fundamentos', 'bases', 'modulo 3']],
  [4, 'marca', 'Marca personal', ['marca personal', 'marca', 'modulo 4']],
  [5, 'evento', 'Evento', ['formacion del evento', 'modulo 5']],
  [6, 'ventas', 'Comunicación y ventas', ['ventas', 'comunicacion', 'vender', 'modulo 6']],
  [7, 'captacion', 'Captación', ['captacion', 'trafico', 'anuncios', 'ads', 'meta', 'publicidad', 'modulo 7']],
  [8, 'calentamiento', 'Calentamiento', ['formacion de calentamiento', 'modulo 8']],
  [9, 'entrega', 'Entrega', ['entrega', 'impartir', 'dar el evento', 'modulo 9']],
  [10, 'post-evento', 'Post evento', ['post evento', 'despues del evento', 'modulo 10']],
  [11, 'lanzamiento', 'Lanzamiento Pro', ['lanzamiento pro', 'escalar', 'modulo 11']],
]

for (const [numero, id, nombre, claves] of FORMACION) {
  DESTINOS.push({
    ruta: `/formacion/${id}`,
    titulo: `Formación · ${nombre}`,
    donde: `Módulo ${numero}`,
    claves: [...claves, 'formacion', 'clases', 'videos', 'lecciones', 'aprender'],
    modulo: numero,
  })
}

/** Quita las tildes y baja a minúscula, que nadie busca con acentos. */
function limpio(t: string): string {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
}

/**
 * LO QUE ENCAJA CON LO QUE HA ESCRITO.
 *
 * Ordena por lo bien que encaja, no por el orden de la lista: quien
 * escribe "pagina" tiene que ver su página la primera, no la octava.
 *
 * `moduloActual` es el mismo número con el que el menú pone los
 * candados. Un destino de un módulo cerrado NO sale: mandarle a una
 * pantalla que todavía no le toca es peor que no encontrarla.
 */
function puntuar(d: Destino, q: string): number {
  let mejor = 0
  const candidatos = [limpio(d.titulo), ...d.claves.map(limpio)]
  for (const c of candidatos) {
    if (c === q) mejor = Math.max(mejor, 100)
    else if (c.startsWith(q)) mejor = Math.max(mejor, 70)
    else if (c.includes(' ' + q)) mejor = Math.max(mejor, 55)
    else if (c.includes(q)) mejor = Math.max(mejor, 35)
    // "lista contactos" tiene que encontrar "lista de contactos".
    else if (q.split(' ').length > 1 && q.split(' ').every(p => c.includes(p))) {
      mejor = Math.max(mejor, 45)
    }
  }
  return mejor
}

function topeDe(moduloActual: number | null): number {
  return moduloActual === null ? Infinity : Math.max(moduloActual + 1, 2)
}

export function buscarDestinos(
  texto: string,
  opciones: { moduloActual: number | null; esAdmin: boolean },
): Destino[] {
  const q = limpio(texto)
  if (q.length < 2) return []
  const tope = topeDe(opciones.moduloActual)

  return DESTINOS
    .filter(d => !(d.soloAdmin && !opciones.esAdmin))
    .filter(d => !(d.modulo && d.modulo > tope))
    .map(d => ({ d, punto: puntuar(d, q) }))
    .filter(x => x.punto > 0)
    .sort((a, b) => b.punto - a.punto || a.d.titulo.localeCompare(b.d.titulo))
    .slice(0, 8)
    .map(x => x.d)
}

/**
 * LO QUE HABRÍA ENCONTRADO SI YA LE TOCARA.
 *
 * Sin esto, quien va por el módulo 1 y busca "página web" se queda
 * mirando un "no encuentro nada", y lo que concluye es que el
 * buscador no sirve. Y sí sirve: lo que pasa es que esa pantalla
 * todavía no se le ha abierto.
 *
 * Decirle en qué módulo está también enseña el camino. Deja de ser
 * un portazo y pasa a ser un "eso llega en el cinco".
 */
export function destinoCerrado(
  texto: string,
  opciones: { moduloActual: number | null; esAdmin: boolean },
): { titulo: string; modulo: number } | null {
  const q = limpio(texto)
  if (q.length < 2 || opciones.moduloActual === null) return null
  const tope = topeDe(opciones.moduloActual)

  const cerrados = DESTINOS
    .filter(d => !(d.soloAdmin && !opciones.esAdmin))
    .filter(d => !!d.modulo && d.modulo > tope)
    .map(d => ({ d, punto: puntuar(d, q) }))
    .filter(x => x.punto > 0)
    .sort((a, b) => b.punto - a.punto)

  if (!cerrados.length) return null
  return { titulo: cerrados[0].d.titulo, modulo: cerrados[0].d.modulo! }
}
