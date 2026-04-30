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
  profileType: 'sonador' | 'creador' | 'lanzador'
): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  // V6.1: 'creador' es una variante UI del flow Lanzador (psicólogo,
  // coach, terapeuta que ya hace 1:1 y quiere su primera formación
  // escalable). En BD lo guardamos como 'lanzador' para evitar que
  // los 10+ consumers que asumen 2 valores rompan. En el futuro se
  // puede ampliar a tipo propio si las preguntas divergen.
  const stored: 'sonador' | 'lanzador' =
    profileType === 'sonador' ? 'sonador' : 'lanzador'

  const { error } = await supabase
    .from('profiles')
    .update({
      profile_type: stored,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)

  if (error) throw error

  revalidatePath('/', 'layout')
  redirect(`/onboarding/${stored}`)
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

/**
 * V3 (2026-04-29): el Lanzador responde solo 5 preguntas concretas
 * sobre su negocio (sector + especialidad, cliente+dolor, transformación,
 * formatos, precio). El resto (evento, branding, slides, fotos) se hace
 * en `/onboarding/finalizar` que es idéntico al del Soñador (Fase 3).
 */
export async function submitLanzador(answers: LanzadorAnswers): Promise<void> {
  const parsed = lanzadorSchema.parse(answers)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  // Tipo de producto canónico (para `products.tipo`) a partir del primer
  // formato seleccionado — el resto los guardamos en `onboarding_answers`.
  const tipoCanonical = mapFormatoToTipoProducto(parsed.formatos[0])
  const launchName = `${parsed.sector} · ${parsed.especialidad}`.slice(0, 80)

  // 1. Crear el LAUNCH (datos mínimos — el evento se completa en /finalizar)
  const { data: launch, error: launchError } = await supabase
    .from('launches')
    .insert({
      owner_id: user.id,
      name: launchName,
      profile_type: 'lanzador',
      status: 'DRAFT',
      // Precio orientativo en EUR si la moneda elegida es EUR; si no, lo
      // dejamos null (el usuario lo confirma en /finalizar).
      price_final:
        parsed.precio_pendiente === true || parsed.precio_moneda !== 'EUR'
          ? null
          : parsed.precio_valor ?? null,
    })
    .select('id')
    .single()

  if (launchError || !launch) {
    throw launchError ?? new Error('No se pudo crear el lanzamiento')
  }

  // 2. Pre-crear el PRODUCT con los datos que tenemos (resto se completa
  //    en /finalizar — `OnboardingFinalizarForm` lee el product existente).
  const { error: productError } = await supabase.from('products').insert({
    launch_id: launch.id,
    tipo: tipoCanonical,
    nombre: parsed.especialidad.slice(0, 80),
    resultado_prometido: parsed.transformacion,
    para_quien: parsed.cliente_dolor,
    que_incluye: parsed.formatos.join(', '),
    precio_final:
      parsed.precio_pendiente === true ? null : parsed.precio_valor ?? null,
  })
  if (productError) throw productError

  // 3. Guardar las respuestas crudas — `/finalizar` puede usarlas para
  //    pre-rellenar campos.
  await supabase.from('onboarding_answers').insert({
    launch_id: launch.id,
    profile_type: 'lanzador',
    answers: parsed,
  })

  // 4. Actualizar profile (solo profile_type si es el primero)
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
  redirect(`/onboarding/finalizar/${launch.id}`)
}

function mapFormatoToTipoProducto(
  f: LanzadorAnswers['formatos'][number]
): string {
  switch (f) {
    case 'curso_online':
      return 'formacion_curso'
    case 'mentoria_grupal':
    case 'mentoria_1_1':
      return 'mentoria_consultoria'
    case 'membresia':
      return 'membresia_suscripcion'
    case 'taller_workshop':
      return 'masterclass_taller'
    case 'ebook_guia':
      return 'descargable'
    case 'otro':
    default:
      return 'formacion_curso'
  }
}

function buildProvisionalName(tema: string): string {
  const trimmed = tema.trim().split(/\s+/).slice(0, 5).join(' ')
  if (!trimmed) return 'Mi primer lanzamiento'
  return `Lanzamiento: ${trimmed}`
}
