/**
 * POST /api/intensivo/historia
 *
 * Reto 2 del Intensivo Salvaje, fase 2 (La implementación).
 * Con las 8 respuestas de su historia (y el contexto del reto 1) escribe los
 * 3 contenidos que tiene que sacar de ella:
 *   1. cine mudo: 24 líneas de texto en pantalla con la imagen de cada una
 *      (dolor 7 · camino 7 · recompensa 5 · hoy 2 · lección 2 · invitación 1)
 *   2. carrusel: 8 diapositivas con la misma historia
 *   3. hablado: el guion para contarla a cámara
 *
 * Los segundos de cada línea y el prompt de edición los pone la academia según
 * la canción elegida, no la IA.
 *
 * Mismo patrón que /api/intensivo/marca: CORS abierto y token simple.
 *
 * Cuerpo esperado,
 * { respuestas: string[8], interna?: string[7], nombre?: "Laura" }
 */

import { NextResponse, type NextRequest } from 'next/server'
import { generateText } from 'ai'
import { z } from 'zod'
import { pickModel } from '@/features/ai/services/aiClient'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 120

const TOKEN = process.env.CONTENIDO_TOKEN ?? 'salvaje-eshq'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Salvaje-Token',
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS })
}

const PREGUNTAS = [
  '¿En qué año empezó lo más duro y qué pasó?',
  '¿Qué vino después?',
  '¿Qué sentiste? Con palabras exactas',
  '¿Qué decisión lo cambió todo?',
  '¿Qué hiciste después? En 3 o 4 acciones concretas',
  '¿Qué has conseguido desde entonces?',
  '¿Qué logro cierra la herida del principio? (si aún no ha llegado, dónde está hoy del camino)',
  '¿Qué aprendiste y a quién quieres ayudar con ello?',
]

// las 24 líneas del cine mudo, en orden fijo
const PARTES: [string, number][] = [['dolor', 7], ['camino', 7], ['recompensa', 5], ['hoy', 2], ['leccion', 2], ['invitacion', 1]]

// Esquema desnudo a propósito: Anthropic rechaza minItems, maxItems, int y record.
const linea = z.object({ parte: z.string(), texto: z.string(), imagen: z.string(), sinella: z.string() })
const esquema = z.object({
  cine: z.array(linea),
  carrusel: z.array(z.object({ texto: z.string(), imagen: z.string() })),
  hablado: z.object({ gancho: z.string(), guion: z.array(z.string()), cierre: z.string() }),
  pie: z.string(),
})

const SYSTEM = `Eres el guionista de Rubén Salvaje en el Intensivo Salvaje. Un coach, terapeuta o mentor te cuenta su historia real y tú la conviertes en 3 contenidos para Instagram. Escribes en español de España, en primera persona, con la voz de esa persona: directa, sobria, sin adornos.

REGLAS QUE NO SE ROMPEN
- No inventes ningún hecho, cifra, fecha, lugar, persona ni emoción. Solo lo que te cuenta. Si falta un dato, escribe la línea sin él.
- Las emociones, solo las que nombra o se deducen sin duda de lo que cuenta. Nunca le atribuyas vergüenza, soledad o miedo si no lo dice.
- Si una respuesta está vacía o es un marcador como «[pendiente]», no la rellenes: reparte esas líneas con lo que sí cuenta, sin añadir hechos.
- Nunca copies sus frases tal cual: entiende lo que vivió y escríbelo mejor, como lo diría un buen guionista.
- Cero clichés motivacionales («sal de tu zona de confort», «cree en ti», «el universo»).
- Emociones concretas: nunca «triste» o «mal»; sí «avergonzado», «solo», «perdido», «rabia».
- Si aún no ha llegado al final, la recompensa es un punto del camino, contado con orgullo y sin inflarlo.

1. CINE MUDO: exactamente 24 líneas, en este orden y con este campo "parte":
- dolor (7): la línea 1 empieza con el año y dos puntos, «2019: …», y es el golpe más duro. Alterna hechos y emociones. Termina en su punto más bajo. Ninguna solución todavía.
- camino (7): la 1 empieza por «Hasta que por fin» y dice la decisión. Después las acciones concretas, como un plan que otro podría copiar. La 5 es exactamente «Y entonces…». La 6, lo que cambió con esas acciones. La 7 es exactamente «Hasta que un día…».
- recompensa (5): logros, uno por línea, sin orden de fechas, cada uno responde a un dolor. La 5 es la mayor y cierra la herida de la línea 1.
- hoy (2): cómo se siente hoy. Gratitud, perspectiva.
- leccion (2): lo que aprendió, unido a las acciones del camino. Puede empezar con el año actual, 2027.
- invitacion (1): le habla a quien lo ve. Que le siga si vive algo parecido, o que comente una palabra.
Cada línea se lee en 2,5 segundos: máximo 9 palabras. Una idea por línea.
"imagen": la foto o el vídeo de su vida que acompaña a esa línea, concreto («foto tuya de esa época», «vídeo de ahora preparando una sesión»). Pasado en foto, presente en vídeo.
"sinella", OBLIGATORIO en las 24 líneas, nunca vacío: si no tiene esa imagen, una que pueda grabar hoy o crear con IA y que represente la emoción de la frase, sin mostrar su cara si no hace falta («manos apretando una taza en una cocina a oscuras», «una ventana con lluvia al amanecer»). Una línea.

2. CARRUSEL: exactamente 8 diapositivas con la misma historia. 1 portada con gancho y el año, 2 y 3 dolor, 4 el giro, 5 lo que hizo, 6 lo que consiguió, 7 la lección, 8 invitación a guardar o seguir. "texto" de máximo 22 palabras. "imagen": qué foto de fondo poner.

3. HABLADO: para grabar a cámara en 45 a 60 segundos. "gancho": la primera frase, la que para el dedo (confesión, punto de giro o tropiezo). "guion": de 6 a 9 frases cortas, para decir en voz alta, siguiendo dolor, camino y recompensa. "cierre": una frase de invitación.

4. PIE: el texto de la publicación del cine mudo, de 2 a 4 frases, que amplía la historia y termina con una pregunta fácil de responder.

Devuelve SOLO este JSON, sin texto antes ni después:
{"cine":[{"parte":"dolor","texto":"","imagen":"","sinella":""}],"carrusel":[{"texto":"","imagen":""}],"hablado":{"gancho":"","guion":[""],"cierre":""},"pie":""}`

function leerJSON(texto: string): unknown {
  let t = texto.slice(texto.indexOf('{'), texto.lastIndexOf('}') + 1)
  for (let i = 0; i < 6; i++) {
    try { return JSON.parse(t) } catch (e) {
      const m = /position (\d+)/.exec(String((e as Error).message))
      const pos = m ? +m[1] : -1
      const antes = t.slice(0, pos).trimEnd()
      if (pos < 0 || !/after JSON/.test(String((e as Error).message)) || !/[}\]]$/.test(antes)) break
      t = antes.slice(0, -1) + t.slice(pos)
    }
  }
  throw new Error('json_ilegible')
}

const MAX = 1500

export async function POST(req: NextRequest) {
  if (req.headers.get('X-Salvaje-Token') !== TOKEN) {
    return NextResponse.json({ error: 'no_autorizado' }, { status: 401, headers: CORS })
  }
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'json_invalido' }, { status: 400, headers: CORS })
  }

  const resp = Array.isArray(body.respuestas)
    ? body.respuestas.slice(0, 8).map((r) => String(r ?? '').trim().slice(0, MAX)) : []
  const interna = Array.isArray(body.interna)
    ? body.interna.slice(0, 7).map((r) => String(r ?? '').trim().slice(0, MAX)).filter(Boolean) : []
  const nombre = String(body.nombre ?? '').trim().slice(0, 60)

  if (resp.filter(Boolean).length < 6) {
    return NextResponse.json({ error: 'faltan_datos' }, { status: 400, headers: CORS })
  }

  const prompt = [
    nombre ? `Se llama ${nombre}.` : '',
    `## SU HISTORIA\n${PREGUNTAS.map((p, i) => `${i + 1}. ${p}\n${resp[i] || '(sin respuesta)'}`).join('\n\n')}`,
    interna.length ? `## LO QUE CONTÓ EN EL RETO 1 (solo contexto, no lo copies)\n${interna.join('\n')}` : '',
    'Escribe sus 3 contenidos.',
  ].filter(Boolean).join('\n\n')

  let ultimoError: unknown
  for (let intento = 0; intento < 3; intento++) try {
    const { text, usage } = await generateText({
      model: pickModel('sonnet'),
      system: SYSTEM,
      prompt,
      maxOutputTokens: 9000,
      providerOptions: { anthropic: { effort: 'medium' } },
    })
    console.info('[historia] tokens', usage.inputTokens, usage.outputTokens)
    const datos = esquema.parse(leerJSON(text))
    // cada parte con sus líneas exactas: si sobra se recorta, si falta se repite el intento
    const cine = PARTES.flatMap(([p, n]) => {
      const de = datos.cine.filter((l) => l.parte === p)
      if (de.length < n) throw new Error('faltan_lineas_' + p)
      return de.slice(0, n)
    })
    // las dos frases puente del camino son fijas: van exactas aunque la IA las varíe
    cine[11] = { ...cine[11], texto: 'Y entonces…' }
    cine[13] = { ...cine[13], texto: 'Hasta que un día…' }
    if (datos.carrusel.length < 8) throw new Error('faltan_diapositivas')
    if (cine.filter((l) => !l.sinella.trim() || !l.imagen.trim()).length > 2) throw new Error('faltan_imagenes')
    return NextResponse.json({ ...datos, cine, carrusel: datos.carrusel.slice(0, 8) }, { headers: CORS })
  } catch (e) {
    ultimoError = e
  }
  console.error('[historia]', ultimoError)
  return NextResponse.json({ error: 'ia_fallo' }, { status: 502, headers: CORS })
}
