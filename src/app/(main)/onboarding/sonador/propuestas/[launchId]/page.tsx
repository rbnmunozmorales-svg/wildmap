import { redirect } from 'next/navigation'
import { PropuestasClient } from '@/features/onboarding/components/PropuestasClient'
import { loadPropuestasForLaunch } from '@/features/onboarding/services/propuestasService'
import { TRAS_ENTRAR } from '@/lib/rutas'

/**
 * UN MINUTO, QUE ES EL TECHO.
 *
 * En esta pantalla las propuestas se escriben con IA, y una llamada así tarda
 * más que el corte por defecto del servidor. Sin esta línea, el botón
 * devuelve un error de servidor sin explicación a los pocos segundos.
 */
export const maxDuration = 60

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
    redirect(TRAS_ENTRAR)
  }

  return (
    <main
      data-ob-canvas
      className="min-h-screen"
      style={{ backgroundColor: '#F7F3ED' }}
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
