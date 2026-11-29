import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { IkigaiForm, OnboardingShell } from '@/features/onboarding/components'
import { TRAS_ENTRAR } from '@/lib/rutas'

/**
 * UN MINUTO, QUE ES EL TECHO.
 *
 * En esta pantalla las respuestas se mejoran con IA, y una llamada así tarda
 * más que el corte por defecto del servidor. Sin esta línea, el botón
 * devuelve un error de servidor sin explicación a los pocos segundos.
 */
export const maxDuration = 60

export default async function OnboardingSonadorPage() {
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
      kicker="Soñador · Tu punto de partida"
      titlePre="Todo gran negocio"
      titleScript="nació"
      titlePost="de una respuesta honesta."
      subtitle="Responde desde el corazón. Lo que escribas aquí es la semilla de todo lo que viene."
    >
      <IkigaiForm />
    </OnboardingShell>
  )
}
