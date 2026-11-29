/**
 * SCS · GENERADOR.
 *
 * El motor de IA que hace dos cosas:
 *
 *   1. estructurarExperiencia(texto)
 *        Recibe algo natural que ha escrito Ruben ("hoy un cliente me
 *        dijo que...") y devuelve categoria + titulo + contenido +
 *        tags + ideas para el banco. La IA no inventa, solo organiza.
 *
 *   2. generarSemanaCompleta({ brain, ideas, historialReciente })
 *        Recibe el brand brain entero y devuelve las 7 piezas de la
 *        semana con estructura psicologica L a D, reading level 5 y
 *        voz Salvaje.
 *
 * Este fichero NO es 'use server'. Se importa desde acciones.ts que si
 * lo es. Regla del proyecto, un fichero use server solo exporta
 * funciones (una const ahi revienta en runtime).
 *
 * ⛔ REGLA DURA DE LOS ESQUEMAS (19 sep 2026, costo dos pantallas muertas).
 *
 * La salida estructurada de Anthropic RECHAZA el esquema entero, con un
 * 400 instantaneo, si encuentra cualquiera de estas palabras:
 *
 *   · minItems / maxItems      → z.array(...).min() .max() .length()
 *   · minimum / maximum        → z.number().int()  (zod v4 lo expande solo)
 *   · propertyNames            → z.record(...)
 *
 * O sea, aqui los esquemas van DESNUDOS: z.string(), z.number(),
 * z.array(z.string()), z.enum([...]) y .nullable(). Los limites se
 * piden en el prompt y se imponen en codigo despues, con recortar() y
 * normalizarPiezas(). Nunca en el esquema.
 */

import { generateObject } from 'ai'
import { z } from 'zod'
import { pickModel } from '@/features/ai/services/aiClient'
import type { SCSBrain, SCSIdea } from './tipos'

// ──────────────────────────────────────────────────────────────────────────
// 1) ESTRUCTURAR EXPERIENCIA
// ──────────────────────────────────────────────────────────────────────────

const CATEGORIAS_VALIDAS = [
  'identidad',
  'historia',
  'creencia',
  'anticreencia',
  'valor',
  'error',
  'resultado',
  'framework',
  'frase',
  'cliente_ideal',
  'oferta',
] as const

const TIPOS_PSICOLOGICOS = [
  'identificacion',
  'ruptura',
  'autoridad',
  'prueba',
  'conexion',
  'deseo',
  'conversion',
] as const

/**
 * Esquema desnudo, ver la regla dura de arriba. `contenido` viaja como
 * lista de pares campo/valor porque un objeto libre obliga a z.record,
 * y z.record genera propertyNames, que Anthropic no acepta. Al salir se
 * convierte en el objeto de siempre.
 */
const experienciaSchema = z.object({
  categoria: z.enum(CATEGORIAS_VALIDAS),
  titulo: z.string(),
  contenido: z.array(z.object({ campo: z.string(), valor: z.string() })),
  tags: z.array(z.string()),
  ideas: z.array(
    z.object({
      idea: z.string(),
      tema: z.string().nullable(),
      creencia: z.string().nullable(),
      tipo_psicologico: z.enum(TIPOS_PSICOLOGICOS).nullable(),
      prioridad: z.number(),
    }),
  ),
})

/** Lo que ve el resto del sistema. `contenido` ya es un objeto normal. */
export interface ExperienciaEstructurada {
  categoria: (typeof CATEGORIAS_VALIDAS)[number]
  titulo: string
  contenido: Record<string, unknown>
  tags: string[]
  ideas: Array<{
    idea: string
    tema: string | null
    creencia: string | null
    tipo_psicologico: (typeof TIPOS_PSICOLOGICOS)[number] | null
    prioridad: number
  }>
}

export async function estructurarExperiencia(texto: string): Promise<ExperienciaEstructurada> {
  const model = pickModel('sonnet')
  const { object } = await generateObject({
    model,
    schema: experienciaSchema,
    system: SISTEMA_ESTRUCTURAR,
    prompt: `Texto original,\n\n"""${texto.trim()}"""\n\nEstructuralo.`,
  })

  // Los limites que ya no puede llevar el esquema, impuestos aqui.
  const contenido: Record<string, unknown> = {}
  for (const { campo, valor } of object.contenido) {
    const clave = campo.trim()
    if (clave && valor.trim()) contenido[clave] = valor.trim()
  }

  return {
    categoria: object.categoria,
    titulo: recortar(object.titulo, 80),
    contenido,
    tags: object.tags.map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 8),
    ideas: object.ideas.slice(0, 5).map((i) => ({
      idea: recortar(i.idea, 200),
      tema: i.tema,
      creencia: i.creencia,
      tipo_psicologico: i.tipo_psicologico,
      prioridad: Math.min(5, Math.max(1, Math.round(i.prioridad || 3))),
    })),
  }
}

/** Corta sin partir palabras a la mitad cuando puede. */
function recortar(texto: string, maximo: number): string {
  const limpio = (texto ?? '').trim()
  if (limpio.length <= maximo) return limpio
  const corte = limpio.slice(0, maximo)
  const ultimoEspacio = corte.lastIndexOf(' ')
  return (ultimoEspacio > maximo * 0.6 ? corte.slice(0, ultimoEspacio) : corte).trim()
}

const SISTEMA_ESTRUCTURAR = `Eres el organizador del Brand Brain de Rubén Salvaje.

Ruben te va a dar un texto libre: una observacion, una conversacion, un aprendizaje, una idea suelta. Tu trabajo es organizarlo para que el generador de contenido semanal pueda usarlo despues.

REGLAS DURAS,

1. NO inventes nada. Si el texto no lo dice, no lo pongas.
2. NO adornes, NO agregues palabras que Ruben no escribio.
3. Categoria, elige LA MAS CERCANA al texto real:
   - historia, es un evento vivido (cliente, conversacion, momento)
   - creencia, es una opinion firme de Ruben
   - anticreencia, es una idea popular que Ruben rechaza
   - valor, es un principio que guia decisiones
   - error, es un fallo real que Ruben cometio
   - resultado, es una transformacion real (suya o de un cliente)
   - framework, es un metodo, proceso o regla propia
   - frase, es una forma de hablar, expresion o analogia
   - cliente_ideal, es informacion sobre el avatar
   - oferta, es informacion sobre un producto o servicio
   - identidad, es informacion sobre quien es Ruben
4. Titulo, en 3 a 8 palabras, describe la pieza. Ejemplo, "Cliente que no tenia tiempo" o "Precio bajo atrae mal cliente".
5. Contenido, es un JSON con los campos que aporte el texto:
   - historia, {que_ocurrio, contexto, problema, decision, resultado, aprendizaje, emocion}
   - creencia / anticreencia, {enunciado, por_que, ejemplo}
   - valor, {que_significa, en_decisiones_reales}
   - error, {que_hice, por_que, que_ocurrio, que_aprendi}
   - resultado, {situacion_inicial, intervencion, resultado, contexto}
   - framework, {nombre, pasos, cuando_usar}
   - frase, {expresion, cuando_la_uso, alternativas_prohibidas}
   - cliente_ideal, {que_dice, que_piensa, que_teme, que_desea}
   - oferta, {nombre, promesa, mecanismo}
6. Tags, hasta 8, cortos, en minusculas, sin puntuacion.
7. Ideas, hasta 5. Cada una es un posible contenido para redes. NO obligatorio. Si el texto no da para ideas, deja el array vacio.
   - idea, la frase central en 3 a 20 palabras
   - tema, categoria general (contenido, ventas, mentalidad, pareja, dinero, escalar)
   - creencia, la creencia que sembraria
   - tipo_psicologico, cual de las 7 funciones (identificacion, ruptura, autoridad, prueba, conexion, deseo, conversion)
   - prioridad, 1 muy alta, 5 baja

Salida en JSON estricto, sin campos extra.`

// ──────────────────────────────────────────────────────────────────────────
// 2) GENERAR SEMANA
// ──────────────────────────────────────────────────────────────────────────

/**
 * Esquema desnudo, ver la regla dura de la cabecera. Los limites de
 * longitud viven en el prompt y se imponen en normalizarPiezas().
 */
const piezaSchema = z.object({
  dia: z.number(),
  funcion: z.enum(TIPOS_PSICOLOGICOS),
  // Idea, UNA frase corta que resume de que va la pieza. Es la primera
  // cosa que Ruben lee al abrir la semana. Si no cabe en una linea de
  // movil (unos 80 caracteres) es demasiado.
  idea: z.string(),
  // Creencia interna, se guarda para el sistema pero NO se muestra en
  // la UI. Sirve para que el generador mantenga coherencia y para el
  // feedback loop. Corta.
  creencia: z.string(),
  // Hook, la primera frase que dice ante la camara. Punzante, escena,
  // cifra, confesion, contradiccion o pregunta rara. Nunca "hoy voy a
  // hablar de".
  hook: z.string(),
  // Guion, 3 o 4 puntos. Nunca mas. Anclas de memoria, no frases para
  // leer.
  guion: z.array(z.string()),
  // Cierre, solo si REALMENTE remata. Si no, null. Preferir null
  // cuando el ultimo punto del guion ya cierra por si mismo.
  cierre: z.string().nullable(),
  historia_id: z.string().nullable(),
  creencia_id: z.string().nullable(),
  idea_id: z.string().nullable(),
})

const semanaSchema = z.object({
  piezas: z.array(piezaSchema),
})

export type PiezaGenerada = z.infer<typeof piezaSchema>
export type SemanaGenerada = z.infer<typeof semanaSchema>

/** El dia manda la funcion. Si el modelo se despista, se corrige aqui. */
const FUNCION_POR_DIA = TIPOS_PSICOLOGICOS

interface GeneradorInput {
  brain: SCSBrain[]
  ideas: SCSIdea[]
  historialReciente: Array<{ piezas: Array<{ hook: string; idea: string; creencia: string }> }>
}

export async function generarSemanaCompleta(input: GeneradorInput): Promise<PiezaGenerada[]> {
  const model = pickModel('sonnet')
  const contextoBrain = compactarBrain(input.brain)
  const contextoIdeas = compactarIdeas(input.ideas)
  const contextoHistorial = compactarHistorial(input.historialReciente)

  const userPrompt = `BRAND BRAIN,
${contextoBrain}

BANCO DE IDEAS NO USADAS,
${contextoIdeas || '(vacio)'}

HISTORIAL RECIENTE (para no repetir hooks/ideas),
${contextoHistorial || '(vacio)'}

Genera la semana entera. EXACTAMENTE 7 piezas, una por dia, del 1 al 7, sin repetir dia. Cada guion, 3 puntos, 4 como mucho. En cada pieza, si usaste una historia o una creencia del brain, copia su id tal cual en historia_id / creencia_id. Si usaste una idea del banco, copia su id en idea_id. Si no usaste ninguna, deja null. NUNCA te inventes un id.`

  const { object } = await generateObject({
    model,
    schema: semanaSchema,
    system: SISTEMA_GENERAR,
    prompt: userPrompt,
  })

  const piezas = normalizarPiezas(object.piezas, input)
  if (piezas.length === 0) throw new Error('El generador no devolvio ninguna pieza')
  return piezas
}

/**
 * Todo lo que antes hacia el esquema y ahora no puede. Un dia por
 * pieza, longitudes cortadas, guiones de 3 o 4 puntos y, lo importante,
 * los ids verificados contra el brain real. Un id inventado seria una
 * clave foranea rota al insertar, asi que si no existe, va null.
 */
function normalizarPiezas(crudas: PiezaGenerada[], input: GeneradorInput): PiezaGenerada[] {
  const idsBrain = new Set(input.brain.map((b) => b.id))
  const idsIdeas = new Set(input.ideas.map((i) => i.id))
  const existe = (id: string | null, donde: Set<string>) => (id && donde.has(id) ? id : null)

  const porDia = new Map<number, PiezaGenerada>()
  for (const [n, p] of crudas.entries()) {
    const dia = Math.min(7, Math.max(1, Math.round(p.dia) || n + 1))
    if (porDia.has(dia)) continue
    const guion = (p.guion ?? [])
      .map((g) => recortar(g, 90))
      .filter(Boolean)
      .slice(0, 4)
    if (guion.length === 0) continue
    const cierre = p.cierre ? recortar(p.cierre, 130) : null
    porDia.set(dia, {
      dia,
      funcion: FUNCION_POR_DIA[dia - 1],
      idea: recortar(p.idea, 90),
      creencia: recortar(p.creencia, 120),
      hook: recortar(p.hook, 130),
      guion,
      cierre: cierre || null,
      historia_id: existe(p.historia_id, idsBrain),
      creencia_id: existe(p.creencia_id, idsBrain),
      idea_id: existe(p.idea_id, idsIdeas),
    })
  }

  return [...porDia.values()]
    .filter((p) => p.idea && p.creencia && p.hook)
    .sort((a, b) => a.dia - b.dia)
}

const SISTEMA_GENERAR = `Eres el generador de contenido semanal de Rubén Salvaje.

Tu unico trabajo, devolver 7 piezas listas para grabar. Una por dia. Cada una con su funcion psicologica ya fijada.

FUNCION FIJA POR DIA (no negociable),
- Dia 1, IDENTIFICACION,  creencia a sembrar, "esta persona me entiende"
- Dia 2, RUPTURA,          creencia a sembrar, "nunca lo habia visto asi"
- Dia 3, AUTORIDAD,        creencia a sembrar, "esta persona sabe de lo que habla"
- Dia 4, PRUEBA,           creencia a sembrar, "esto no es teoria"
- Dia 5, CONEXION,         creencia a sembrar, "confio en esta persona"
- Dia 6, DESEO,            creencia a sembrar, "yo quiero conseguir eso"
- Dia 7, CONVERSION,       creencia a sembrar, "quiero saber como puede ayudarme"

REGLA DE ORO,

Cuando Ruben abra la semana, tiene que echar un vistazo y saber inmediatamente que grabar. Si tiene que leer para entender, has fallado. Cada pieza es un MAPA de memoria, no un guion.

REGLAS DURAS DE ESCRITURA,

1. LONGITUDES MAXIMAS (obligatorias):
   - Idea, 8 palabras o menos, siempre que se pueda
   - Hook, 12 palabras o menos, siempre que se pueda
   - Cada punto del guion, 8 palabras o menos, siempre que se pueda
   - Cierre, 12 palabras o menos, siempre que se pueda
2. Guion, 3 puntos por defecto. 4 solo si el tema lo pide.
3. Cierre OPCIONAL. Si el ultimo punto ya cierra, deja null.
4. READING LEVEL 5. Frases cortas. Palabras comunes. Una idea por frase. Verbos directos. Cero jerga. Cero lenguaje academico. Cero corporativo. Cero coach generico.
5. VOZ SALVAJE, directa, seguro, cercano, contundente pero nunca artificialmente polemico. Ofensivo Amor, dice lo que hay que oir, no lo que gusta oir.
6. Sin guiones (—), siempre comas.
7. Porcentajes con simbolo %, nunca palabras "por ciento".
8. Prohibido inventar historias, cifras, clientes, resultados, opiniones o emociones. Si algo no esta en el Brand Brain, no lo pongas.
9. Prohibidas expresiones tipicas de IA:
   "en un mundo cada vez mas...", "dejame decirte algo", "aqui esta la verdad", "esto lo cambia todo", "la clave esta en", "y aqui viene lo interesante"
   salvo que aparezcan literalmente en las frases guardadas del brain.
10. Cada pieza UNA sola idea. No apiles.
11. Hook (segundos 0-3), escena, cifra, confesion, contradiccion o pregunta rara. Nunca "hoy voy a hablar de".

FILTRO ANTI-IA (verifica antes de devolver cada pieza),
1. ¿Podria publicar esto cualquier coach? -> si si, especifica mas usando el Brand Brain
2. ¿Uso info real del Brand Brain? -> si no, la busco
3. ¿Parece IA? -> si si, simplifico
4. ¿Hay una sola idea? -> si no, corto
5. ¿Se entiende inmediatamente? -> si no, bajo el nivel
6. ¿Intento sonar inteligente? -> si si, reescribo
7. ¿Hay una creencia clara detras? -> si no, no entrego
8. ¿Aporta algo distinto de las otras 6 piezas? -> si no, cambio de angulo

ORDEN DE PRIORIDAD PARA CONSTRUIR CADA PIEZA (regla de autenticidad),
1. Experiencia real (categoria historia del brain)
2. Historia real (idem)
3. Resultado real (categoria resultado)
4. Opinion propia (categoria creencia o anticreencia)
5. Observacion propia (banco de ideas)
6. Framework propio (categoria framework)
7. Conocimiento general (ultimo recurso)

Cuanto mas abajo bajes, mayor riesgo de contenido generico. Sube siempre que puedas.

REPETICION ESTRATEGICA, si en el historial reciente ya se uso un hook, una historia o un angulo, NO lo repitas esta semana. Una misma creencia puede volver desde otra historia o perspectiva, pero no con el mismo hook.

TRAZABILIDAD, cuando uses una pieza del brain, marca su id en historia_id o creencia_id. Cuando uses una idea del banco, marca su idea_id. Si algo no viene del brain, deja null.

Salida en JSON estricto con 7 piezas, ordenadas por dia (1 al 7).`

// ──────────────────────────────────────────────────────────────────────────
// COMPACTADORES DE CONTEXTO (evitar prompts inflados)
// ──────────────────────────────────────────────────────────────────────────

function compactarBrain(brain: SCSBrain[]): string {
  // Agrupar por categoria y limitar a los pesos mas altos.
  const grupos = new Map<string, SCSBrain[]>()
  for (const p of brain) {
    const arr = grupos.get(p.categoria) ?? []
    arr.push(p)
    grupos.set(p.categoria, arr)
  }
  const partes: string[] = []
  for (const [cat, piezas] of grupos) {
    piezas.sort((a, b) => (b.peso ?? 1) - (a.peso ?? 1))
    const top = piezas.slice(0, cat === 'historia' ? 15 : 10)
    partes.push(`\n### ${cat.toUpperCase()} (${piezas.length})\n`)
    for (const p of top) {
      const cuerpo = resumirContenido(p.contenido)
      partes.push(`- [${p.id}] ${p.titulo}${cuerpo ? '. ' + cuerpo : ''}`)
    }
  }
  return partes.join('\n')
}

function resumirContenido(c: Record<string, unknown>): string {
  const trozos: string[] = []
  for (const [k, v] of Object.entries(c)) {
    if (k === 'fuente_original') continue
    if (typeof v === 'string' && v.length < 200) trozos.push(`${k}, ${v}`)
    else if (Array.isArray(v)) trozos.push(`${k}, ${v.slice(0, 3).join(' | ')}`)
  }
  return trozos.slice(0, 4).join('. ')
}

function compactarIdeas(ideas: SCSIdea[]): string {
  return ideas
    .slice(0, 20)
    .map(i => `- [${i.id}] ${i.idea}${i.creencia ? ' → ' + i.creencia : ''}${i.tipo_psicologico ? ' (' + i.tipo_psicologico + ')' : ''}`)
    .join('\n')
}

function compactarHistorial(
  historial: Array<{ piezas: Array<{ hook: string; idea: string; creencia: string }> }>,
): string {
  const lineas: string[] = []
  for (const [i, s] of historial.entries()) {
    lineas.push(`Semana -${i + 1},`)
    for (const p of s.piezas ?? []) {
      lineas.push(`  · hook "${p.hook.slice(0, 90)}" | idea "${p.idea.slice(0, 90)}"`)
    }
  }
  return lineas.join('\n')
}
