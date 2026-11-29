'use server'

import { revalidatePath } from 'next/cache'
import { generateObject } from 'ai'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { pickModel } from '@/features/ai/services/aiClient'
import { EJEMPLO, ESTRUCTURA, MINIMO, PREGUNTAS, contestadas, type Respuestas } from './preguntas'

/**
 * LO QUE SE GUARDA Y LO QUE SE ESCRIBE.
 *
 * Las respuestas y la misión viven en su ficha, que es de la PERSONA.
 * Un lanzamiento se cierra y se abre otro; esto no.
 */

export interface Mision {
  respuestas: Respuestas
  mision: string
}

export async function miMision(): Promise<Mision> {
  const vacia = { respuestas: {}, mision: '' }
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return vacia

  const { data } = await supabase
    .from('fichas_salvajes')
    .select('mision, mision_respuestas')
    .eq('id', user.id)
    .maybeSingle()

  return {
    respuestas: (data?.mision_respuestas as Respuestas | null) ?? {},
    mision: (data?.mision as string | null) ?? '',
  }
}

/** Se guarda sola al dejar de escribir, como todo lo demás. */
export async function guardarRespuestas(respuestas: Respuestas) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const limpias: Respuestas = {}
  for (const p of PREGUNTAS) {
    const v = (respuestas[p.id] ?? '').trim().slice(0, 1500)
    if (v) limpias[p.id] = v
  }

  const { error } = await supabase
    .from('fichas_salvajes')
    .upsert(
      { id: user.id, mision_respuestas: limpias, updated_at: new Date().toISOString() },
      { onConflict: 'id' },
    )
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function guardarMision(texto: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const { error } = await supabase
    .from('fichas_salvajes')
    .upsert(
      { id: user.id, mision: texto.trim().slice(0, 900) || null, updated_at: new Date().toISOString() },
      { onConflict: 'id' },
    )
  if (error) return { ok: false, error: error.message }

  revalidatePath('/mision')
  revalidatePath('/familia')
  revalidatePath('/familia/mi-ficha')
  return { ok: true }
}

const propuestas = z.object({
  versiones: z
    .array(z.string())
    .describe('Dos misiones completas y distintas entre sí, de dos o tres frases cada una.'),
})

/**
 * DOS VERSIONES, NO UNA.
 *
 * Con una sola, la persona la acepta porque está escrita y se queda con
 * algo que no es suyo. Con dos distintas se ve obligada a elegir, y al
 * elegir descubre cuál de las dos se parece a ella.
 */
export async function proponerMisiones(): Promise<{
  ok: boolean
  versiones?: string[]
  error?: string
}> {
  const { respuestas } = await miMision()
  if (contestadas(respuestas) < MINIMO) {
    return { ok: false, error: `Contesta al menos ${MINIMO} preguntas y vuelve a darle.` }
  }

  const dichas = PREGUNTAS.filter((p) => respuestas[p.id])
    .map((p) => `${p.texto}\n${respuestas[p.id]}`)
    .join('\n\n')

  try {
    const { object } = await generateObject({
      model: pickModel('sonnet'),
      schema: propuestas,
      temperature: 0.7,
      abortSignal: AbortSignal.timeout(40_000),
      system: `Escribes la misión de vida de una persona, en español de España y en PRIMERA persona.

QUÉ ES UNA MISIÓN AQUÍ
Es la consecuencia de que a esta persona le salga bien: qué cambia AHÍ FUERA, en la vida de otros, cuando su trabajo funciona. No es su servicio, no es su oferta y no es su cliente ideal.

CÓMO EMPIEZA, SIEMPRE
"Mi misión es ayudar a…". Esa forma no se toca.

LA ESTRUCTURA, COMO GUÍA
${ESTRUCTURA}
Es una guía y no un molde: manda lo que la persona ha contestado. Si su respuesta pide otra forma, se usa otra forma, pero el arranque se respeta.

CÓMO SE ESCRIBE
· Dos o tres frases. Ni una más.
· El dinero, si aparece, es el camino y nunca el destino. Lo que va al final es lo que se vive, no lo que se tiene.
· Con SUS palabras. Si ha escrito "gente que se levanta con nudo en el estómago", eso vale más que cualquier cosa que puedas escribir tú.
· Prohibido el relleno: "transformar vidas", "llevar al siguiente nivel", "desbloquear el potencial", "impactar positivamente".
· Sin nombres de método, sin marca y sin cifras que ella no haya dicho.

PROHIBIDO INVENTAR
Ni un dato, ni una cifra, ni una experiencia que no esté en lo que ha contestado.

ASÍ SUENA UNA BUENA, la de quien ha montado esto:
${EJEMPLO}

LAS DOS VERSIONES han de ser DISTINTAS de verdad: una más concreta y de andar por casa, otra más alta y de legado. No dos maneras de decir lo mismo.`,
      prompt: `ESTO ES LO QUE HA CONTESTADO:

${dichas}

Escribe sus dos versiones.`,
    })

    const versiones = object.versiones.map((v) => v.trim()).filter(Boolean).slice(0, 2)
    if (!versiones.length) return { ok: false, error: 'No salió nada. Vuelve a darle.' }
    return { ok: true, versiones }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'No se pudo escribir' }
  }
}
