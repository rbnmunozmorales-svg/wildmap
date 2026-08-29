/**
 * Las seis secciones del bloque de Marca.
 *
 * Cada una es una RUTA propia y vive en el menú de la izquierda, bajo
 * Marca, igual que Avatar y Oferta viven bajo Fundamentos. Estaban
 * como pestañas dentro de la pantalla y eso las escondía: el menú es
 * donde el alumno busca por dónde va.
 *
 * El orden es el de la Masterclass de Marca Personal de Rubén, de
 * dentro hacia fuera: primero por qué existes, después quién eres,
 * después cómo te cuentas, y solo al final cómo te ven. Vestir la
 * marca antes de tener cimientos es la forma más rápida de acabar con
 * un logo bonito y nada que decir.
 */
export const SECCIONES = [
  {
    id: 'proposito',
    nombre: 'Propósito',
    icono: '◎',
    titulo: 'Por qué haces esto',
    apoyo: 'Tu porqué, tu misión y hacia dónde vas.',
  },
  {
    id: 'interna',
    nombre: 'Marca interna',
    icono: '◈',
    titulo: 'Quién eres y contra qué vas',
    apoyo: 'Lo invisible que sostiene todo lo que se ve.',
  },
  {
    id: 'historia',
    nombre: 'Historia',
    icono: '❦',
    titulo: 'Tu credibilidad',
    apoyo: 'De dónde vienes, qué cambió y qué puedes dar hoy.',
  },
  {
    id: 'externa',
    nombre: 'Marca externa',
    icono: '✦',
    titulo: 'Cómo te ven',
    apoyo: 'Lo que el ojo ve antes de que el cerebro entienda.',
  },
  {
    id: 'contenido',
    nombre: 'Sistema de contenido',
    icono: '✎',
    titulo: 'Qué dirás y cada cuánto',
    apoyo: 'Tres conversaciones, un formato, una cadencia que aguantes.',
  },
  {
    id: 'perfil',
    nombre: 'Perfil',
    icono: '◉',
    titulo: 'Donde todo se vuelve visible',
    apoyo: 'Tu bio, tus posts fijados y tus destacadas.',
  },
] as const

export type IdSeccion = (typeof SECCIONES)[number]['id']

export const esSeccion = (v: string | undefined): v is IdSeccion =>
  SECCIONES.some((s) => s.id === v)

export const rutaDe = (id: IdSeccion) => `/marca/${id}`
