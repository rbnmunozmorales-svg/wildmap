import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { Tabs } from '@/shared/components/layout/Tabs'

/**
 * Dos páginas y ninguna más: la de captación y la de gracias.
 *
 * La de venta se retiró el 7 sep 2026. En el lanzamiento mínimo viable
 * no se vende en una página, se vende en el evento y en la llamada.
 *
 * La de gracias todavía no existe, y por eso no está aquí: una pestaña
 * que lleva a una página que no existe es peor que una pestaña menos.
 */
const TABS = [{ href: '/landing/captacion', label: 'Captación' }]

export default async function LandingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  return (
    <>
      <Tabs tabs={TABS} />
      {children}
    </>
  )
}
