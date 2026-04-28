import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { AppShell } from '@/shared/components/layout/AppShell'
import { Tabs } from '@/shared/components/layout/Tabs'

const TABS = [
  { href: '/landing/captacion', label: 'Captación · Evento' },
  { href: '/landing/venta', label: 'Venta · Oferta' },
]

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
    <AppShell title={`Landing — ${launch.name}`}>
      <Tabs tabs={TABS} />
      {children}
    </AppShell>
  )
}
