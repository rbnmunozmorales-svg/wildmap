import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getLaunchCapacity } from '@/features/launch/services/launchService'
import { LanzadorForm, OnboardingShell } from '@/features/onboarding/components'

/**
 * UN MINUTO, QUE ES EL TECHO.
 *
 * En esta pantalla las respuestas se mejoran con IA, y una llamada así tarda
 * más que el corte por defecto del servidor. Sin esta línea, el botón
 * devuelve un error de servidor sin explicación a los pocos segundos.
 */
export const maxDuration = 60

export default async function NuevoLanzadorPage() {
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
    <OnboardingShell
      kicker="Experto · Ya vendes, ahora escalas"
      titlePre="Tu negocio merece"
      titleScript="brillar"
      titlePost="en su mejor versión."
      subtitle="Cuéntanos lo esencial — el resto lo construimos juntos para que tu próximo lanzamiento llegue más lejos."
      topRight={
        <span
          className="rounded-full"
          style={{
            backgroundColor: 'rgba(36, 75, 75,0.08)',
            color: '#244B4B',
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
      }
    >
      <LanzadorForm />
    </OnboardingShell>
  )
}
