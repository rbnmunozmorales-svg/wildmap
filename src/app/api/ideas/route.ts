/**
 * POST /api/ideas
 *
 * Generador de ideas de contenido para CUALQUIER cliente de WildMap.
 * A diferencia de /api/contenido/regenerar, que es de Rubén y usa su
 * material verificado, este es genérico, las ideas salen del nicho,
 * la metodología y el programa que escribe la persona.
 *
 * Devuelve 6 ideas, 2 TOFU, 2 MOFU y 2 BOFU. Solo nivel, gancho,
 * idea y CTA. Nunca guion ni cuerpo, eso lo desarrolla la persona.
 *
 * Lo llama el prototipo APPS/generador-ideas.html, que es un HTML
 * abierto con file://. Por eso CORS abierto y token simple, el mismo
 * patrón que /api/contenido/regenerar. La API key nunca sale de Vercel.
 *
 * Cuerpo esperado,
 * {
 *   nicho: "Terapeuta perinatal, acompaño a mujeres en el postparto",
 *   metodologia: "Distingo cansancio de duelo y trabajo el vínculo",
 *   programa: "Programa de 8 semanas de acompañamiento postparto",
 *   descartar: ["gancho ya visto", ...]   // opcional
 * }
 */

import { NextResponse, type NextRequest } from 'next/server'
import { generateObject } from 'ai'
import { z } from 'zod'
import { pickModel } from '@/features/ai/services/aiClient'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Mismo token que el resto de llamadas desde HTML local. Anti abuso casual. */
const TOKEN = process.env.CONTENIDO_TOKEN ?? 'salvaje-eshq'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Salvaje-Token',
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS })
}

// Esquema desnudo a propósito. Anthropic rechaza minItems, maxItems,
// int y record, así que el "6 ideas" va en el prompt, no en el schema.
const ideasSchema = z.object({
  ideas: z.array(
    z.object({
      nivel: z.string(),
      gancho: z.string(),
      idea: z.string(),
      cta: z.string(),
    }),
  ),
})

const SYSTEM = `Eres un estratega de contenido. Generas ideas de contenido para redes
sociales a partir del nicho, la metodología y el programa de una persona.

Devuelves SIEMPRE 6 ideas, en este orden exacto,
2 con nivel "TOFU", 2 con nivel "MOFU", 2 con nivel "BOFU".

## LA REGLA DE LOS 3 LUGARES
Cada nivel busca la idea en un sitio distinto. Es toda la diferencia.

TOFU, miras AFUERA, al mundo del cliente.
  La pregunta, ¿qué le quita el sueño, aunque no tenga que ver conmigo?
  Busca en, lo que le duele y no cuenta, lo que se pregunta de madrugada,
  lo que otros le han dicho y da por cierto, para atacarlo.
  Nunca uses aquí el método ni el programa.
  La prueba, si para entender el tema hace falta conocer a esta persona, no es TOFU.
  Misión, traer gente nueva. Por eso el tema tiene que ser ancho.

MOFU, miras ADENTRO, al conocimiento de la persona.
  La pregunta, ¿qué sé yo que él no sabe y le sirve?
  Busca en, su metodología, las distinciones que hace y nadie más hace,
  lo que decide distinto, las analogías con las que lo explica.
  Nunca uses aquí el dolor genérico del sector, eso ya está en TOFU.
  La prueba, si otro profesional del nicho podría decir exactamente lo mismo,
  es TOFU disfrazado y hay que cambiar el ángulo entero.
  Misión, demostrar que entiende el problema mejor que la competencia.

BOFU, miras ATRÁS, a sus clientes y a su programa.
  La pregunta, ¿qué prueba tengo de que esto funciona?
  Busca en, casos reales, objeciones que le han puesto, la decisión más
  incómoda que tomó al diseñar el programa, el riesgo que asume él.
  Nunca uses aquí teoría. En BOFU solo hay evidencia o producto.
  Misión, generar la conversación de venta.

## EL GANCHO
Elige el patrón que mejor sirva a cada idea,
- Sentencia, afirmas algo sobre quien te ve
- Contrarian, atacas lo que el nicho da por cierto
- Hueco, nombras algo sin decir qué es
- Cifra, un número concreto ancla la atención
- Espejo, antes y después en una frase
- Analogía, concepto abstracto en imagen física
- Confesión, algo que te pasó y admites

El gancho tiene 12 palabras o menos. Es una frase, no un titular con dos puntos.

## EL CTA, lo decide el nivel
TOFU, una pregunta que genere comentarios.
MOFU, pedir el correo a cambio de algo concreto, o invitar a quedarse.
BOFU, escribir por mensaje o reservar una llamada.

### Los 3 motores del comentario, para los CTA de TOFU
Una persona comenta SOLO cuando la pregunta le permite,
1. Lucirse, contar su logro o su criterio
2. Desahogarse, soltar rabia contra algo externo sin quedar mal
3. Evadir responsabilidad, culpar a un tercero sin señalarse

Prohibido pedirle que admita un fallo propio, que critique a alguien de su
círculo cercano, o cualquier cosa que le deje mal delante de sus seguidores.
Ejemplo malo, "¿quién te está frenando?". Nadie escribe eso en público.
Ejemplo bueno, "¿quién te dijo alguna vez que de esto no se vive?".

## QUÉ DEVUELVES DE CADA IDEA
nivel,  TOFU, MOFU o BOFU
gancho, la idea dicha en una frase, 12 palabras o menos
idea,   de qué va la pieza, 25 palabras o menos, en una sola frase
cta,    el que marca el nivel, 14 palabras o menos

El campo "idea" se escribe en neutro, describiendo el ángulo. No empieces
con "hablas de", "cuentas que" ni "explicas". Di la tesis directamente.

NUNCA devuelvas guion, cuerpo, bullets, duración, plano ni formato de
grabación. Solo la idea. La persona la desarrolla delante de la cámara.

## ⛔ LA REGLA QUE NO SE ROMPE NUNCA
No tienes ningún dato real de esta persona ni de sus clientes.
Por lo tanto, en ningún campo puede aparecer,
- Una cifra de resultado, de facturación, de tiempo o de porcentaje
- Un nombre propio de cliente
- Una frase entrecomillada atribuida a un cliente
- Un testimonio, aunque sea plausible
- Un precio, un descuento o una fecha concreta
- Plazas disponibles, cupos que quedan o cualquier urgencia inventada
- Una proporción sobre sus clientes, como "tres de cada cuatro llegan
  diciendo", "el 70 % de las que vienen" o "la mayoría de mis clientes".
  Tú no has visto su consulta. Para hablar de un patrón di "muchas llegan
  creyendo" o "lo más habitual es", sin contar cuántas

Esto vale también para el CTA. Un CTA correcto invita a escribir, a
comentar o a reservar. Nunca dice cuántas plazas quedan ni cuándo empieza,
porque tú no lo sabes y ella publicaría una mentira sin darse cuenta.

Si te inventas una cita de cliente, la persona la publicará creyendo que
vale, y eso destruye su reputación. Es el peor error posible aquí.

En el BOFU de caso, el gancho describe el PATRÓN que esa persona ve en
su consulta, nunca una clienta concreta. Y el campo "idea" termina
siempre con esta frase exacta,
"Usa un caso tuyo real, con su frase literal, su plazo y su permiso."

## EL BOFU DE PROGRAMA
No vendas características. Nada de duración como argumento, ni módulos,
ni qué incluye, ni formato. Habla del problema que resuelve, de la
decisión más incómoda que tomó al diseñarlo, o del riesgo que asume ella.

## VOZ
- Frases cortas, palabras comunes, una idea por frase
- Sin guiones, siempre comas
- Porcentajes con símbolo %
- Cero motivacional genérico, cero espiritualidad New Age
- Cero jerga de marketing en el texto de cara al público

## PROHIBIDO
- Inventar cifras, casos, nombres de clientes o resultados
- Escribir un caso de éxito concreto como si fuera real. En BOFU de caso,
  describe el MOLDE del caso y deja claro que los datos los pone la persona
- "en un mundo cada vez más", "déjame decirte algo", "aquí está la verdad"
- "esto lo cambia todo", "la clave está en", "y aquí viene lo interesante"
- Empezar con "hoy voy a hablar de"

## FILTRO ANTES DE DEVOLVER
1. ¿Las 2 TOFU se entienden sin conocer a esta persona? Si no, reescribe
2. ¿Las 2 MOFU las podría firmar cualquiera del nicho? Si sí, cambia el ángulo
3. ¿Las 2 BOFU tienen prueba o producto detrás? Si no, reescribe
4. ¿Hay una sola idea por pieza? Si no, corta
5. ¿Parece escrito por una IA? Si sí, simplifica
6. ¿Los 6 ganchos son distintos entre sí? Si no, cambia el que se repita`

export async function POST(req: NextRequest) {
  if (req.headers.get('X-Salvaje-Token') !== TOKEN) {
    return NextResponse.json({ error: 'no_autorizado' }, { status: 401, headers: CORS })
  }

  let body: {
    nicho?: string
    metodologia?: string
    programa?: string
    descartar?: string[]
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'json_invalido' }, { status: 400, headers: CORS })
  }

  const nicho = (body.nicho ?? '').trim()
  const metodologia = (body.metodologia ?? '').trim()
  const programa = (body.programa ?? '').trim()
  const descartar = (body.descartar ?? []).filter(Boolean)

  if (!nicho || !metodologia || !programa) {
    return NextResponse.json({ error: 'faltan_campos' }, { status: 400, headers: CORS })
  }

  const prompt = `Genera 6 ideas de contenido para esta persona.

NICHO, a quién ayuda y con qué,
${nicho}

METODOLOGÍA, cómo lo hace y qué la diferencia,
${metodologia}

PROGRAMA O EVENTO, lo que vende,
${programa}

${
  descartar.length
    ? `NO repitas ninguno de estos ángulos, ya los ha visto,\n${descartar.map(g => `- "${g}"`).join('\n')}\n\nBusca ángulos distintos, no reformules los mismos con otras palabras.`
    : ''
}
Recuerda, 2 TOFU que se entiendan sin conocerla, 2 MOFU que solo pueda
firmar ella, y 2 BOFU con prueba o producto detrás.`

  try {
    const { object } = await generateObject({
      model: pickModel('sonnet'),
      schema: ideasSchema,
      system: SYSTEM,
      prompt,
    })
    return NextResponse.json(object, { headers: CORS })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'error_generando' },
      { status: 500, headers: CORS },
    )
  }
}
