'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  ikigaiSchema,
  lanzadorSchema,
  type IkigaiAnswers,
  type LanzadorAnswers,
} from '../types'

export async function setProfileType(
  profileType: 'sonador' | 'lanzador'
): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { error } = await supabase
    .from('profiles')
    .update({
      profile_type: profileType,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)

  if (error) throw error

  revalidatePath('/', 'layout')
  redirect(`/onboarding/${profileType}`)
}

export async function submitIkigai(answers: IkigaiAnswers): Promise<void> {
  const parsed = ikigaiSchema.parse(answers)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  // Crear launch DRAFT con nombre provisional basado en el tema del usuario
  const provisionalName = buildProvisionalName(parsed.pasion_tema)

  const { data: launch, error: launchError } = await supabase
    .from('launches')
    .insert({
      owner_id: user.id,
      name: provisionalName,
      profile_type: 'sonador',
      status: 'DRAFT',
    })
    .select('id')
    .single()

  if (launchError || !launch) throw launchError ?? new Error('No se pudo crear el lanzamiento')

  const { error: answersError } = await supabase
    .from('onboarding_answers')
    .insert({
      launch_id: launch.id,
      profile_type: 'sonador',
      answers: parsed,
    })
  if (answersError) throw answersError

  await supabase
    .from('profiles')
    .update({
      profile_type: 'sonador',
      onboarded_at: new Date().toISOString(),
      active_launch_id: launch.id, // El nuevo lanzamiento pasa a ser el activo
    })
    .eq('id', user.id)

  revalidatePath('/', 'layout')
  // V2: tras Ikigai, NO vamos a generando — vamos a la pantalla de 3
  // propuestas de nicho/avatar/destino. El usuario elige una y luego entra
  // al onboarding compartido.
  redirect(`/onboarding/sonador/propuestas/${launch.id}`)
}

export async function submitLanzador(answers: LanzadorAnswers): Promise<void> {
  const parsed = lanzadorSchema.parse(answers)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const eventDate = parsed.event_date
    ? new Date(parsed.event_date).toISOString()
    : null

  // Precio representativo para el launch (el detalle está en products)
  const priceForLaunch =
    parsed.precio_mensual && parsed.precio_mensual > 0
      ? parsed.precio_mensual
      : parsed.precio_final || null

  // 1. Crear el LAUNCH (el evento de captación)
  const { data: launch, error: launchError } = await supabase
    .from('launches')
    .insert({
      owner_id: user.id,
      name: parsed.nombre_proyecto, // marca principal
      profile_type: 'lanzador',
      status: 'DRAFT',
      event_name: parsed.event_name,
      event_promise: parsed.event_promise,
      event_duration_days: parsed.event_duration_days,
      event_date: eventDate,
      cart_open_days: parsed.cart_open_days,
      price_final: priceForLaunch,
      price_early_bird: parsed.precio_early_bird ?? null,
    })
    .select('id')
    .single()

  if (launchError || !launch) {
    throw launchError ?? new Error('No se pudo crear el lanzamiento')
  }

  // 2. Crear el PRODUCT (lo que se vende en el evento)
  const { error: productError } = await supabase.from('products').insert({
    launch_id: launch.id,
    tipo: parsed.tipo_producto,
    nombre: parsed.product_name,
    resultado_prometido: parsed.resultado_prometido,
    para_quien: parsed.para_quien,
    que_incluye: parsed.que_incluye,
    precio_final: parsed.precio_final || null,
    precio_mensual: parsed.precio_mensual ?? null,
    precio_anual: parsed.precio_anual ?? null,
    precio_early_bird: parsed.precio_early_bird ?? null,
    duracion_programa: parsed.duracion_programa || null,
    duracion_horas: parsed.duracion_horas ?? null,
    periodicidad: parsed.periodicidad ?? null,
    num_sesiones: parsed.num_sesiones ?? null,
    modalidad: parsed.modalidad ?? null,
    num_plazas: parsed.num_plazas ?? null,
  })
  if (productError) throw productError

  // 3. Brand identity con colores + tipografía + tono
  await supabase.from('brand_identity').insert({
    launch_id: launch.id,
    tone: parsed.tono,
    colors: {
      primary: parsed.color_primario,
      secondary: parsed.color_secundario,
    },
    fonts: {
      primary: parsed.tipografia,
    },
  })

  // 4. Guardar respuestas
  await supabase.from('onboarding_answers').insert({
    launch_id: launch.id,
    profile_type: 'lanzador',
    answers: parsed,
  })

  // 5. Actualizar profile (solo profile_type si es el primero)
  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', user.id)
    .single()

  await supabase
    .from('profiles')
    .update({
      ...(!currentProfile?.onboarded_at
        ? { profile_type: 'lanzador', onboarded_at: new Date().toISOString() }
        : {}),
      active_launch_id: launch.id,
    })
    .eq('id', user.id)

  revalidatePath('/', 'layout')
  // V2: el Lanzador también pasa por el onboarding compartido para añadir
  // logo, fotos del creador y plantilla de slides antes de la generación.
  redirect(`/onboarding/finalizar/${launch.id}`)
}

function buildProvisionalName(tema: string): string {
  const trimmed = tema.trim().split(/\s+/).slice(0, 5).join(' ')
  if (!trimmed) return 'Mi primer lanzamiento'
  return `Lanzamiento: ${trimmed}`
}
