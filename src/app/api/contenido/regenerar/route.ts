/**
 * POST /api/contenido/regenerar
 *
 * Devuelve UNA pieza nueva de contenido para @emprendimientosalvaje,
 * del mismo día, nivel y tipo que la que se quiere sustituir.
 *
 * Lo llama el botón "Probar otra" del panel Contenido IG del ESHQ, que
 * es un HTML local abierto con file://. Por eso,
 *   · CORS abierto (el origen de un file:// es "null")
 *   · Token simple en cabecera para que no lo use cualquiera que
 *     adivine la URL. No es Fort Knox, es un cerrojo contra el abuso
 *     casual. La API key de Anthropic nunca sale de Vercel.
 *
 * Cuerpo esperado,
 * {
 *   dia: "Lunes",
 *   nivel: "TOFU" | "MOFU" | "BOFU",
 *   formato: "Reel" | "Carrusel",
 *   tipo: "Atracción" | "Nutrición" | "Storytelling" | "Producto",
 *   actual: { gancho, puntos, cta },     // la que se descarta
 *   otras:  [{ gancho }, ...]            // para no repetirse
 * }
 */

import { NextResponse, type NextRequest } from 'next/server'
import { generateObject } from 'ai'
import { z } from 'zod'
import { pickModel } from '@/features/ai/services/aiClient'
import { MATERIAL, AVATAR, PATRONES_GANCHO, CTA_POR_NIVEL } from './material'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Token compartido con el ESHQ. Sin secreto real, solo anti abuso casual. */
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
// int y record, así que las restricciones de longitud van en el prompt,
// no en el schema.
const piezaSchema = z.object({
  gancho: z.string(),
  puntos: z.array(z.string()),
  cta: z.string(),
  fuente: z.string(),
})

export async function POST(req: NextRequest) {
  if (req.headers.get('X-Salvaje-Token') !== TOKEN) {
    return NextResponse.json({ error: 'no_autorizado' }, { status: 401, headers: CORS })
  }

  let body: {
    dia?: string
    nivel?: string
    formato?: string
    tipo?: string
    actual?: { gancho?: string; puntos?: string[]; cta?: string }
    otras?: Array<{ gancho?: string }>
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'json_invalido' }, { status: 400, headers: CORS })
  }

  const { dia = 'Lunes', nivel = 'TOFU', formato = 'Reel', tipo = 'Atracción' } = body
  const ganchoDescartado = body.actual?.gancho ?? ''
  const ganchosSemana = (body.otras ?? []).map(o => o.gancho).filter(Boolean)

  const system = `Eres el generador de contenido de Instagram de Rubén Salvaje (@emprendimientosalvaje).

Devuelves UNA sola pieza. Nada más.

## AVATAR
${AVATAR}

## MATERIAL VERIFICADO (lo único que puedes usar)
${MATERIAL}

## PATRONES DE GANCHO
${PATRONES_GANCHO}

## LONGITUDES OBLIGATORIAS
- Gancho, 12 palabras o menos
- Cada punto del contexto, 8 palabras o menos
- 3 puntos por defecto, 4 como máximo
- CTA, 14 palabras o menos

## VOZ
- Reading level 5. Frases cortas, palabras comunes, una idea por frase
- Ofensivo Amor, directo, firme, masculino
- Sin guiones, siempre comas
- Porcentajes con símbolo %
- Cero motivacional genérico, cero espiritualidad New Age

## PROHIBIDO
- "en un mundo cada vez más", "déjame decirte algo", "aquí está la verdad"
- "esto lo cambia todo", "la clave está en", "y aquí viene lo interesante"
- "el método aburrido"
- Empezar con "hoy voy a hablar de"
- Inventar cifras, casos, historias o datos que no estén en el material
- Usar la ruina de Rubén salvo que sea imprescindible (máximo 1 de cada 10 piezas)

## FILTRO ANTES DE DEVOLVER
1. ¿Podría publicar esto cualquier coach? → si sí, específica con material real
2. ¿Uso material verificado? → si no, búscalo
3. ¿Parece IA? → si sí, simplifica
4. ¿Hay una sola idea? → si no, corta
5. ¿Se entiende inmediatamente? → si no, baja el nivel

El campo "fuente" dice de dónde sale la pieza. Ejemplos, "Anticreencia · necesito más seguidores", "Caso verificado · Miriam", "Analogía · el Birkin de Hermès", "Framework propio · los 4 ingredientes".`

  const prompt = `Genera una pieza NUEVA para,

Día, ${dia}
Nivel, ${nivel}
Tipo, ${tipo}
Formato, ${formato}

CTA que debe llevar, ${CTA_POR_NIVEL[nivel] ?? CTA_POR_NIVEL.TOFU}

DESCARTA este ángulo, ya no vale,
"${ganchoDescartado}"

Y NO repitas ninguno de estos, que ya están en la semana,
${ganchosSemana.map(g => `- "${g}"`).join('\n') || '(ninguno)'}

Busca un ángulo distinto del material. Otra historia, otra analogía, otra anticreencia.`

  try {
    const { object } = await generateObject({
      model: pickModel('sonnet'),
      schema: piezaSchema,
      system,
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
