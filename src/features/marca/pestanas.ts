/**
 * Las seis pestañas del bloque de Marca.
 *
 * El orden es el de la Masterclass de Marca Personal de Rubén, de
 * dentro hacia fuera: primero por qué existes, después quién eres,
 * después cómo te cuentas, y solo al final cómo te ven. Vestir la
 * marca antes de tener cimientos es la forma más rápida de acabar con
 * un logo bonito y nada que decir.
 */
export const PESTANAS = [
  {
    id: 'proposito',
    nombre: 'Propósito',
    titulo: 'Por qué haces esto',
    apoyo: 'Tu porqué, tu misión y hacia dónde vas.',
  },
  {
    id: 'interna',
    nombre: 'Marca interna',
    titulo: 'Quién eres y contra qué vas',
    apoyo: 'Lo invisible que sostiene todo lo que se ve.',
  },
  {
    id: 'historia',
    nombre: 'Historia',
    titulo: 'Tu credibilidad',
    apoyo: 'De dónde vienes, qué cambió y qué puedes dar hoy.',
  },
  {
    id: 'externa',
    nombre: 'Marca externa',
    titulo: 'Cómo te ven',
    apoyo: 'Lo que el ojo ve antes de que el cerebro entienda.',
  },
  {
    id: 'contenido',
    nombre: 'Sistema de contenido',
    titulo: 'Qué dirás y cada cuánto',
    apoyo: 'Tres conversaciones, un formato, una cadencia que aguantes.',
  },
  {
    id: 'perfil',
    nombre: 'Perfil',
    titulo: 'Donde todo se vuelve visible',
    apoyo: 'Tu bio, tus posts fijados y tus destacadas.',
  },
] as const

export type IdPestana = (typeof PESTANAS)[number]['id']

export const esPestana = (v: string | undefined): v is IdPestana =>
  PESTANAS.some((p) => p.id === v)
