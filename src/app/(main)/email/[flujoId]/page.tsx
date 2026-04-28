import { notFound } from 'next/navigation'
import { AppShell } from '@/shared/components/layout/AppShell'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { getFlowById } from '@/features/email/services/emailFlow'
import { FlowEditor } from '@/features/email/components/FlowEditor'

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
    <AppShell title={`Email · ${flow.name}`}>
      <div className="mx-auto max-w-5xl">
        <FlowEditor
          flow={flow}
          nodes={nodes}
          eventDate={launch?.event_date ?? null}
        />
      </div>
    </AppShell>
  )
}
