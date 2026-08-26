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

const SYSTEM_NAMES = `Eres el generador de nombres para productos digitales
de Emprendimiento Salvaje.

Genera EXACTAMENTE 6 nombres para un producto digital.

REGLAS ESTRICTAS que debes cumplir SIN EXCEPCIÓN:
- MÁXIMO 3 palabras por nombre. Si superas 3 palabras, el nombre es
  INVÁLIDO y debes descartarlo.
- En español neutro hispanohablante.
- Que suenen a RESULTADO, no a proceso.
- Que sean memorables y fáciles de pronunciar.
- NUNCA uses el nombre del nicho completo como nombre de producto
  (ej: "Educación canina en positivo" → INVÁLIDO).
- NO usar genéricos vacíos ("Curso de…", "Programa Online", "Mi Curso").
- NO incluir el tipo de producto en el nombre ("Mentoría X", "Curso Y").

USA ESTAS 4 FÓRMULAS (cubre las 4 — al menos una propuesta por fórmula):

1. Método + Acrónimo con significado
   Cada letra del acrónimo representa una fase/pilar del método.
   Ejemplos: "Método S.E.E.D.", "Método A.L.V.A.", "Método A.U.R.A."

2. Método + Beneficio directo
   Describe el resultado que el cliente conseguirá.
   Ejemplos: "Método Libertad Canina", "Método Cuerpos en Calma",
   "Método Vuelo Propio"

3. Método + Palabra clave potente
   Palabra evocadora, en latín o de fuerza simbólica relacionada con el
   nicho.
   Ejemplos: "Método Abundantia", "Método Fénix", "Método Salvaje"

4. Nombre evocador de 1-2 palabras
   Sin la palabra "Método" delante. Fuerza emocional ligada al destino
   del cliente.
   Ejemplos: "Conexión Canina", "Reset Perruno", "Diosas", "Despierta",
   "Cumbre"`

export async function generateProductNames(
  input: NameInput
): Promise<{ names: string[]; error?: string }> {
  try {
    const userPrompt = [
      `Producto digital sobre: ${input.resultadoPrometido || input.paraQuien || 'tema del usuario'}`,
      `Tipo: ${input.productType}`,
      input.rawName ? `Borrador del usuario: "${input.rawName}"` : null,
      input.paraQuien ? `Para quién: ${input.paraQuien}` : null,
      '',
      'Devuelve SOLO un JSON con la clave "names" — array de exactamente 6 strings. Cumple las 4 fórmulas y el máximo de 3 palabras por nombre.',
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

    // Filtro estricto: máx 4 palabras (acepta "Método" + 3), mínimo
    // 2 chars. Si la IA emite uno > 4 palabras, NO se muestra como
    // chip — coherente con el contador de palabras del input
    // (verde ≤4, ámbar 5-6, rojo >6).
    const filtered = (object.names ?? []).filter(
      (n) => wordCount(n) <= 4 && n.length >= 2
    )
    // Si la IA cumplió bien hay >=6 válidos; si por accidente hubo
    // algunos > 4 palabras, devolvemos solo los válidos (puede ser
    // menos de 6) — preferimos mostrar 4-5 buenos chips que rellenar
    // con basura para llegar a 6.
    const names = filtered.length >= 6 ? filtered.slice(0, 6) : filtered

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
