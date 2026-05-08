import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { AppShell } from '@/shared/components/layout/AppShell'

// V2 (2026-05-03): tabs Evento · Oferta · Avatar eliminadas — la
// navegación entre secciones del lanzamiento ya vive en el sidebar
// izquierdo (grupo MI LANZAMIENTO). Tener la misma navegación
// duplicada arriba era redundante y confuso.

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
      {children}
    </AppShell>
  )
}
