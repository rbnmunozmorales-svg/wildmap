import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ProfileSelector } from '@/features/onboarding/components'
import { TRAS_ENTRAR } from '@/lib/rutas'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('profile_type, onboarded_at')
    .eq('id', user.id)
    .single()

  if (profile?.onboarded_at) {
    redirect(TRAS_ENTRAR)
  }

  return <ProfileSelector />
}
