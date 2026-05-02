import { redirect } from 'next/navigation'
import { PropuestasClient } from '@/features/onboarding/components/PropuestasClient'
import { loadPropuestasForLaunch } from '@/features/onboarding/services/propuestasService'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ launchId: string }>
}

export default async function PropuestasPage({ params }: PageProps) {
  const { launchId } = await params

  let state
  try {
    state = await loadPropuestasForLaunch(launchId)
  } catch (e) {
    console.error('[propuestas page]', e)
    redirect('/dashboard')
  }

  return (
    <main
      data-ob-canvas
      className="min-h-screen"
      style={{ backgroundColor: '#F0EBE1' }}
    >
      <PropuestasClient
        launchId={launchId}
        launchName={state.launchName}
        currentInicial={state.current}
        previousInicial={state.previous}
        intentoInicial={state.intento}
      />
    </main>
  )
}
