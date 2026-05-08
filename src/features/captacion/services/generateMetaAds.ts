'use server'

import { z } from 'zod'
import { generateObject, type LanguageModel } from 'ai'
import { pickModel } from '@/features/ai/services/aiClient'

/**
 * Genera 3 copies de anuncio para Meta Ads (Facebook / Instagram)
 * adaptados al avatar del cliente, con segmentación sugerida.
 */

const adSchema = z.object({
  titular: z.string().describe('Máximo 6 palabras, detiene el scroll'),
  texto: z.string().describe('3-5 líneas, dolor del avatar + evento como solución'),
  cta: z.string().describe('Frase directa que invita al evento gratuito'),
  segmentacion: z
    .object({
      edad: z.string().describe('Rango de edad sugerido'),
      intereses: z
        .array(z.string())
        .describe('Lista de intereses Meta Ads relevantes'),
      comportamientos: z
        .array(z.string())
        .describe('Comportamientos / lookalikes sugeridos'),
    })
    .describe('Segmentación sugerida para Meta Ads'),
})

const adsSchema = z.object({
  ads: z.array(adSchema).describe('Exactamente 3 anuncios distintos'),
})

export type MetaAd = z.infer<typeof adSchema>

const SYSTEM_PROMPT = `Eres un experto en publicidad de pago en Meta Ads
para lanzamientos digitales de conocimiento.

Genera 3 copies de anuncio adaptados a un avatar específico para invitarlo
a un evento gratuito de lanzamiento.

Cada anuncio debe tener:
- Titular — MÁXIMO 6 palabras. Detiene el scroll. NO usar clichés
  ("descubre", "aprende", "transforma tu vida")
- Texto principal — 3-5 líneas. Habla del DOLOR ESPECÍFICO del avatar
  con su propio lenguaje. Ofrece el evento como solución concreta.
- CTA — una frase directa que invita a apuntarse al evento gratuito
- Segmentación sugerida — edad + intereses Meta + comportamientos

REGLAS:
- Los copies deben sentirse escritos por un humano, no por una IA
- Evitar clichés vacíos. Lenguaje específico del avatar.
- Los 3 anuncios deben tener ÁNGULOS distintos (uno emocional, uno
  racional/datos, uno social/identidad)
- La segmentación debe ser realista — usar nombres de intereses que
  existen en Meta Ads (no inventar etiquetas)`

interface MetaAdsInput {
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
}

export async function generateMetaAds(
  input: MetaAdsInput
): Promise<{ ads: MetaAd[]; error?: string }> {
  try {
    const userPrompt = [
      `Avatar: ${input.avatar}`,
      `Resultado prometido: ${input.resultadoPrometido}`,
      `Nombre del evento gratuito: ${input.nombreEvento}`,
      '',
      'Genera 3 anuncios distintos. Devuelve SOLO el JSON con la clave "ads".',
    ].join('\n')

    const model = pickModel('sonnet') as LanguageModel
    const { object } = await generateObject({
      model,
      schema: adsSchema,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    })

    const ads = (object.ads ?? []).slice(0, 3)
    return { ads }
  } catch (e) {
    console.error('[generateMetaAds]', e instanceof Error ? e.message : e)
    return {
      ads: [],
      error: e instanceof Error ? e.message : 'Error generando anuncios',
    }
  }
}
