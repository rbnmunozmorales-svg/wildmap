import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { AppShell } from '@/shared/components/layout/AppShell'
import { Tabs } from '@/shared/components/layout/Tabs'

const TABS = [
  { href: '/mi-lanzamiento/evento', label: 'Evento' },
  { href: '/mi-lanzamiento/oferta', label: 'Producto · Servicio' },
  { href: '/mi-lanzamiento/avatar', label: 'Avatar' },
]

export default async function MiLanzamientoLayout({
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
    <AppShell title={`Mi Lanzamiento — ${launch.name}`}>
      <div className="accent-line mb-6" />
      <Tabs tabs={TABS} />
      {children}
    </AppShell>
  )
}
