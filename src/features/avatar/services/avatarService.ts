'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'
import { generateClienteIdeal, generateTuAutoridad } from '@/features/avatar/prompts'

export type AvatarBlock = 'cliente_ideal' | 'tu_autoridad'

async function loadContextForLaunch(launchId: string): Promise<LaunchContext> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch } = await supabase
    .from('launches')
    .select('*')
    .eq('id', launchId)
    .eq('owner_id', user.id)
    .single()
  if (!launch) throw new Error('Lanzamiento no encontrado')

  const { data: onboarding } = await supabase
    .from('onboarding_answers')
    .select('profile_type, answers')
    .eq('launch_id', launchId)
    .maybeSingle()

  const base: LaunchContext = {
    profile_type: launch.profile_type,
    nombre_proyecto: launch.name,
    nicho: '',
    avatar_breve: '',
    resultado_prometido: '',
    que_incluye: '',
    tono: 'cercano_divertido',
  }
  if (!onboarding) return base

  if (onboarding.profile_type === 'lanzador') {
    const l = onboarding.answers as Partial<LanzadorAnswers>
    return {
      ...base,
      nicho: l.para_quien ?? '',
      avatar_breve: l.para_quien ?? '',
      resultado_prometido: l.resultado_prometido ?? '',
      para_quien: l.para_quien ?? '',
      que_incluye: l.que_incluye ?? '',
      tono: l.tono ?? base.tono,
      producto_tipo: l.tipo_producto,
      producto_nombre: l.product_name,
      proposito: l.proposito,
      valores: l.valores,
      enemigo_comun: l.enemigo_comun,
      factor_x: l.factor_x,
    }
  }

  const i = onboarding.answers as Partial<IkigaiAnswers>
  return {
    ...base,
    nicho: i.habilidad_piden_ayuda ?? '',
    avatar_breve: i.mision_yo_pasado ?? '',
    resultado_prometido: i.mercado_resultado_30_90 ?? '',
    ikigai_summary: Object.values(i).filter(Boolean).join(' | '),
  }
}

export async function regenerateAvatarBlock(
  launchId: string,
  block: AvatarBlock
): Promise<{ success: boolean; error?: string }> {
  try {
    const ctx = await loadContextForLaunch(launchId)
    const supabase = await createClient()

    const update: Record<string, unknown> = {}
    if (block === 'cliente_ideal') {
      update.cliente_ideal = await generateClienteIdeal(ctx)
    } else {
      update.tu_autoridad = await generateTuAutoridad(ctx)
    }

    // Upsert y no update: sin fila, un update afecta a cero filas y
    // devuelve que todo ha ido bien. Ver ofertaService.
    const { error } = await supabase
      .from('avatars')
      .upsert({ launch_id: launchId, ...update }, { onConflict: 'launch_id' })
    if (error) throw error

    revalidatePath('/mi-lanzamiento/avatar')
    return { success: true }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error desconocido',
    }
  }
}
