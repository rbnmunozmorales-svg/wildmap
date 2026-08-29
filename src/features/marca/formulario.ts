/**
 * Las 8 preguntas del Sistema de Marca.
 *
 * Vienen literales de la herramienta que Rubén ya tenía funcionando
 * (Producto/3. 11.10K/vercel-deploy/brandbook.html). No se reordenan
 * ni se "mejoran": ese formulario ya está validado con clientes.
 */

export interface CampoTexto {
  clave: string
  numero: string
  etiqueta: string
  ayuda: string
  largo?: boolean
}

export const CAMPOS: CampoTexto[] = [
  {
    clave: 'nombre',
    numero: '01',
    etiqueta: 'Nombre o marca personal',
    ayuda: 'Con el que quieres que te conozcan',
  },
  {
    clave: 'instagram',
    numero: '02',
    etiqueta: 'Tu @ de Instagram',
    ayuda: 'Sin la arroba',
  },
  {
    clave: 'dedicacion',
    numero: '03',
    etiqueta: 'A qué te dedicas, en una frase',
    ayuda: 'Como se lo contarías a alguien en un ascensor',
  },
  {
    clave: 'cliente',
    numero: '04',
    etiqueta: 'Tu cliente ideal',
    ayuda: 'Una persona, no un grupo. Con edad y dolor concreto',
    largo: true,
  },
  {
    clave: 'transformacion',
    numero: '05',
    etiqueta: 'La transformación que provocas',
    ayuda: 'De dónde sale y a dónde llega',
    largo: true,
  },
]

/**
 * El Factor X sale de la historia real, así que se pregunta por ella.
 * Sin esto la IA devuelve abstracciones del tipo "tu mirada única", que
 * es exactamente lo que el prompt prohíbe.
 */
export const CAMPO_HISTORIA: CampoTexto = {
  clave: 'historia',
  numero: '06',
  etiqueta: 'Tus hitos y tu historia',
  ayuda:
    'Cifras, récords, trabajos, sitios donde has vivido, momentos que te marcaron. Cuanto más concreto, mejor sale tu Factor X',
  largo: true,
}

export const SENSACIONES_VISUALES = [
  'Minimalista',
  'Lujo / Premium',
  'Orgánico / Natural',
  'Oscuro y elegante',
  'Luminoso y limpio',
  'Vibrante y enérgico',
  'Cálido y terroso',
  'Místico / Espiritual',
  'Editorial / Moda',
  'Tecnológico',
] as const

export const SENSACIONES_TIPOGRAFICAS = [
  'Moderna',
  'Clásica',
  'Elegante / Serif',
  'Fuerte / Impacto',
  'Manuscrita',
  'Minimalista',
] as const

export interface RespuestasMarca {
  nombre: string
  instagram: string
  dedicacion: string
  cliente: string
  transformacion: string
  historia: string
  sensacionVisual: string[]
  colores: string
  sensacionTipografica: string[]
}

export const RESPUESTAS_VACIAS: RespuestasMarca = {
  nombre: '',
  instagram: '',
  dedicacion: '',
  cliente: '',
  transformacion: '',
  historia: '',
  sensacionVisual: [],
  colores: '',
  sensacionTipografica: [],
}
