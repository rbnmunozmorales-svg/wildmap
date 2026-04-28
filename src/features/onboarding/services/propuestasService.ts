'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { generatePropuestasNegocio } from '../prompts/propuestasNegocio'
import type { IkigaiAnswers } from '../types'
import { MAX_REGEN_INTENTOS, type Propuesta } from '../types/propuestas'

interface PropuestasState {
  propuestas: Propuesta[]
  intento: number
  max: number
  launchName: string
}

/** Cargar propuestas o generar las primeras 3 (caché en `launches.selected_proposal.candidates`). */
export async function loadPropuestasForLaunch(launchId: string): Promise<PropuestasState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch, error: launchError } = await supabase
    .from('launches')
    .select('id, name, owner_id, selected_proposal')
    .eq('id', launchId)
    .single()
  if (launchError || !launch) throw new Error('Lanzamiento no encontrado')
  if (launch.owner_id !== user.id) throw new Error('No autorizado')

  const cached = launch.selected_proposal as
    | { candidates?: Propuesta[]; intento?: number }
    | null
  if (cached?.candidates && cached.candidates.length === 3) {
    return {
      propuestas: cached.candidates,
      intento: cached.intento ?? 1,
      max: MAX_REGEN_INTENTOS,
      launchName: launch.name,
    }
  }

  // Primera vez: generar y cachear
  const { data: ans } = await supabase
    .from('onboarding_answers')
    .select('answers')
    .eq('launch_id', launchId)
    .single()
  if (!ans) throw new Error('Respuestas Ikigai no encontradas')

  const propuestas = await generatePropuestasNegocio(ans.answers as IkigaiAnswers)
  await supabase
    .from('launches')
    .update({ selected_proposal: { candidates: propuestas, intento: 1 } })
    .eq('id', launchId)

  return { propuestas, intento: 1, max: MAX_REGEN_INTENTOS, launchName: launch.name }
}

/** Regenerar 3 nuevas propuestas. Aumenta el contador hasta MAX_REGEN_INTENTOS. */
export async function regeneratePropuestas(launchId: string): Promise<PropuestasState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch } = await supabase
    .from('launches')
    .select('id, name, owner_id, selected_proposal')
    .eq('id', launchId)
    .single()
  if (!launch || launch.owner_id !== user.id) throw new Error('No autorizado')

  const cached = launch.selected_proposal as
    | { intento?: number }
    | null
  const currentIntento = cached?.intento ?? 1
  if (currentIntento >= MAX_REGEN_INTENTOS) {
    throw new Error(`Máximo de ${MAX_REGEN_INTENTOS} intentos alcanzado`)
  }

  const { data: ans } = await supabase
    .from('onboarding_answers')
    .select('answers')
    .eq('launch_id', launchId)
    .single()
  if (!ans) throw new Error('Respuestas Ikigai no encontradas')

  const propuestas = await generatePropuestasNegocio(ans.answers as IkigaiAnswers)
  const nuevoIntento = currentIntento + 1
  await supabase
    .from('launches')
    .update({ selected_proposal: { candidates: propuestas, intento: nuevoIntento } })
    .eq('id', launchId)

  return {
    propuestas,
    intento: nuevoIntento,
    max: MAX_REGEN_INTENTOS,
    launchName: launch.name,
  }
}

/**
 * Guarda la propuesta elegida y la copia a campos del launch + crea producto
 * para que el OnboardingShared se rellene con datos coherentes.
 */
export async function selectPropuesta(
  launchId: string,
  propuesta: Propuesta
): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch } = await supabase
    .from('launches')
    .select('id, owner_id')
    .eq('id', launchId)
    .single()
  if (!launch || launch.owner_id !== user.id) throw new Error('No autorizado')

  // Guardar la propuesta elegida (sustituye los candidates por la final)
  await supabase
    .from('launches')
    .update({
      name: propuesta.titulo,
      selected_proposal: {
        elegida: propuesta,
        elegida_at: new Date().toISOString(),
      },
    })
    .eq('id', launchId)

  // Pre-crear product con los datos de la propuesta (el usuario podrá ajustar
  // en el onboarding compartido).
  const tipo = guessTipoProducto(propuesta.producto)
  const { data: existingProduct } = await supabase
    .from('products')
    .select('id')
    .eq('launch_id', launchId)
    .maybeSingle()

  const productPayload = {
    launch_id: launchId,
    tipo,
    nombre: propuesta.titulo,
    resultado_prometido: propuesta.transformacion,
    para_quien: propuesta.avatar,
    que_incluye: propuesta.producto,
  }
  if (existingProduct) {
    await supabase.from('products').update(productPayload).eq('id', existingProduct.id)
  } else {
    await supabase.from('products').insert(productPayload)
  }

  revalidatePath('/', 'layout')
  redirect(`/onboarding/finalizar/${launchId}`)
}

function guessTipoProducto(descripcion: string): string {
  const d = descripcion.toLowerCase()
  if (d.includes('mentor') || d.includes('consultor') || d.includes('coaching')) return 'mentoria_consultoria'
  if (d.includes('membres') || d.includes('suscrip')) return 'membresia_suscripcion'
  if (d.includes('masterclass') || d.includes('taller')) return 'masterclass_taller'
  if (d.includes('plantilla') || d.includes('ebook') || d.includes('descargable') || d.includes('pdf')) return 'descargable'
  if (d.includes('comunidad')) return 'comunidad_privada'
  if (d.includes('programa')) return 'programa_resultados'
  return 'formacion_curso'
}
