import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { Claridad } from '@/features/avatar/components/Claridad'
import type { FichaAvatar, Respuestas } from '@/features/avatar/claridad'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export default async function AvatarPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const { data } = await supabase
    .from('avatars')
    .select('respuestas, ficha')
    .eq('launch_id', launch.id)
    .maybeSingle()

  return (
    <Claridad
      inicial={(data?.respuestas ?? {}) as Respuestas}
      ficha={(data?.ficha ?? null) as FichaAvatar | null}
    />
  )
}
