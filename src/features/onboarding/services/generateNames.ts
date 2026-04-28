'use server'

import { z } from 'zod'
import { generateObject, type LanguageModel } from 'ai'
import { pickModel } from '@/features/ai/services/aiClient'

// ─── Schemas ────────────────────────────────────────────────────────────────

const namesSchema = z.object({
  names: z
    .array(
      z
        .string()
        .min(2)
        .max(40)
        .describe('Nombre de marca de 1-3 palabras')
    )
    .describe('Exactamente 3 propuestas distintas'),
})

const taglinesSchema = z.object({
  taglines: z
    .array(
      z
        .string()
        .min(3)
        .max(40)
        .describe('Tagline de 2-4 palabras')
    )
    .describe('Exactamente 3 taglines'),
})

// ─── Helpers de validación post-respuesta ───────────────────────────────────
// (Anthropic JSON Schema rechaza minItems/maxItems > 1. Validamos a mano.)

function pickThree<T>(items: T[]): T[] {
  if (items.length >= 3) return items.slice(0, 3)
  // Pad con duplicados solo si la IA respondió menos de 3 (raro pero posible)
  const out = [...items]
  while (out.length < 3 && items.length > 0) {
    out.push(items[out.length % items.length])
  }
  return out
}

function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length
}

// ─── Public API ─────────────────────────────────────────────────────────────

interface NameInput {
  rawName: string
  productType: string
  resultadoPrometido: string
  paraQuien: string
}

const SYSTEM_NAMES = `Eres el generador de nombres de marca para infoproductos
de WildsLaunch.

REGLAS INVIOLABLES:
- Cada nombre tiene como MÁXIMO 3 palabras (1, 2 o 3 palabras).
- En español neutro hispanohablante.
- Que suene a marca real, evocador y memorable.
- Que conecte con el resultado prometido o con el método.
- NO usar genéricos vacíos ("Curso de…", "Programa Online", "Mi Curso").
- NO incluir el tipo de producto en el nombre ("Mentoría X", "Curso Y").
- Las 3 propuestas deben ser claramente distintas entre sí en estilo
  (una más poética, una más directa, una más conceptual).

EJEMPLOS DEL ESTILO BUSCADO:
- "Diosas" (1 palabra, evocador)
- "Método Salvaje" (2 palabras, identidad fuerte)
- "Automatube" (1 palabra, neologismo)
- "Flow 90" (2 elementos, número como branding)
- "Código Libre" (2 palabras, manifiesto)
- "11.10K" (cifra como marca)
- "Reset" (1 palabra, transformación)`

export async function generateProductNames(
  input: NameInput
): Promise<{ names: string[]; error?: string }> {
  try {
    const userPrompt = [
      `Tipo de producto: ${input.productType}`,
      input.rawName ? `Borrador del usuario: "${input.rawName}"` : null,
      input.resultadoPrometido ? `Resultado prometido: ${input.resultadoPrometido}` : null,
      input.paraQuien ? `Para quién es: ${input.paraQuien}` : null,
      '',
      'Genera 3 nombres de marca de 1-3 palabras máximo. Responde SOLO el JSON con la clave "names".',
    ]
      .filter(Boolean)
      .join('\n')

    const model = pickModel('sonnet') as LanguageModel
    const { object } = await generateObject({
      model,
      schema: namesSchema,
      messages: [
        { role: 'system', content: SYSTEM_NAMES },
        { role: 'user', content: userPrompt },
      ],
    })

    // Filtrar a los que respeten el límite de 3 palabras
    const filtered = (object.names ?? []).filter((n) => wordCount(n) <= 3 && n.length >= 2)
    const names = pickThree(filtered.length >= 3 ? filtered : object.names ?? [])

    return { names }
  } catch (e) {
    console.error('[generateProductNames]', e instanceof Error ? e.message : e)
    return { names: [], error: e instanceof Error ? e.message : 'Error generando nombres' }
  }
}

interface TaglineInput {
  productName: string
  resultadoPrometido?: string
  paraQuien?: string
  tono?: string
}

const SYSTEM_TAGLINES = `Eres el generador de taglines (claims) cortos
para identidades de marca.

REGLAS:
- Cada tagline tiene 2-4 palabras como máximo.
- Mayúsculas iniciales o mayúsculas completas (estilo letterspaced).
- Que evoque el resultado o la promesa, no descripciones genéricas.
- En español neutro hispanohablante.
- Las 3 propuestas deben ser distintas entre sí.

EJEMPLOS:
- "DESPIERTA TU MAGIA"
- "Vive Salvaje"
- "MÉTODO 11.10K"
- "Tu Era Empieza"
- "RESULTADOS REALES"`

export async function generateTaglines(
  input: TaglineInput
): Promise<{ taglines: string[]; error?: string }> {
  try {
    const userPrompt = [
      `Marca: ${input.productName}`,
      input.resultadoPrometido ? `Promesa: ${input.resultadoPrometido}` : null,
      input.paraQuien ? `Para: ${input.paraQuien}` : null,
      input.tono ? `Tono: ${input.tono}` : null,
      '',
      'Genera 3 taglines de 2-4 palabras. Responde SOLO el JSON con la clave "taglines".',
    ]
      .filter(Boolean)
      .join('\n')

    const model = pickModel('sonnet') as LanguageModel
    const { object } = await generateObject({
      model,
      schema: taglinesSchema,
      messages: [
        { role: 'system', content: SYSTEM_TAGLINES },
        { role: 'user', content: userPrompt },
      ],
    })

    const filtered = (object.taglines ?? []).filter((t) => {
      const wc = wordCount(t)
      return wc >= 1 && wc <= 4 && t.length >= 3
    })
    const taglines = pickThree(filtered.length >= 3 ? filtered : object.taglines ?? [])
    return { taglines }
  } catch (e) {
    console.error('[generateTaglines]', e instanceof Error ? e.message : e)
    return {
      taglines: ['TU MARCA', 'EMPIEZA AHORA', 'HAZLO REAL'],
      error: e instanceof Error ? e.message : undefined,
    }
  }
}
