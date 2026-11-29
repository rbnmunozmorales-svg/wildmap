import { notFound } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { getFlowById } from '@/features/email/services/emailFlow'
import { FlowEditor } from '@/features/email/components/FlowEditor'

/**
 * UN MINUTO, QUE ES EL TECHO.
 *
 * En esta pantalla el asunto y el cuerpo se escriben con IA, y una llamada así tarda
 * más que el corte por defecto del servidor. Sin esta línea, el botón
 * devuelve un error de servidor sin explicación a los pocos segundos.
 */
export const maxDuration = 60

interface PageProps {
  params: Promise<{ flujoId: string }>
}

/**
 * /email/[flujoId] — Editor visual del flujo (canvas vertical estilo
 * Systeme.io con disparador + nodos wait/send + botones "+" para insertar).
 */
export default async function FlowEditorPage({ params }: PageProps) {
  const { flujoId } = await params
  const launch = await getActiveLaunchServer()
  const result = await getFlowById(flujoId)
  if (!result) notFound()

  const { flow, nodes } = result

  return (
    <>
      <div className="mx-auto max-w-5xl">
        <FlowEditor
          flow={flow}
          nodes={nodes}
          eventDate={launch?.event_date ?? null}
        />
      </div>
    </>
  )
}
