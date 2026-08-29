import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { LanzadorForm, OnboardingShell } from '@/features/onboarding/components'
import { TRAS_ENTRAR } from '@/lib/rutas'

export default async function OnboardingLanzadorPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('profile_type, onboarded_at')
    .eq('id', user.id)
    .single()

  if (profile?.onboarded_at) redirect(TRAS_ENTRAR)
  if (!profile?.profile_type) redirect('/onboarding')

  return (
    <OnboardingShell
      kicker="Experto · Ya vendes, ahora escalas"
      titlePre="Tu negocio merece"
      titleScript="brillar"
      titlePost="en su mejor versión."
      subtitle="Cuéntanos lo esencial — el resto lo construimos juntos para que tu próximo lanzamiento llegue más lejos."
    >
      <LanzadorForm />
    </OnboardingShell>
  )
}
