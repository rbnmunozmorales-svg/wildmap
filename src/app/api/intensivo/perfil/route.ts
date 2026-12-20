/**
 * POST /api/intensivo/perfil
 *
 * Reto 2 del Intensivo Salvaje, fase 2 (La implementación).
 * Con el brand book del reto 1 y sus respuestas de marca interna escribe su
 * perfil de Instagram: nombre con palabra clave, biografía y las 9 publicaciones
 * del grid nuevo, cada una con su portada, gancho, qué contar y cierre.
 *
 * El orden del grid es fijo (lo decide Rubén):
 *   1 historia (fijada) · 2 caso de éxito, transformación personal o inicio del
 *   camino del guerrero, según su punto (fijada) · 3 a qué se dedica (fijada) ·
 *   4 a 6 TOFU · 7 y 8 MOFU · 9 BOFU hablando a cámara.
 *
 * Mismo patrón que /api/intensivo/marca: CORS abierto y token simple.
 *
 * Cuerpo esperado,
 * { libro: {...brand book...}, interna: string[7], nombre?: "Laura" }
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

const INTERNA = [
  'Lo que ha vivido que le hace querer ayudar',
  'Lo que hará siempre con sus clientes',
  'A quién ayuda o quiere ayudar',
  'Cómo queda esa persona después',
  'Lo que hace que nadie más hace',
  'Lo que ha vivido que nadie más puede contar',
  'Contra qué lucha',
]

// Esquema desnudo a propósito: Anthropic rechaza minItems, maxItems, int y record.
const esquema = z.object({
  nombre: z.string(),
  bio: z.array(z.string()),
  etapa: z.string(),
  posts: z.array(z.object({
    formato: z.string(),
    portada: z.string(),
    gancho: z.string(),
    contar: z.string(),
    cierre: z.string(),
  })),
})

const SYSTEM = `Eres Rubén Salvaje, mentor de coaches, terapeutas y mentores, y un estratega de contenido de Instagram de primer nivel. Escribes claro, directo y sin clichés.

Una persona del Intensivo Salvaje ya tiene su brand book (su marca, su avatar, su voz). Ahora va a profesionalizar su perfil de Instagram y a crear 9 publicaciones para que quien entre vea un perfil nuevo y entienda en 3 segundos quién es, a quién ayuda y por qué seguirla.

## REGLAS
- Español de España, con tildes. Sin guiones, siempre comas. Sin emojis.
- Escribe con SU voz: respeta su tono, sus palabras de siempre y nunca uses sus palabras prohibidas.
- ⛔ No inventes hechos de su vida: ni cifras, ni nombres de clientes, ni logros, ni años de experiencia. Si un contenido necesita un dato que no tienes, dile qué dato real poner, entre corchetes: [tu caso real], [el año en que empezaste].
- ⛔ Nunca copies sus frases. Analiza y escríbelo como un profesional.
- Concreto: cada contenido nace de un dolor, deseo, creencia, enemigo o diferencial de su brand book. Nada genérico que valdría para cualquiera.
- Nada de "transformar vidas", "siguiente nivel", "brillar", "el universo", "vibración".
- Respeta su género si se deduce.

## CAMPOS
- nombre: el campo Nombre de Instagram, que sale en el buscador. Su nombre más una palabra clave de lo que hace: «Laura · Nutricionista hormonal». Máximo 30 caracteres.
- bio: exactamente 2 líneas, cortas y elegantes, entre las dos máximo 90 caracteres.
  Línea 1: qué hace y para quién, como un oficio con su cliente. Ejemplo de forma: «Mentor de coaches y terapeutas que ya tienen clientes».
  Línea 2: lo que consigue su cliente, concreto, máximo 8 palabras. Ejemplo de forma: «De facturar a ratos a vender con sistema».
  Prohibido: «Ayudo a», «me avalan», «pulsa el enlace», listas de logros, frases hechas, primera persona con «yo». Sin punto final.
- etapa: "caso" si sus respuestas muestran que ya ha llevado a clientes a un resultado; "transformacion" si no tiene clientes con resultados pero sí vivió ella misma la transformación que enseña; "guerrero" si está empezando y aún aprende la habilidad que quiere enseñar.
- posts: exactamente 9, en este orden:
  1. Su historia. Reel. El porqué de su marca contado como historia, es la publicación fijada principal.
  2. Según la etapa: "caso" un caso de éxito de un cliente; "transformacion" su transformación personal, antes y después; "guerrero" el inicio de su camino del guerrero, lo que empieza hoy y a dónde va. Reel o carrusel.
  3. A qué se dedica: a quién ayuda, qué va a encontrar en su perfil y por qué seguirla. Reel.
  4, 5 y 6. TOFU: contenido para llegar a gente nueva. Un dolor o una creencia del avatar dicha como la siente, un error frecuente, una verdad que incomoda. Mezcla reels y carruseles.
  7 y 8. MOFU: contenido que demuestra que sabe. Un mini método, pasos, cómo lo hace ella, su forma de ver el problema distinta a la de su sector.
  9. BOFU: Reel hablando a cámara. Invita a trabajar con ella, para quién es y para quién no, y una sola acción.
- Cada post:
  - formato: "Reel" o "Carrusel".
  - portada: el titular que va escrito en la portada, de 3 a 7 palabras, que haga parar el dedo. Sin punto final.
  - gancho: la primera frase que dice o escribe, la que retiene en 3 segundos. Una frase.
  - contar: qué contar, 2 o 3 frases cortas, la idea concreta para ella, no una plantilla.
  - cierre: cómo termina, una frase con la acción que pide.

## FORMATO
Devuelve SOLO este JSON, sin texto antes ni después:
{"nombre":"","bio":["",""],"etapa":"caso|transformacion|guerrero","posts":[{"formato":"","portada":"","gancho":"","contar":"","cierre":""}]}`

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

  const interna = Array.isArray(body.interna)
    ? body.interna.slice(0, 7).map((r) => String(r ?? '').trim().slice(0, MAX)) : []
  const libro = JSON.stringify(body.libro ?? {}).slice(0, 14000)
  const nombre = String(body.nombre ?? '').trim().slice(0, 60)

  if (libro.length < 50 && interna.filter(Boolean).length < 4) {
    return NextResponse.json({ error: 'faltan_datos' }, { status: 400, headers: CORS })
  }

  const prompt = [
    nombre ? `Se llama ${nombre}.` : '',
    `## SU BRAND BOOK\n${libro}`,
    `## SUS RESPUESTAS DE MARCA INTERNA (contexto, no las copies)\n${INTERNA.map((p, i) => `${i + 1}. ${p}\n${interna[i] || '(sin respuesta)'}`).join('\n\n')}`,
    'Escribe su perfil y sus 9 publicaciones.',
  ].filter(Boolean).join('\n\n')

  let ultimoError: unknown
  for (let intento = 0; intento < 3; intento++) try {
    const { text, usage } = await generateText({
      model: pickModel('sonnet'),
      system: SYSTEM,
      prompt,
      maxOutputTokens: 12000,
      providerOptions: { anthropic: { effort: 'medium' } },
    })
    console.info('[perfil] tokens', usage.inputTokens, usage.outputTokens)
    const datos = esquema.parse(leerJSON(text))
    if (datos.posts.length < 9) throw new Error('faltan_posts')
    datos.posts = datos.posts.slice(0, 9)
    datos.bio = datos.bio.slice(0, 2)
    return NextResponse.json(datos, { headers: CORS })
  } catch (e) {
    ultimoError = e
  }
  console.error('[perfil]', ultimoError)
  return NextResponse.json({ error: 'ia_fallo' }, { status: 502, headers: CORS })
}
