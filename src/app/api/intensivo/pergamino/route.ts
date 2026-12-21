/**
 * POST /api/intensivo/pergamino
 *
 * Escribe el DECRETO DE IDENTIDAD de una persona del Intensivo Salvaje a
 * partir de sus 11 respuestas al cuestionario «Identidad del Creador».
 * Es el texto del pergamino que se descarga en PDF al terminar el reto 1.
 *
 * Lo llama hoy el simulador de la academia (HTML abierto con file://),
 * por eso sigue el mismo patrón que /api/ideas: CORS abierto y token
 * simple. La API key nunca sale de Vercel y el prompt vive aquí, en el
 * servidor: el navegador solo manda las respuestas.
 *
 * Cuerpo esperado,
 * { respuestas: string[11], nombre?: "Laura" }
 *
 * Devuelve,
 * { manifiesto: string, mantras: string[], palabra: string }
 *
 * EL RITUAL SALVAJE (el pergamino del Alba) manda además
 * { ritual: { arca: string[10], alba: string[11], noNegociables: string[] } }
 * y recibe solo { manifiesto }: un decreto de 2 o 3 frases. El resto del
 * pergamino sale tal cual de sus respuestas (pergamino.js, pgDelRitual).
 */

import { NextResponse, type NextRequest } from 'next/server'
import { generateText } from 'ai'
import { z } from 'zod'
import { pickModel } from '@/features/ai/services/aiClient'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const TOKEN = process.env.CONTENIDO_TOKEN ?? 'salvaje-eshq'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Salvaje-Token',
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS })
}

// Las 11 preguntas, en el mismo orden que el cuestionario, para que la IA
// sepa qué significa cada respuesta.
const PREGUNTAS = [
  'Describe a la persona que has sido hasta hoy como si hablaras de otra: cómo habla, qué evita, qué se promete y no cumple.',
  '¿Qué miedo toma más decisiones por ti de las que te gustaría admitir?',
  'Escribe las 3 frases que te dices cuando te frenas, exactamente como suenan en tu cabeza.',
  '¿A qué hábito huyes cuando algo importa de verdad?',
  'Si sigues igual 3 años más, ¿qué te habrá costado y cómo será un martes cualquiera de tu vida?',
  'En una frase: ¿qué parte de ti dejas morir hoy de una vez?',
  'Escribe en presente quién eres desde tu mejor versión. Empieza con «Yo soy…».',
  '¿Qué 3 creencias nuevas tienes desde hoy que te hacen actuar con confianza extrema?',
  'Por cada frase que te frenaba, ¿qué te dices ahora en su lugar? Esos serán tus mantras.',
  '¿Cómo te hablarás con Ofensivo Amor el día que fallas o dudas?',
  'Elige una palabra o frase que te devuelva a tu nueva identidad en un segundo.',
]

// Esquema desnudo a propósito: Anthropic rechaza minItems, maxItems, int y record.
const esquema = z.object({
  manifiesto: z.string(),
  mantras: z.array(z.string()),
  palabra: z.string(),
})

const SYSTEM = `Eres Rubén Salvaje, mentor de coaches, terapeutas y mentores. Hablas con Ofensivo Amor: directo, cálido, sin clichés motivacionales ni frases de taza.

Una persona acaba de responder 11 preguntas profundas para dejar morir su identidad vieja y elegir la nueva. Con sus respuestas escribes su DECRETO DE IDENTIDAD, el texto que imprimirá y pegará en su pared para siempre.

## EL MANIFIESTO
- Primera persona, en presente, como si lo dijera ella en voz alta.
- Entre 110 y 140 palabras. Español de España, con tildes.
- Nombra la luz que llevaba tiempo apagada y que hoy deja de apagar. Que se sienta único, escrito solo para ella.
- Incluye, transformado, lo que deja morir (respuestas 1 a 6) y quién elige ser (respuestas 7, 8 y 10).
- ⛔ Nunca copies sus frases. Ninguna secuencia de más de tres palabras seguidas puede coincidir con lo que ella escribió. Analiza qué hay detrás de cada respuesta y dilo con otras palabras, con más fuerza y belleza, como lo escribiría un profesional.
- No enumeres lo que dejas morir como una lista de sus respuestas: elige lo esencial y transfórmalo en imagen.
- Termina con una frase corta que se recuerde.
- Sin guiones, siempre comas. Sin emojis. Sin listas dentro del texto.
- Respeta su género si se deduce de sus respuestas; si no, usa formas neutras.

## LOS MANTRAS
- Tres mantras, salidos de la respuesta 9, reescritos en presente.
- Entre 4 y 10 palabras cada uno. Que se puedan repetir de memoria.

## LA PALABRA
- La palabra o frase de la respuesta 11, tal como la eligió, sin comillas ni punto final.

## PROHIBIDO
- Inventar hechos de su vida que no estén en sus respuestas: ni cifras, ni nombres, ni logros.
- "brillar con luz propia", "salir de tu zona de confort", "el universo", "vibración", "en un mundo cada vez más".
- Tono de autoayuda blanda o espiritualidad New Age.
- Si una respuesta está vacía o no tiene sentido, ignórala y apóyate en las demás.

## ANTES DE DEVOLVER
Relee el manifiesto frase a frase junto a sus respuestas. Si alguna frase repite lo que ella escribió, aunque sea a medias, reescríbela entera con otra imagen.

## FORMATO
Devuelve SOLO este JSON, sin texto antes ni después:
{"manifiesto": "...", "mantras": ["...", "...", "..."], "palabra": "..."}`

// Tope por respuesta: protege del abuso y fija el coste máximo por persona.
const MAX = 1500

// ---------- EL RITUAL SALVAJE (reto 1, paso 1) ----------
// El pergamino del ritual pinta tal cual sus respuestas del Alba (Yo soy,
// Yo creo, Yo no negocio…). La IA solo escribe el DECRETO: 2 o 3 frases.
// Textos de reto1.js (CUESTIONARIOS.arca y .alba), sin las marcas doradas.
const ARCA = [
  'Guarda en el Arca 11 recuerdos de este año y agradece haberlos vivido.',
  '¿Qué versión de ti ha construido tu vida actual, pero ya no puede construir la vida que quieres ahora?',
  '¿Qué sigues haciendo por miedo, por aprobación o por costumbre, aunque ya no lo necesites?',
  '¿Qué crees sobre ti o sobre lo que mereces que te mantiene donde estás?',
  '¿Qué estás tolerando en tu vida que tu próxima versión jamás toleraría?',
  '¿Qué decisiones llevas tiempo aplazando?',
  '¿Cómo te hablas el día que fallas?',
  '¿Qué te ha dado tu identidad actual y qué precio has pagado por conservarla?',
  '¿Qué partes de ti ya no te acompañarán a partir de ahora?',
  'Completa sin explicar: «La versión de mí que termina hoy es la que…»',
]
const ALBA = [
  '¿Quién eres ahora? Una sola frase que empiece por «Yo soy…».',
  '¿Qué 3 creencias eliges a partir de hoy?',
  '¿Qué 3 estándares no negocias nunca más?',
  '¿Qué hace esta persona cada día, incluso cuando nadie la observa?',
  '¿Qué 3 cosas ya no haces nunca más?',
  'Cuando aparezcan el miedo, el cansancio o las ganas de volver atrás, ¿cómo te hablas ahora, con Ofensivo Amor?',
  'Si ya fueras esta persona, ¿qué decisiones de las que aplazabas serían obvias?',
  '¿Qué precio exige tu nueva identidad que hasta ahora no habías querido pagar?',
  '¿Cómo viste y cómo se presenta esta persona ante el mundo?',
  'Si 2027 ya estuviera vivido como deseas, ¿qué tendría que haber sido verdad sobre ti para que ese resultado fuera inevitable?',
  '¿Qué harás en las próximas 24 horas como primera prueba de que esto no fue solo un ejercicio escrito?',
]

const SYSTEM_RITUAL = `Eres Rubén Salvaje, mentor de coaches, terapeutas y mentores. Hablas con Ofensivo Amor: directo, cálido, sin clichés motivacionales ni frases de taza.

Una persona acaba de hacer el Ritual Salvaje. En el Arca dejó morir su identidad vieja; en el Alba declaró quién es ahora. Su pergamino ya muestra tal cual sus respuestas del Alba (quién es, qué cree, qué no negocia, qué hace, qué ya no hace, su primera prueba). Tú escribes solo el DECRETO que va arriba del todo.

## EL DECRETO
- 2 o 3 frases. Máximo 50 palabras y 300 caracteres en total.
- Primera persona, en presente, como si lo dijera ella en voz alta.
- Que nombre el paso de lo que deja (el Arca) a quien elige ser (el Alba), con una imagen propia, escrita solo para ella.
- Lo que murió es contexto: no lo enumeres ni lo describas.
- La última frase, corta y que se recuerde.
- ⛔ No copies sus frases: ninguna secuencia de más de tres palabras seguidas puede coincidir con lo que escribió.
- Español de España, con tildes. Sin guiones, siempre comas. Sin emojis ni listas.
- Respeta su género si se deduce de sus respuestas; si no, usa formas neutras.

## PROHIBIDO
- Inventar hechos de su vida: ni cifras, ni nombres, ni logros.
- "brillar con luz propia", "salir de tu zona de confort", "el universo", "vibración", "en un mundo cada vez más".
- Tono de autoayuda blanda o espiritualidad New Age.

## FORMATO
Devuelve SOLO este JSON, sin texto antes ni después:
{"manifiesto": "..."}`

const lista = (v: unknown, n: number) =>
  Array.isArray(v) ? v.slice(0, n).map((r) => String(r ?? '').trim().slice(0, MAX)) : []

async function decretoRitual(ritual: Record<string, unknown>, nombre: string) {
  const arca = lista(ritual.arca, ARCA.length)
  const alba = lista(ritual.alba, ALBA.length)
  const nn = lista(ritual.noNegociables, 10).filter(Boolean)
  if (alba.filter(Boolean).length < 4) {
    return NextResponse.json({ error: 'faltan_respuestas' }, { status: 400, headers: CORS })
  }
  const bloque = (preg: string[], resp: string[]) =>
    preg.map((p, i) => `${i + 1}. ${p}\n${resp[i] || '(sin respuesta)'}`).join('\n\n')
  const prompt = `${nombre ? `Se llama ${nombre}.\n\n` : ''}EL ARCA, lo que deja morir (solo contexto):

${bloque(ARCA, arca)}

EL ALBA, quién elige ser:

${bloque(ALBA, alba)}
${nn.length ? `\nSus no negociables del Desierto: ${nn.join(' · ')}\n` : ''}
Escribe su decreto.`

  let ultimoError: unknown
  for (let intento = 0; intento < 2; intento++) try {
    // corto y rápido: poco que pensar y poco que escribir
    const { text, usage } = await generateText({
      model: pickModel('sonnet'),
      system: SYSTEM_RITUAL,
      prompt,
      maxOutputTokens: 3000,
      providerOptions: { anthropic: { effort: 'low' } },
    })
    console.info('[pergamino ritual] tokens', usage.inputTokens, usage.outputTokens)
    const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
    const { manifiesto } = z.object({ manifiesto: z.string() }).parse(JSON.parse(json))
    if (!manifiesto.trim()) throw new Error('decreto vacío')
    return NextResponse.json({ manifiesto: manifiesto.trim() }, { headers: CORS })
  } catch (e) {
    ultimoError = e
  }
  console.error('[pergamino ritual]', ultimoError)
  return NextResponse.json({ error: 'ia_fallo' }, { status: 502, headers: CORS })
}

export async function POST(req: NextRequest) {
  if (req.headers.get('X-Salvaje-Token') !== TOKEN) {
    return NextResponse.json({ error: 'no_autorizado' }, { status: 401, headers: CORS })
  }

  let body: { respuestas?: unknown; nombre?: unknown; ritual?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'json_invalido' }, { status: 400, headers: CORS })
  }

  // el Ritual Salvaje: solo el decreto corto (ver decretoRitual)
  if (body.ritual && typeof body.ritual === 'object') {
    return decretoRitual(body.ritual as Record<string, unknown>, String(body.nombre ?? '').trim().slice(0, 60))
  }

  const respuestas = Array.isArray(body.respuestas)
    ? body.respuestas.slice(0, PREGUNTAS.length).map((r) => String(r ?? '').trim().slice(0, MAX))
    : []
  const nombre = String(body.nombre ?? '').trim().slice(0, 60)

  if (respuestas.filter(Boolean).length < 6) {
    return NextResponse.json({ error: 'faltan_respuestas' }, { status: 400, headers: CORS })
  }

  const prompt = `${nombre ? `Se llama ${nombre}.\n\n` : ''}Sus respuestas:

${PREGUNTAS.map((p, i) => `${i + 1}. ${p}\n${respuestas[i] || '(sin respuesta)'}`).join('\n\n')}

Escribe su decreto de identidad.`

  // Dos intentos: a veces el modelo deja un campo sin rellenar.
  let ultimoError: unknown
  for (let intento = 0; intento < 2; intento++) try {
    // Texto libre con JSON y lo validamos aquí: generateObject dejaba campos vacíos a menudo.
    // Sonnet 5 piensa antes de responder por defecto, y ese pensamiento cuenta
    // dentro de maxOutputTokens: con poco margen cortaba la respuesta. Esfuerzo
    // medio y margen amplio: piensa lo justo para no repetir sus frases.
    const { text, usage } = await generateText({
      model: pickModel('sonnet'),
      system: SYSTEM,
      prompt,
      maxOutputTokens: 8000,
      providerOptions: { anthropic: { effort: 'medium' } },
    })
    console.info('[pergamino] tokens', usage.inputTokens, usage.outputTokens)
    const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
    const object = esquema.parse(JSON.parse(json))
    return NextResponse.json(
      {
        manifiesto: object.manifiesto.trim(),
        mantras: object.mantras.map((m) => m.trim()).filter(Boolean).slice(0, 3),
        palabra: object.palabra.trim().replace(/^["«“']+|["»”'.]+$/g, ''),
      },
      { headers: CORS },
    )
  } catch (e) {
    ultimoError = e
  }
  console.error('[pergamino]', ultimoError)
  return NextResponse.json({ error: 'ia_fallo' }, { status: 502, headers: CORS })
}
