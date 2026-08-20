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

  const planPill = `Plan ${capacity.plan.label} · ${capacity.used + 1}/${
    capacity.max === 999 ? '∞' : capacity.max
  }`

  return (
    <div className="relative">
      {/* Plan pill — fijado top-right, fuera del flujo del banner */}
      <span
        className="absolute right-6 top-6 z-10 rounded-full sm:right-10 sm:top-8"
        style={{
          backgroundColor: 'rgba(36, 75, 75,0.08)',
          color: '#6B1A1A',
          fontFamily: "'Inter', system-ui, sans-serif",
          fontSize: '11px',
          fontWeight: 700,
          letterSpacing: '0.02em',
          padding: '6px 12px',
          display: 'inline-block',
        }}
      >
        {planPill}
      </span>
      <ProfileSelector mode="new-launch" />
    </div>
  )
}
