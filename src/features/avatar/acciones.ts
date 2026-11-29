'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { generateObject } from 'ai'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { pickModel } from '@/features/ai/services/aiClient'
import { PASOS, TODAS, faltan, type Respuestas } from './claridad'

async function mio() {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  return { supabase, user, launch }
}

/** Guarda una respuesta suya. Se guarda sola al salir del campo. */
export async function guardarRespuesta(id: string, valor: string) {
  if (!TODAS.some((p) => p.id === id)) return { ok: false, error: 'Esa pregunta no existe' }
  const ctx = await mio()
  if (!ctx) return { ok: false, error: 'Tu sesión ha caducado' }

  const { data } = await ctx.supabase
    .from('avatars')
    .select('respuestas')
    .eq('launch_id', ctx.launch.id)
    .maybeSingle()

  const respuestas = { ...((data?.respuestas ?? {}) as Respuestas), [id]: valor }

  const { error } = await ctx.supabase
    .from('avatars')
    .upsert(
      { launch_id: ctx.launch.id, respuestas, updated_at: new Date().toISOString() },
      { onConflict: 'launch_id' },
    )
  if (error) return { ok: false, error: error.message }
  revalidatePath('/mi-lanzamiento/avatar')
  return { ok: true }
}

// OJO CON EL NÚMERO FIJO DE ELEMENTOS.
//
// La API rechaza un array que exija un mínimo distinto de 0 o 1, así
// que aquí NO se usa `.length(4)`: se pide la cantidad en el texto y
// se recorta después, igual que ya se hacía en los prompts de correo.
const ESQUEMA = z.object({
  retrato: z.string().describe('DOS frases, no más, que la retraten como si la conocieras. En tercera persona, con su nombre.'),
  mundo_interno: z.string().describe('DOS frases. Lo que se dice a sí misma a las tres de la madrugada, crudo y en su propio lenguaje.'),
  creencia_clave: z.string().describe('La creencia que la mantiene atascada. Una sola frase, la que hay que romper para que se mueva.'),
  objeciones: z.array(z.object({
    objecion: z.string().describe('Lo que dice, con sus palabras.'),
    detras: z.string().describe('Lo que en realidad significa.'),
    respuesta: z.string().describe('UNA frase. Cómo se desmonta, sin discutir con ella.'),
  })).describe('Exactamente cuatro objeciones.'),
  voz_textual: z.array(z.string()).describe('Exactamente seis frases textuales que esta persona diría. Su vocabulario exacto, no el del mentor.'),
  ganchos: z.array(z.string()).describe('Exactamente cinco ganchos de contenido listos para grabar esta semana. Provocan la pregunta, no dan la respuesta.'),
})

/**
 * SU FICHA, A PARTIR DE SUS RESPUESTAS.
 *
 * La IA no inventa el avatar: lo ORDENA. Todo lo que sale de aquí
 * tiene que poder rastrearse hasta algo que él ha escrito arriba. Un
 * avatar inventado es una ficha bonita que no describe a nadie.
 */
export async function generarFicha() {
  const ctx = await mio()
  if (!ctx) return { ok: false, error: 'Tu sesión ha caducado' }

  const { data } = await ctx.supabase
    .from('avatars')
    .select('respuestas')
    .eq('launch_id', ctx.launch.id)
    .maybeSingle()

  const respuestas = (data?.respuestas ?? {}) as Respuestas
  const pendientes = faltan(respuestas)
  if (pendientes.length) {
    return { ok: false, error: `Te faltan ${pendientes.length} respuestas de las importantes` }
  }

  const hoja = PASOS.map((p) => {
    const cuerpo = p.preguntas
      .map((q) => `  ${q.texto}: ${respuestas[q.id] || '(sin responder)'}`)
      .join('\n')
    return `PASO ${p.numero} · ${p.nombre}\n${cuerpo}`
  }).join('\n\n')

  try {
    const { object } = await generateObject({
      model: pickModel('sonnet'),
      schema: ESQUEMA,
      prompt: `Eres el estratega de marca de un mentor. Te paso la hoja de trabajo "Claridad de Avatar" que ha rellenado él sobre su cliente ideal.

Tu trabajo NO es inventar. Es ordenar y afilar lo que él ya sabe, y devolvérselo en una ficha que pueda usar mañana para escribir contenido.

REGLAS QUE NO SE CRUZAN:
· Todo lo que escribas tiene que poder rastrearse hasta algo que él ha puesto abajo. Si algo no está, no te lo inventes: trabaja con lo que hay.
· Nada de datos, cifras, porcentajes ni estudios. Ni uno.
· Habla como habla su cliente, no como habla un manual de marketing. Sin palabras como "empoderar", "abundancia", "mindset" o "transformacional" salvo que él las haya usado.
· Los ganchos provocan la pregunta, nunca dan la respuesta ni revelan el mecanismo.
· Escribe en español de España, directo, sin guiones largos, usando comas.

LA HOJA QUE HA RELLENADO:

${hoja}`,
    })

    // Se recorta a mano lo que el esquema ya no puede exigir.
    const ficha = {
      ...object,
      objeciones: object.objeciones.slice(0, 4),
      voz_textual: object.voz_textual.slice(0, 6),
      ganchos: object.ganchos.slice(0, 5),
    }

    const { error } = await ctx.supabase
      .from('avatars')
      .upsert(
        { launch_id: ctx.launch.id, ficha, updated_at: new Date().toISOString() },
        { onConflict: 'launch_id' },
      )
    if (error) return { ok: false, error: error.message }

    revalidatePath('/mi-lanzamiento/avatar')
    return { ok: true }
  } catch (e) {
    // El motivo, no un "inténtalo otra vez" que no dice nada. Un error
    // mudo nos costó media hora de búsqueda a ciegas.
    const motivo = e instanceof Error ? e.message : String(e)
    console.error(`[avatar] no se pudo generar: ${motivo}`)
    return { ok: false, error: `No se pudo crear la ficha. ${motivo.slice(0, 160)}` }
  }
}
