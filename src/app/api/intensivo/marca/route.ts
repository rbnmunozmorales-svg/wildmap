/**
 * POST /api/intensivo/marca
 *
 * Reto 1 del Intensivo Salvaje, fases 2 y 3.
 *
 *  - tipo "esencia":   con las respuestas de «Fundamentos de marca» (la marca
 *    interna) escribe la tarjeta de esencia de marca que ve al terminar la fase 2.
 *  - tipo "brandbook": con todo lo respondido en el reto (identidad, marca
 *    interna y marca externa) escribe el brand book completo. El simulador lo
 *    muestra, lo descarga en PDF y en un CLAUDE.md para su carpeta de Claude Code.
 *
 * Mismo patrón que /api/intensivo/pergamino: CORS abierto y token simple,
 * el prompt vive aquí y la API key nunca sale de Vercel.
 *
 * Cuerpo esperado,
 * { tipo: "esencia" | "brandbook", interna: string[7], externa?: string[6],
 *   identidad?: string[11], nombre?: "Laura" }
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

// Las preguntas, en el mismo orden que los cuestionarios del simulador.
const INTERNA = [
  '¿Qué has vivido que hace que quieras ayudar a otros con esto? Cuenta el momento concreto y qué decidiste a partir de ahí.',
  'Tus valores se ven en lo que haces, no en lo que dices. ¿Qué 3 cosas harás siempre con tus clientes, aunque te cuesten tiempo o dinero? Por ejemplo: decir la verdad aunque incomode.',
  '¿A quién ayudas o te gustaría ayudar? Describe a esa persona y lo que le pasa, con las palabras que usaría ella. Si aún no lo sabes, especifica qué habilidad te gustaría dominar para enseñarla a otros mientras aprendes.',
  '¿Cómo queda esa persona después de trabajar contigo? Si aún no sabes a quién ayudas, ¿qué podrá conseguir o cómo vivirá una persona después de que tú le enseñes esa habilidad?',
  '¿Qué haces o puedes hacer tú que no hace nadie más en tu sector?',
  '¿Qué has vivido tú que nadie más en tu sector puede contar? Una experiencia, un error o un logro de tu propia historia.',
  '¿Contra qué luchas? Nombra una creencia o una forma de hacer las cosas en tu sector que rechazas.',
]
const EXTERNA = [
  'Si tu marca fuera una persona, ¿cómo hablaría? Describe su carácter y su energía en 3 palabras. Por ejemplo: directa, firme y cercana.',
  '¿Qué palabras usas siempre y cuáles no dirías jamás?',
  '¿Qué frase o mantra te representa y representará a tus seguidores?',
  '¿Qué tiene que sentir alguien en el primer segundo de ver tu contenido?',
  '¿Qué colores y qué estilo de imagen te representan, y cuáles no te pegan nada?',
  '¿Qué tipografía representa tu marca? (elige una pareja)',
  '¿Qué estará siempre en lo que publiques y qué no aparecerá jamás? Por ejemplo: siempre hablo desde mi experiencia, nunca prometo resultados rápidos.',
]
const IDENTIDAD = [
  'Cómo ha sido hasta hoy', 'El miedo que decide por ella', 'Las frases con las que se frena',
  'El hábito al que huye', 'El coste de seguir igual', 'Lo que deja morir hoy',
  'Quién es desde su mejor versión', 'Sus creencias nuevas', 'Sus mantras',
  'Cómo se habla cuando falla', 'Su palabra',
]

// Esquemas desnudos a propósito: Anthropic rechaza minItems, maxItems, int y record.
const esquemaEsencia = z.object({
  proposito: z.string(),
  valores: z.array(z.string()),
  cliente: z.string(),
  antes: z.string(),
  despues: z.string(),
  diferencial: z.string(),
  enemigo: z.string(),
  posicionamiento: z.string(),
})
const esquemaLibro = z.object({
  marca: z.object({
    mision: z.string(),
    historia: z.string(),
    valores: z.array(z.object({ nombre: z.string(), significado: z.string() })),
    diferencial: z.string(),
    enemigo: z.string(),
    posicionamiento: z.string(),
  }),
  avatar: z.object({
    quien: z.string(),
    situacion: z.string(),
    antes: z.string(),
    despues: z.string(),
    dolores: z.array(z.object({ titulo: z.string(), frase: z.string() })),
    deseos: z.array(z.object({ titulo: z.string(), frase: z.string() })),
    creencias: z.array(z.object({ titulo: z.string(), frase: z.string() })),
  }),
  voz: z.object({
    mantra: z.string(),
    personalidad: z.array(z.string()),
    tono: z.string(),
    reglas: z.array(z.string()),
    ejemplos: z.array(z.string()),
    siempre: z.array(z.string()),
    nunca: z.array(z.string()),
  }),
  visual: z.object({
    sensacion: z.string(),
    colores: z.array(z.object({ nombre: z.string(), hex: z.string(), uso: z.string() })),
    tipografia: z.string(),
    imagen: z.array(z.string()),
  }),
  reglas: z.object({ siempre: z.array(z.string()), nunca: z.array(z.string()) }),
})

const BASE = `Eres Rubén Salvaje, mentor de coaches, terapeutas y mentores, y un estratega de marca de primer nivel. Escribes con claridad, profundidad y elegancia, sin clichés de marketing.

## REGLAS DE ESCRITURA
- Español de España, con tildes. Sin guiones, siempre comas. Sin emojis.
- ⛔ Nunca copies sus frases. Ninguna secuencia de más de tres palabras seguidas puede coincidir con lo que escribió. Analiza qué hay detrás y dilo como un profesional, con más precisión y fuerza.
- ⛔ No inventes hechos de su vida: ni cifras, ni nombres, ni logros, ni años de experiencia. Si algo no está en sus respuestas, no lo afirmes.
- Concreto y bajado a tierra: nada de "transformar vidas", "llevar tu negocio al siguiente nivel", "brillar con luz propia", "el universo", "vibración".
- Respeta su género si se deduce; si no, formas neutras.
- Si una respuesta está vacía o no tiene sentido, apóyate en las demás.
- Si en la respuesta 3 no describe a un cliente sino una habilidad que quiere dominar, deduce el cliente ideal más probable: quien querría aprender esa habilidad o resolver ese problema. Nunca le digas que no lo tiene claro.

## CÓMO TRABAJAS
- No rellenas campos con sus respuestas en orden. Lees todo, lo cruzas, detectas el patrón y entregas la conclusión de un estratega profesional: lo que ella sola no sabría formular.
- Cada campo se escribe desde cero con tus palabras, aunque la idea venga de una respuesta concreta.
- Claridad antes que belleza: frases cortas, una idea por frase, nada que haya que leer dos veces. Si sobra una palabra, la quitas.
- Cada frase tiene que servirle para algo concreto: escribir un post, una bio, una página de venta o decidir un diseño.`

const SYSTEM_ESENCIA = `${BASE}

Una persona acaba de responder 7 preguntas sobre su marca interna: por qué hace lo que hace, sus valores, a quién ayuda, la transformación, lo que la hace única y contra qué lucha. Escribe su ESENCIA DE MARCA, una tarjeta que se lee en 20 segundos y que le hace decir «esto soy yo».

- proposito: una frase, máximo 20 palabras, por qué existe su marca.
- valores: exactamente 3, una o dos palabras cada uno, con mayúscula inicial.
- cliente: a quién ayuda, en una frase, máximo 20 palabras.
- antes: cómo llega su cliente, una frase corta.
- despues: cómo sale, una frase corta.
- diferencial: lo que solo ella hace o puede decir, una frase, máximo 25 palabras.
- enemigo: aquello contra lo que lucha, una frase corta.
- posicionamiento: una frase con la forma «Ayudo a [quién] a [resultado] sin [lo que odia]», máximo 25 palabras.

## FORMATO
Devuelve SOLO este JSON, sin texto antes ni después:
{"proposito":"...","valores":["...","...","..."],"cliente":"...","antes":"...","despues":"...","diferencial":"...","enemigo":"...","posicionamiento":"..."}`

const SYSTEM_LIBRO = `${BASE}

Una persona ha terminado el reto 1 del Intensivo Salvaje: su identidad, su marca interna y su marca externa. Con todo eso escribes su BRAND BOOK. Lo va a leer ella, y lo va a dar a su IA para que conozca su marca en cada conversación. Por eso cada campo tiene que ser útil para escribir contenido, copy y diseño, nunca relleno.

## CAMPOS
marca
- mision: una frase, máximo 25 palabras.
- historia: su porqué contado en 2 o 3 frases, en primera persona, listo para usar en una bio larga o un vídeo.
- valores: 3, cada uno con nombre (1 o 2 palabras) y significado (cómo se nota en su forma de trabajar, una frase).
- diferencial: lo que solo ella hace y solo ella puede decir, 1 o 2 frases.
- enemigo: aquello contra lo que lucha su marca, 1 o 2 frases.
- posicionamiento: «Ayudo a [quién] a [resultado] sin [lo que odia]», máximo 25 palabras.

avatar (su cliente ideal, deducido de la respuesta 3 de la marca interna y del resto)
- quien: quién es, a qué se dedica, momento vital, 2 frases.
- situacion: qué le pasa cuando llega, 2 frases.
- antes y despues: una frase cada uno.
- dolores: los 3 dolores principales, profundos, los que no cuenta a nadie. Cada uno con titulo (2 a 4 palabras, sin punto final, se lee de un vistazo) y frase (una sola frase, máximo 14 palabras, que lo concreta).
- deseos: los 3 deseos principales, mismo formato: titulo de 2 a 4 palabras y frase de máximo 14 palabras.
- creencias: las 3 creencias limitantes que más le impiden conseguir esos deseos. titulo: la creencia tal como la piensa el avatar, en primera persona, máximo 10 palabras, sin comillas. frase: por qué la frena, máximo 14 palabras.

voz
- mantra: la frase o mantra de la respuesta 3 de la marca externa, pulida para que se recuerde sin cambiar su sentido. Es la única frase que puede parecerse a lo que escribió.
- personalidad: 3 adjetivos.
- tono: cómo habla la marca, 2 frases.
- reglas: 4 reglas de escritura concretas (trato de tú o usted, longitud, ritmo, humor…).
- ejemplos: 3 frases de ejemplo escritas con su voz, listas para usar en un post.
- siempre: 5 palabras o expresiones que usa.
- nunca: 5 palabras o expresiones que no usa jamás.

visual
- sensacion: lo que se siente en el primer segundo, una frase.
- colores: 5 colores coherentes con lo que pidió y lejos de lo que rechaza, cada uno con nombre evocador, hex (#RRGGBB) y uso (fondo, texto, acento, detalle…). Que combinen y tengan contraste suficiente para leer.
- tipografia: la pareja que eligió, tal cual te la indico, y en qué se usa cada una.
- imagen: 4 pautas de estilo de foto y vídeo (luz, lugares, cómo sale ella, encuadre).

reglas
- siempre: 4 principios de marca, máximo 10 palabras cada uno, empezando por un verbo (por ejemplo «Habla desde la experiencia vivida»). Formulados como norma profesional, no como copia de su respuesta.
- nunca: 4 límites de marca, mismo formato, empezando por un verbo en infinitivo o una negación clara.

## FORMATO
Devuelve SOLO este JSON, sin texto antes ni después:
{"marca":{"mision":"","historia":"","valores":[{"nombre":"","significado":""}],"diferencial":"","enemigo":"","posicionamiento":""},"avatar":{"quien":"","situacion":"","antes":"","despues":"","dolores":[{"titulo":"","frase":""}],"deseos":[{"titulo":"","frase":""}],"creencias":[{"titulo":"","frase":""}]},"voz":{"mantra":"","personalidad":[],"tono":"","reglas":[],"ejemplos":[],"siempre":[],"nunca":[]},"visual":{"sensacion":"","colores":[{"nombre":"","hex":"","uso":""}],"tipografia":"","imagen":[]},"reglas":{"siempre":[],"nunca":[]}}`

// Lee el JSON de la IA. Si cerró una llave o un corchete antes de tiempo
// («Unexpected non-whitespace character after JSON»), quita ese cierre y vuelve a leer.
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
  return JSON.parse(primerJSON(texto))
}

// El primer objeto JSON completo del texto, aunque la IA añada algo antes o después.
// Cuenta llaves fuera de las comillas, respetando los caracteres escapados.
function primerJSON(t: string): string {
  const ini = t.indexOf('{')
  if (ini < 0) return t
  let prof = 0, enTexto = false, escape = false
  for (let i = ini; i < t.length; i++) {
    const c = t[i]
    if (enTexto) {
      if (escape) escape = false
      else if (c === '\\') escape = true
      else if (c === '"') enTexto = false
    } else if (c === '"') enTexto = true
    else if (c === '{') prof++
    else if (c === '}' && --prof === 0) return t.slice(ini, i + 1)
  }
  return t.slice(ini)
}

// Tope por respuesta: protege del abuso y fija el coste máximo por persona.
const MAX = 1500
const limpia = (v: unknown, n: number) =>
  Array.isArray(v) ? v.slice(0, n).map((r) => String(r ?? '').trim().slice(0, MAX)) : []
const bloque = (titulo: string, preguntas: string[], resp: string[]) =>
  `## ${titulo}\n\n${preguntas.map((p, i) => `${i + 1}. ${p}\n${resp[i] || '(sin respuesta)'}`).join('\n\n')}`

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

  const tipo = body.tipo === 'brandbook' ? 'brandbook' : 'esencia'
  const interna = limpia(body.interna, INTERNA.length)
  const externa = limpia(body.externa, EXTERNA.length)
  const identidad = limpia(body.identidad, IDENTIDAD.length)
  const nombre = String(body.nombre ?? '').trim().slice(0, 60)

  if (interna.filter(Boolean).length < 4 || (tipo === 'brandbook' && externa.filter(Boolean).length < 3)) {
    return NextResponse.json({ error: 'faltan_respuestas' }, { status: 400, headers: CORS })
  }

  const partes = [nombre ? `Se llama ${nombre}.` : '', bloque('MARCA INTERNA', INTERNA, interna)]
  if (tipo === 'brandbook') {
    partes.push(bloque('MARCA EXTERNA', EXTERNA, externa))
    if (identidad.filter(Boolean).length) partes.push(bloque('IDENTIDAD (contexto, no lo copies)', IDENTIDAD, identidad))
    partes.push(`Tipografía elegida: ${externa[5] || 'no eligió; propón una pareja coherente'}.`)
  }
  const prompt = `${partes.filter(Boolean).join('\n\n')}\n\nEscribe su ${tipo === 'brandbook' ? 'brand book' : 'esencia de marca'}.`

  let ultimoError: unknown
  for (let intento = 0; intento < 3; intento++) try {
    // Sonnet 5 piensa por defecto y ese pensamiento cuenta en maxOutputTokens:
    // margen amplio y esfuerzo medio, como en el pergamino.
    const { text, usage } = await generateText({
      model: pickModel('sonnet'),
      system: tipo === 'brandbook' ? SYSTEM_LIBRO : SYSTEM_ESENCIA,
      prompt,
      maxOutputTokens: tipo === 'brandbook' ? 16000 : 8000,
      providerOptions: { anthropic: { effort: 'medium' } },
    })
    console.info('[marca]', tipo, 'tokens', usage.inputTokens, usage.outputTokens)
    let obj: unknown
    try {
      obj = leerJSON(text)
    } catch (e) {
      console.error('[marca] JSON ilegible, fragmento:', text.slice(0, 160).replace(/\s+/g, ' '), '…', text.slice(-200).replace(/\s+/g, ' '))
      throw e
    }
    const datos = tipo === 'brandbook' ? esquemaLibro.parse(obj) : esquemaEsencia.parse(obj)
    return NextResponse.json(datos, { headers: CORS })
  } catch (e) {
    ultimoError = e
  }
  console.error('[marca]', ultimoError)
  return NextResponse.json({ error: 'ia_fallo' }, { status: 502, headers: CORS })
}
