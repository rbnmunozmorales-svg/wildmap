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
    .describe('Exactamente 6 propuestas distintas'),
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

function pickSix<T>(items: T[]): T[] {
  if (items.length >= 6) return items.slice(0, 6)
  // Pad con duplicados solo si la IA respondió menos de 6
  const out = [...items]
  while (out.length < 6 && items.length > 0) {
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

const SYSTEM_NAMES = `Eres el generador de nombres para productos digitales de
WildsLaunch.

REGLAS INVIOLABLES:
- Cada nombre tiene como MÁXIMO 3 palabras (1, 2 o 3 palabras).
- En español neutro hispanohablante.
- Que suene a marca real, evocador y memorable.
- NO usar genéricos vacíos ("Curso de…", "Programa Online", "Mi Curso").
- NO incluir el tipo de producto en el nombre ("Mentoría X", "Curso Y").
- Devuelve EXACTAMENTE 6 propuestas, distintas entre sí.

USA ESTAS 4 FÓRMULAS DE NAMING (idealmente una o dos propuestas por
fórmula para que las 6 cubran un abanico amplio):

1. Método + Acrónimo
   El nombre forma una palabra con significado donde cada letra
   representa una fase/pilar del método.
   Ejemplos: "Método S.E.E.D.", "Método A.L.V.A.", "Método A.U.R.A."

2. Método + Beneficio
   Describe el resultado directo que el cliente conseguirá.
   Ejemplos: "Método CreceTUBE", "Método Libertad Digital",
   "Método Vuelo Propio", "Método Cuerpos en Calma"

3. Método + Palabra clave memorable
   Palabra potente, latín o evocadora directamente relacionada con el
   nicho.
   Ejemplos: "Método Abundantia", "Método 11.10K", "Método Salvaje",
   "Método Fénix"

4. Nombre evocador corto
   1-2 palabras con fuerza emocional ligadas al destino del cliente.
   Sin la palabra "Método" delante.
   Ejemplos: "Diosas", "Reset", "Vuelo Propio", "Reinas",
   "Despierta", "Cumbre"`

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
      'Genera EXACTAMENTE 6 nombres distintos siguiendo las 4 fórmulas (cubre las 4 con al menos una propuesta cada una). Máximo 3 palabras cada nombre. Responde SOLO el JSON con la clave "names" — array de 6 strings.',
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

    // Validamos: máx 4 palabras (acepta "Método" + 3) y mínimo 2 chars
    const filtered = (object.names ?? []).filter((n) => wordCount(n) <= 4 && n.length >= 2)
    const names = pickSix(filtered.length >= 6 ? filtered : object.names ?? [])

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
