import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getMyProfile } from '@/lib/supabase/profile'
import {
  getActiveLaunchServer,
  listMyLaunches,
  getLaunchCapacity,
} from '@/features/launch/services/launchService'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { signout } from '@/actions/auth'

interface AppShellProps {
  /** Opcional. Si no viene, la barra superior lo deduce de la ruta. */
  title?: string
  children: ReactNode
  /**
   * @deprecated MVP: el botón "Generar con IA" se quita siempre — la
   * generación masiva ocurre durante el onboarding, no se vuelve a
   * invocar manualmente. Mantenemos el prop para compatibilidad de la
   * API pero se ignora.
   */
  showGenerateButton?: boolean
}

export async function AppShell({ title, children }: AppShellProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getMyProfile()

  const [launches, launch, capacity] = await Promise.all([
    listMyLaunches(),
    getActiveLaunchServer(),
    getLaunchCapacity(),
  ])

  const fullName = profile?.full_name ?? profile?.email ?? 'Usuario'
  const initial = (profile?.full_name ?? profile?.email ?? 'U').charAt(0).toUpperCase()
  // El SaaS NO se vende por suscripcion: es la entrega de 11.10K. Por
  // eso aqui no se habla de precios ni de tiers, solo de lo que puede
  // hacer la cuenta. El limite real vive en planLimits.ts:
  //   starter (por defecto) → 1 lanzamiento
  //   professional / pro    → 3 lanzamientos
  const userPlanLabel =
    capacity.max > 1 ? 'Acceso completo' : 'Tu lanzamiento'

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        launches={launches}
        activeLaunchId={profile?.active_launch_id ?? launch?.id ?? null}
        canCreate={capacity.canCreate}
        planLabel={userPlanLabel}
        used={capacity.used}
        max={capacity.max}
        userName={fullName}
        userInitial={initial}
        userPlanLabel={userPlanLabel}
      />
      <main className="flex flex-1 flex-col overflow-hidden">
        <Topbar
          title={title}
          actions={
            <form action={signout}>
              <button type="submit" className="btn-ghost btn-sm">
                Salir
              </button>
            </form>
          }
        />
        <div className="flex-1 overflow-y-auto bg-off-white p-6">{children}</div>
      </main>
    </div>
  )
}
