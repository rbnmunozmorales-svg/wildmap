import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import {
  getActiveLaunchServer,
  listMyLaunches,
  getLaunchCapacity,
} from '@/features/launch/services/launchService'
import { planPriceLabel } from '@/features/launch/config/planLimits'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { AIFloatingButton } from './AIFloatingButton'
import { GenerateAssetsButton } from '@/features/launch/components/GenerateAssetsButton'
import { signout } from '@/actions/auth'

interface AppShellProps {
  title: string
  children: ReactNode
  showGenerateButton?: boolean
}

export async function AppShell({
  title,
  children,
  showGenerateButton = true,
}: AppShellProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, email, active_launch_id')
    .eq('id', user.id)
    .single()

  const [launches, launch, capacity] = await Promise.all([
    listMyLaunches(),
    getActiveLaunchServer(),
    getLaunchCapacity(),
  ])

  const fullName = profile?.full_name ?? profile?.email ?? 'Usuario'
  const initial = (profile?.full_name ?? profile?.email ?? 'U').charAt(0).toUpperCase()
  const userPlanLabel = `Plan ${capacity.plan.label} · ${planPriceLabel(capacity.plan)}`

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        launches={launches}
        activeLaunchId={profile?.active_launch_id ?? launch?.id ?? null}
        canCreate={capacity.canCreate}
        planLabel={capacity.plan.label}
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
            <>
              {launch && showGenerateButton && (
                <GenerateAssetsButton launchId={launch.id} size="sm" />
              )}
              <form action={signout}>
                <button type="submit" className="btn-ghost btn-sm">
                  Salir
                </button>
              </form>
            </>
          }
        />
        <div className="flex-1 overflow-y-auto bg-off-white p-6">{children}</div>
      </main>
      <AIFloatingButton />
    </div>
  )
}
