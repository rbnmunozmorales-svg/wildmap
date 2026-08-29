/**
 * Wrapper centralizado para llamadas a la IA con metodología cacheada.
 *
 * Todos los prompts de Emprendimiento Salvaje pasan por aquí. El beneficio clave:
 * la metodología del curso (PDFs leídos) va en una parte SEPARADA del
 * system message y se marca con `cacheControl: ephemeral`. Anthropic
 * reutiliza ese bloque cacheado en llamadas subsecuentes dentro de 5 min
 * con un descuento del 90%.
 *
 * Consecuencia económica con 200+ usuarios:
 * - 1ª generación del día (cache miss): ~$0.15-0.25
 * - Regeneraciones siguientes (cache hit): ~$0.02-0.05
 * - Usuario que edita un solo bloque → prácticamente gratis
 */

import { generateText, generateObject, streamText, type LanguageModel } from 'ai'
import type { ZodType } from 'zod'
import { readMetodologiaMulti } from './readMetodologia'
import { pickModel, type ModelTier } from './aiClient'

interface BaseOptions {
  /** PDFs de docs/Metodologia/PDF METODOLOGIA/ que alimentan el contexto. */
  pdfs: readonly string[]
  /** Instrucciones estáticas de rol + reglas (se cachean junto con los PDFs). */
  systemRole: string
  /** Datos específicos del usuario/lanzamiento (NO se cachean). */
  userPrompt: string
  /** Modelo: 'sonnet' por defecto (creativo), 'haiku' para estructurados simples. */
  tier?: ModelTier
}

/** Construye el mensaje system en 2 partes: role+PDFs (cacheado) y nada dinámico. */
async function buildCachedMessages(opts: BaseOptions) {
  const metodologia = await readMetodologiaMulti(opts.pdfs)
  const cacheableSystem = `${opts.systemRole}

METODOLOGÍA DE REFERENCIA (del curso 11.10K de Emprendimiento Salvaje):
${metodologia}`

  return [
    {
      role: 'system' as const,
      content: cacheableSystem,
      providerOptions: {
        anthropic: { cacheControl: { type: 'ephemeral' as const } },
      },
    },
    {
      role: 'user' as const,
      content: opts.userPrompt,
    },
  ]
}

/** Llamada de texto libre con caching de metodología. */
export async function generateTextWithMetodologia(
  opts: BaseOptions & { maxTokens?: number }
): Promise<string> {
  const messages = await buildCachedMessages(opts)
  const model = pickModel(opts.tier) as LanguageModel

  const { text } = await generateText({
    model,
    messages,
  })
  return text.trim()
}

/** Llamada estructurada (JSON) con caching de metodología. */
export async function generateObjectWithMetodologia<T>(
  opts: BaseOptions & { schema: ZodType<T> }
): Promise<T> {
  const messages = await buildCachedMessages(opts)
  const model = pickModel(opts.tier) as LanguageModel

  const { object } = await generateObject({
    model,
    messages,
    schema: opts.schema,
  })
  return object as T
}

/**
 * Igual que `generateTextWithMetodologia`, pero en flujo.
 *
 * POR QUE EXISTE. Una respuesta larga (un brand book entero son miles
 * de tokens) tarda mas de un minuto en generarse. Sin flujo, la
 * peticion se queda callada todo ese rato y la conexion se cae:
 * "Cannot connect to API: other side closed", reproducido el 29 ago
 * 2026 a 189 segundos y tres reintentos. Con flujo llegan tokens sin
 * parar y no hay silencio que cortar.
 *
 * Devuelve el texto completo, no el flujo: quien llama no tiene que
 * saber nada de esto.
 */
export async function streamTextWithMetodologia(
  opts: BaseOptions
): Promise<string> {
  const messages = await buildCachedMessages(opts)
  const model = pickModel(opts.tier) as LanguageModel

  const { textStream } = streamText({ model, messages })

  let texto = ''
  for await (const trozo of textStream) texto += trozo
  return texto.trim()
}
