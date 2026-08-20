import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { ClienteIdealCard, TuAutoridadCard } from '@/features/avatar/components'
import type { ClienteIdeal, TuAutoridad } from '@/features/avatar/prompts'
import type { Avatar } from '@/types/database'

export default async function AvatarPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const { data: avatar } = await supabase
    .from('avatars')
    .select('*')
    .eq('launch_id', launch.id)
    .maybeSingle()

  const a = (avatar ?? {}) as Partial<Avatar>
  const clienteIdeal = (a.cliente_ideal ?? null) as ClienteIdeal | null
  const tuAutoridad = (a.tu_autoridad ?? null) as TuAutoridad | null

  const hasCI = clienteIdeal && Object.keys(clienteIdeal).length > 0
  const hasTA = tuAutoridad && Object.keys(tuAutoridad).length > 0

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <h1 className="text-[22px] font-bold text-salvaje-deep">Avatar</h1>
        <p className="mt-1.5 max-w-xl text-[13px] leading-[1.6] text-neutral-500">
          A quién le hablas y por qué te tienen que escuchar. Dos bloques
          generados con la metodología M3 Avatar + &ldquo;Cómo Profesionalizar
          Tu Perfil&rdquo; del curso 11.10K.
        </p>
      </header>

      <div className="space-y-4">
        <ClienteIdealCard launchId={launch.id} data={hasCI ? clienteIdeal : null} />
        <TuAutoridadCard launchId={launch.id} data={hasTA ? tuAutoridad : null} />
      </div>
    </div>
  )
}
