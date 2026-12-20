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

export async function POST(req: NextRequest) {
  if (req.headers.get('X-Salvaje-Token') !== TOKEN) {
    return NextResponse.json({ error: 'no_autorizado' }, { status: 401, headers: CORS })
  }

  let body: { respuestas?: unknown; nombre?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'json_invalido' }, { status: 400, headers: CORS })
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
