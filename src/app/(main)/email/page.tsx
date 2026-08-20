import { AppShell } from '@/shared/components/layout/AppShell'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import {
  listFlowsForActiveLaunch,
  getMetricsForFlows,
  getNodeCountsByFlow,
} from '@/features/email/services/emailFlow'
import { FlowList } from '@/features/email/components/FlowList'
import type { FlowMetrics } from '@/features/email/types'

/**
 * /email — Vista principal del módulo Email Marketing.
 * Muestra los 4 flujos del lanzamiento activo con toggle, métricas y CTA
 * para generar el flujo completo con IA.
 */
export default async function EmailIndexPage() {
  const launch = await getActiveLaunchServer()

  if (!launch) {
    return (
      <AppShell title="Email Marketing">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-[14px] border border-dashed border-neutral-200 bg-cream p-10 text-center">
            <h3 className="text-[16px] font-black text-salvaje-deep">
              Sin lanzamiento activo
            </h3>
            <p className="mt-1 text-[13px] text-neutral-500">
              Crea o selecciona un lanzamiento desde el sidebar para gestionar sus
              flujos de email.
            </p>
          </div>
        </div>
      </AppShell>
    )
  }

  const flows = await listFlowsForActiveLaunch()
  const flowIds = flows.map((f) => f.id)
  const [metricsMap, countsMap] = await Promise.all([
    getMetricsForFlows(flowIds),
    getNodeCountsByFlow(flowIds),
  ])

  const metricsByFlow: Record<string, FlowMetrics> = {}
  metricsMap.forEach((v, k) => {
    metricsByFlow[k] = v
  })
  const nodeCountsByFlow: Record<string, number> = {}
  countsMap.forEach((v, k) => {
    nodeCountsByFlow[k] = v
  })

  return (
    <AppShell title={`Email Marketing — ${launch.name}`}>
      <div className="mx-auto max-w-6xl">
        <FlowList
          flows={flows}
          metricsByFlow={metricsByFlow}
          nodeCountsByFlow={nodeCountsByFlow}
        />
      </div>
    </AppShell>
  )
}
