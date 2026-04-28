import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getLaunchCapacity } from '@/features/launch/services/launchService'
import { ProfileSelector } from '@/features/onboarding/components'

export default async function NuevoLanzamientoPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', user.id)
    .single()

  if (!profile?.onboarded_at) redirect('/onboarding')

  const capacity = await getLaunchCapacity()
  if (!capacity.canCreate) redirect('/cuenta?upgrade=1')

  return (
    <div className="min-h-screen bg-off-white">
      <header className="border-b border-neutral-100 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-upper text-neutral-400">
              Nuevo lanzamiento
            </div>
            <h1 className="text-xl font-bold text-garnet-deep">
              Crea otro lanzamiento para tu cuenta
            </h1>
          </div>
          <div className="rounded-full bg-garnet-faint px-3 py-1.5 text-[11px] font-bold text-garnet">
            Plan {capacity.plan.label} · {capacity.used + 1}/
            {capacity.max === 999 ? '∞' : capacity.max}
          </div>
        </div>
      </header>
      <main className="mx-auto flex min-h-[calc(100vh-73px)] max-w-5xl items-start justify-center px-6 py-12">
        <ProfileSelector mode="new-launch" />
      </main>
    </div>
  )
}
