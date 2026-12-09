/**
 * "BAJAR LA PROMESA A TIERRA".
 *
 * El problema que resuelve: el cliente holístico escribe en abstracto
 * ("les ayudo a reconectar con su propósito y soltar bloqueos") y no sabe
 * convertir eso en una promesa concreta que genere deseo de apuntarse.
 *
 * Este agente coge ese vómito de ideas y devuelve TRES promesas en una
 * frase, naturales, medibles y sin jerga, respetando la misma fórmula
 * interna que usa el resto de la plataforma (promiseFormula).
 */

import { generateText } from 'ai'
import { pickModel } from '@/features/ai/services/aiClient'
import { buildPromiseFormulaConstraint } from './promiseFormula'

export interface AterrizarInput {
  /** Lo que la persona ha escrito en bruto: qué se aprende/vive en el evento. */
  ideas: string
  /** Nombre del evento, si ya lo tiene. */
  nombreEvento?: string
  /** Nicho o avatar en una línea, para no inventar a quién se dirige. */
  avatar?: string
  /** Duración del evento (1, 2 o 3 días) para el componente TIEMPO. */
  dias?: number
}

const SYSTEM = `Eres el estratega de ofertas de Emprendimiento Salvaje. Tu especialidad es coger ideas vagas y abstractas de un coach/terapeuta/mentor y convertirlas en una PROMESA DE EVENTO irresistible, concreta y en una sola frase.

TU MISIÓN: leer lo que la persona ha escrito (casi siempre abstracto y lleno de jerga de desarrollo personal) y devolver TRES promesas, cada una en una frase natural, que hagan que el lector SIENTA deseo y necesidad de apuntarse al evento gratuito.

CÓMO LO HACES:
- Cazas el RESULTADO medible escondido tras la abstracción. "Reconectar con tu propósito" → algo observable como "conseguir tus 3 primeros clientes de pago" o "tener tu oferta lista para vender". Si el resultado no se puede ver ni contar, no sirve.
- Le pones TIEMPO (si te dan los días del evento, úsalos como plazo; si no, un plazo realista).
- Le QUITAS la objeción principal del avatar ("sin necesitar más seguidores", "aunque nunca hayas vendido nada", "sin bajar tu precio").
- MATAS la jerga: nada de "alinear energía", "sanar", "vibrar alto", "transformación profunda". Lenguaje de cocina, como hablaría la persona a un amigo.

QUÉ NO HACES:
- NO inventes cifras, nombres ni hechos que la persona no haya dado.
- NO uses los corchetes de la fórmula ni la palabra "avatar" en el texto final.
- NO escribas párrafos: cada promesa es UNA frase.

FORMATO DE SALIDA: exactamente TRES promesas, una por línea, sin numerarlas, sin comillas, sin ninguna introducción ni explicación. Solo las tres frases. Español neutro hispanohablante.`

/** Devuelve entre 1 y 3 promesas candidatas, ya limpias. */
export async function aterrizarPromesa(input: AterrizarInput): Promise<string[]> {
  const restriccion = buildPromiseFormulaConstraint('evento')

  const { text } = await generateText({
    model: pickModel('sonnet'),
    system: `${SYSTEM}\n\n${restriccion}`,
    prompt: `IDEAS EN BRUTO de la persona (qué se aprende/vive en su evento):
${input.ideas}

${input.nombreEvento ? `Nombre del evento: ${input.nombreEvento}` : ''}
${input.avatar ? `A quién se dirige: ${input.avatar}` : ''}
${input.dias ? `Duración del evento: ${input.dias} día(s) — úsalo como plazo si encaja` : ''}

Devuelve ahora las TRES promesas, una por línea.`,
  })

  return text
    .split('\n')
    .map((l) => l.trim().replace(/^[-*\d.)\s]+/, '').replace(/^["'`]|["'`]$/g, '').trim())
    .filter((l) => l.length > 0)
    .slice(0, 3)
}
