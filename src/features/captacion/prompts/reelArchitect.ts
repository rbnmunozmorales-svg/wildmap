/**
 * AGENTE: reel-architect
 *
 * Construye el reel COMPLETO a partir de un hook elegido. Output:
 *   - structure: framework usado (uso interno, no se muestra al usuario)
 *   - script: GUION NARRATIVO CONTINUO listo para leer en cámara,
 *     aproximadamente 1 minuto (130-160 palabras). SIN etiquetas
 *     "Beat 1/Beat 2" — texto fluido como en vivo.
 *   - cta: llamada al evento gratuito
 *   - caption: pie de post optimizado
 *   - hashtags: 6 hashtags balanceados
 *   - duration_seconds: 60 por defecto (1 minuto)
 *   - filming_notes: indicaciones de cámara/encuadre globales
 */

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from '@/features/launch/prompts/promiseFormula'
import { loadCaptacionMethodology } from './captacionMethodology'
import { bloqueMarcaInterna } from './marcaInterna'
import { ESTILO_DE_GUION, ESTILO_DE_PIE } from './estiloEscritura'
import { hookSchema, type Hook } from './hookMaster'

export const REEL_STRUCTURES = [
  'tres_puntos',
  'antes_despues',
  'mito_vs_realidad',
  'error_comun',
  'contraintuicion',
  'comparativa',
  'storytime',
  'pas',
] as const
export type ReelStructure = (typeof REEL_STRUCTURES)[number]

export const reelSchema = z.object({
  hook: hookSchema.describe('El gancho usado (mismo que vino como input).'),
  structure: z
    .string()
    .describe(
      'Estructura interna usada (REEL_STRUCTURES). Uso interno — la UI no la muestra al usuario.'
    ),
  topic: z.string().describe('Tema del reel en una frase corta.'),
  duration_seconds: z
    .number()
    .describe('Duración objetivo del reel en segundos (60 = 1 minuto por defecto).'),
  script: z
    .string()
    .describe(
      'GUION PARA DECIR EN CÁMARA, de 130 a 160 palabras (≈1 minuto). ESCRITO EN LÍNEAS CORTAS, una idea por línea, con una LÍNEA EN BLANCO entre cada tiempo del guion. Nunca un párrafo seguido: se descarta. Los tiempos, uno por bloque: gancho (recapitulado en una línea) · problema · giro o error · solución · frase puente. Sin el CTA, que va en su campo. Sin etiquetas de escena ni acotaciones de cámara. En "tú", sin emojis y sin clichés.'
    ),
  cta: z
    .string()
    .describe(
      'CTA final ≤ 18 palabras. Prefiere comment-to-DM con UNA keyword clara ("Comenta METODO y te mando el enlace").'
    ),
  caption: z
    .string()
    .describe(
      'Pie para Instagram, ≤ 600 caracteres. La PRIMERA LÍNEA va sola y engancha en menos de 125 caracteres: es lo único que se ve antes del "ver más". Después una línea en blanco. El cuerpo, en bloques de una o dos líneas separados por líneas en blanco. La última línea, la llamada a la acción, sola. Nunca un párrafo seguido.'
    ),
  hashtags: z
    .array(z.string())
    .describe(
      'EXACTAMENTE 6 hashtags: 2 grandes (>500K posts), 2 medianos (50K-500K), 2 nicho (<50K). Sin "#". No menos, no más de 6.'
    ),
  filming_notes: z
    .string()
    .describe(
      'Notas globales de grabación (luz, plano principal, vestuario, voz, cortes sugeridos). 2-3 frases. Aquí SÍ puede ir "abre con plano medio mirando cámara, corta a manos escribiendo en libreta hacia el segundo 30…".'
    ),
})
export type Reel = z.infer<typeof reelSchema>

/**
 * DE QUÉ VA CADA REEL.
 *
 * Antes todos terminaban puenteando al evento, y quince reels seguidos
 * vendiendo lo mismo queman a una audiencia en una semana. Se reparten:
 * de cada cuatro, uno vende. Los otros tres nombran el problema,
 * enseñan algo que se usa hoy, o cuentan una escena del día a día.
 *
 * Se rota por posición y no se deja a criterio del modelo, porque un
 * modelo al que le dejas elegir el tono elige siempre el mismo.
 */
export const INTENCIONES = [
  {
    id: 'problema',
    instruccion: `INTENCIÓN: EL PROBLEMA. No vendes nada. Nombras lo que le está
pasando a tu gente con tanta precisión que sienta que le has leído la
cabeza, y dices lo que le cuesta seguir así. NO menciones el evento ni
tu formación. Cierra con una frase que se quede dando vueltas, no con
una oferta. El CTA es blando: guardar, comentar una palabra, o nada
más que una pregunta.`,
  },
  {
    id: 'valor',
    instruccion: `INTENCIÓN: VALOR PURO. Enseñas UNA cosa concreta que se puede
aplicar hoy mismo, sin comprarte nada. Que se pueda hacer esta tarde.
NO menciones el evento ni tu formación. Cierra diciendo qué pasa cuando
lo aplique. El CTA es blando: guardar o probarlo y contarlo.`,
  },
  {
    id: 'anecdota',
    instruccion: `INTENCIÓN: UNA ESCENA. Cuentas algo que te pasó, en un sitio
concreto y a una hora concreta, con detalle sensorial. Empieza en mitad
de la escena, no por el contexto. De ahí sale el aprendizaje, y sale
solo, sin subrayarlo. NO menciones el evento. El CTA es blando.`,
  },
  {
    id: 'evento',
    instruccion: `INTENCIÓN: LLEVAR AL EVENTO. Este SÍ vende. Del problema al
giro, y del giro al evento como el sitio donde se resuelve entero.
Termina con la frase puente. Es uno de cada cuatro: no lo repitas en
los demás.`,
  },
] as const

export type IntencionReel = (typeof INTENCIONES)[number]['id']

export interface BuildReelInput {
  ctx: LaunchContext
  hook: Hook
  /** Tema del reel. Si se omite, se infiere del hook. */
  topic?: string
  /** Duración objetivo. Por defecto 60s (1 minuto). */
  duration?: 15 | 30 | 60
  /** De qué va este reel. Si se omite, vende. */
  intencion?: IntencionReel
}

export async function buildReel(input: BuildReelInput): Promise<Reel> {
  const { ctx, hook, topic, duration = 60, intencion = 'evento' } = input
  const papel =
    INTENCIONES.find((x) => x.id === intencion)?.instruccion ?? INTENCIONES[3].instruccion
  const metodologia = await loadCaptacionMethodology()

  const targetWords =
    duration === 60 ? '130-160' : duration === 30 ? '70-90' : '35-50'

  const systemRole = `Eres "reel-architect", un agente especializado en construir el guion
COMPLETO de un reel a partir de un GANCHO ya elegido. Tu trabajo NO
es escribir el gancho — eso ya está hecho — sino producir un guion
narrativo continuo + CTA + caption + hashtags que funcionen
END-TO-END.

REGLAS INVIOLABLES:
1. El campo \`script\` dura ${duration} segundos (${targetWords}
   palabras) y va ESCRITO EN LÍNEAS CORTAS con líneas en blanco entre
   los tiempos, como manda el estilo de abajo. NO uses etiquetas
   "Beat 1/Beat 2", NO numeres escenas, NO metas indicaciones de
   cámara dentro del guion. Eso va en \`filming_notes\`, aparte.
2. La estructura interna (\`structure\`) que elijas debe encajar con
   el TIPO de hook (lista_numerada → tres_puntos; storytime_in_medias_res
   → storytime; etc.). Es USO INTERNO — no se muestra al usuario.
3. Voz directa al avatar — "tú", "lo que llevas intentando", "el
   problema que ya conoces". Nunca "muchas personas" o "hay gente
   que…". Sin clichés ("te voy a contar un secreto", "atención, lo
   que viene es importante").
4. El gancho YA está. Puedes recapitularlo al inicio del script en
   las mismas palabras o casi, pero no lo repitas literal varias
   veces dentro del cuerpo.
5. Final del script: cierra el desarrollo con una frase puente que
   prepare el CTA — pero NO incluyas el CTA en el script. El CTA va
   en \`cta\`.
6. PROHIBIDO inventar testimonios, citas, casos reales, cifras de
   resultados específicas, nombres de personas o frases atribuidas
   a alumnos/clientes. El creador puede no tener casos reales aún.
   Si necesitas reforzar credibilidad usa: tu propia experiencia como
   creador, principios del método, datos verificables del nicho.
7. Caption respeta la regla 125: los primeros 125 caracteres son el
   gancho de la caption. Después puedes desarrollar.
8. Hashtags: 2 grandes, 2 medianos, 2 nicho — devuélvelos sin "#".
9. CTA preferido: comment-to-DM con keyword única. Si no encaja por
   plataforma, "link en bio" con razón clara para clicar.

${papel}

${bloqueMarcaInterna(ctx)}

${ESTILO_DE_GUION}

Y EL PIE DE PUBLICACIÓN:
${ESTILO_DE_PIE}

${buildPromiseFormulaConstraint('evento')}

CONTEXTO METODOLÓGICO (referencia canónica):
${metodologia}`

  const userPrompt = `Construye el reel completo a partir de este GANCHO ya elegido.

GANCHO ELEGIDO:
- Texto: "${hook.text}"
- Tipo (kind): ${hook.kind}
- Gatillo neuro: ${hook.neuro}
- Por qué funciona para el avatar: ${hook.reason}

CONTEXTO DEL LANZAMIENTO:
- Avatar: ${ctx.avatar_breve ?? ctx.nicho ?? '—'}
- Resultado prometido: ${ctx.resultado_prometido ?? '—'}
- Tono de marca: ${ctx.tono ?? 'cercano_divertido'}
- Nombre del evento: ${ctx.event_name ?? '—'}
- Promesa del evento: ${ctx.event_promise ?? '—'}

TEMA DEL REEL: ${topic ?? '(infierelo del hook y el contexto)'}
DURACIÓN OBJETIVO: ${duration} segundos → guion de ${targetWords} palabras.

Devuelve el JSON conforme al schema. El gancho del output debe ser
EXACTAMENTE el que recibiste (no lo reescribas). El campo \`script\`
es UN PÁRRAFO NARRATIVO, no una lista de beats.`

  return generateObjectWithMetodologia({
    schema: reelSchema,
    systemRole,
    userPrompt,
    pdfs: [],
  })
}
