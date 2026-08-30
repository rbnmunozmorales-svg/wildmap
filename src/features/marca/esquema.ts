import { z } from 'zod'

/**
 * La forma EXACTA del brand book, calcada del schema que Rubén ya tenía
 * en api-brandbook.js.
 *
 * Se valida con Zod en vez de confiar en que la IA devuelva bien el
 * JSON: si falta un pilar o un color no es un hex, el SDK reintenta en
 * vez de pintar una pantalla rota.
 */

/**
 * El color va como texto suelto a proposito.
 *
 * La API de salida estructurada de Anthropic no acepta `pattern` ni
 * `minItems` distinto de 0 o 1, asi que las reglas duras no pueden
 * vivir en el esquema. Se exigen en el prompt y se comprueban despues,
 * en `esCoherente`.
 */
const hex = z.string()

export const esquemaBrandbook = z.object({
  factorX: z.object({
    pregunta: z.string(),
    ejemplos: z.array(z.string()),
  }),
  enemigoComun: z.object({
    pregunta: z.string(),
    ejemplos: z.array(z.string()),
  }),
  pilaresMarca: z.object({
    principio: z.string(),
    pilares: z
      .array(
        z.object({
          nombre: z.string(),
          descripcion: z.string(),
          temas: z.array(z.string()),
          porQueTeReconocen: z.string(),
        }),
      ),
  }),
  fotoPerfil: z.object({
    tipo: z.string(),
    fondo: z.string(),
    actitud: z.string(),
    iluminacion: z.string(),
    encuadre: z.string(),
    tipClave: z.string(),
  }),
  bio: z.object({
    linea1: z.string(),
    linea2: z.string(),
    linea3: z.string(),
    linea4: z.string(),
    linkBio: z.string(),
  }),
  postsFijados: z
    .array(
      z.object({
        tipo: z.string(),
        objetivo: z.string(),
        hook: z.string(),
        estructura: z.array(z.string()),
        cierre: z.string(),
      }),
    ),
  destacadas: z
    .array(
      z.object({
        nombre: z.string(),
        emoji: z.string(),
        concepto: z.string(),
        contenido: z.string(),
      }),
    ),
  paleta: z
    .array(
      z.object({
        rol: z.string(),
        significado: z.string(),
        uso: z.string(),
        opciones: z.array(z.object({ nombre: z.string(), hex })),
      }),
    ),
  adn: z.object({
    proposito: z.string(),
    mision: z.string(),
    vision: z.string(),
  }),
  tresPalabras: z.array(
    z.object({ palabra: z.string(), significado: z.string() }),
  ),
  historia3Actos: z.object({
    deDonde: z.string(),
    queCambio: z.string(),
    dondeEstas: z.string(),
  }),
  sistemaContenido: z.object({
    formato: z.string(),
    porQueEseFormato: z.string(),
    cadencia: z.string(),
    primerPaso: z.string(),
  }),
  tipografia: z.object({
    display: z.object({ nombre: z.string(), googleFont: z.string(), razon: z.string() }),
    cuerpo: z.object({ nombre: z.string(), googleFont: z.string(), razon: z.string() }),
    firma: z.object({ nombre: z.string(), googleFont: z.string(), razon: z.string() }),
  }),
})

export type Brandbook = z.infer<typeof esquemaBrandbook>

const HEX = /^#[0-9a-fA-F]{6}$/

/**
 * Lo que el esquema no puede exigir, se comprueba aqui.
 *
 * El prompt pide numeros exactos (3 pilares, 6 destacadas, 5 roles con
 * 3 colores). Si la IA se desvia, la pantalla saldria coja, asi que se
 * detecta y se reintenta en vez de pintarla rota.
 */
export function esCoherente(b: Brandbook): string | null {
  if (b.factorX.ejemplos.length < 3) return 'faltan ejemplos de Factor X'
  if (b.enemigoComun.ejemplos.length < 2) return 'faltan enemigos'
  if (b.pilaresMarca.pilares.length !== 3) return 'los pilares no son 3'
  if (b.postsFijados.length !== 3) return 'los posts fijados no son 3'
  if (b.destacadas.length !== 6) return 'las destacadas no son 6'
  if (b.paleta.length !== 5) return 'los roles de la paleta no son 5'
  if (b.tresPalabras.length !== 3) return 'las tres palabras no son 3'
  for (const rol of b.paleta) {
    if (rol.opciones.length !== 3) return `el rol "${rol.rol}" no trae 3 colores`
    for (const o of rol.opciones) {
      if (!HEX.test(o.hex)) return `"${o.hex}" no es un color valido`
    }
  }
  return null
}

/**
 * Lo que el alumno ELIGE. Esto, y no el brand book, es su marca.
 *
 * La IA propone opciones; aquí quedan las decisiones. Es la diferencia
 * entre tener 15 colores sugeridos y tener UNA paleta.
 */
export interface EleccionesMarca {
  // ── Propósito ──
  proposito: string
  mision: string
  vision: string
  // ── Marca interna ──
  /** El Factor X que elige, tal cual o reescrito por él. */
  factorX: string
  /** El enemigo contra el que se posiciona. */
  enemigo: string
  /** Las 3 palabras por las que quiere que le reconozcan. */
  tresPalabras: string[]
  /** El mensaje que repite siempre: "Yo creo que X, por eso ayudo a Y a Z". */
  mensaje: string
  // ── Historia · la teoría del 20% ──
  /** Los 5 puntos, en el orden de PUNTOS_20. */
  veinte: string[]
  /** El cierre: por qué ayudas a esta gente. */
  puente: string
  /** La historia ya tejida por la IA a partir de los 5 puntos. */
  historiaConectada: string
  // Los tres actos de la version anterior. Se guardan para no perder
  // lo que alguien ya hubiera escrito, pero ya no se piden.
  historiaDeDonde: string
  historiaQueCambio: string
  historiaDondeEstas: string
  /** El baúl: anécdotas que puede contar. Materia prima del contenido. */
  bau: string[]
  // ── Marca externa ──
  /** Un hex elegido por cada rol de la paleta, indexado por el rol. */
  paleta: Record<string, string>
  // ── Sistema de contenido ──
  formato: string
  cadencia: string
}

export const ELECCIONES_VACIAS: EleccionesMarca = {
  proposito: '',
  mision: '',
  vision: '',
  factorX: '',
  enemigo: '',
  tresPalabras: ['', '', ''],
  mensaje: '',
  veinte: ['', '', '', '', ''],
  puente: '',
  historiaConectada: '',
  historiaDeDonde: '',
  historiaQueCambio: '',
  historiaDondeEstas: '',
  bau: ['', '', '', '', ''],
  paleta: {},
  formato: '',
  cadencia: '',
}

/**
 * Normaliza lo guardado antes de usarlo.
 *
 * Un brand book creado con la version anterior no tiene los campos
 * nuevos, y sin esto la pantalla reventaria al leer `bau[0]` de algo
 * que es undefined.
 */
export function completarElecciones(
  e: Partial<EleccionesMarca> | null | undefined,
): EleccionesMarca {
  return {
    ...ELECCIONES_VACIAS,
    ...(e ?? {}),
    tresPalabras: [0, 1, 2].map((i) => e?.tresPalabras?.[i] ?? ''),
    veinte: [0, 1, 2, 3, 4].map((i) => e?.veinte?.[i] ?? ''),
    bau: [0, 1, 2, 3, 4].map((i) => e?.bau?.[i] ?? ''),
    paleta: e?.paleta ?? {},
  }
}
