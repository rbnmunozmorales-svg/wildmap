import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import {
  listFlowsForActiveLaunch,
  getMetricsForFlows,
  getNodeCountsByFlow,
} from '@/features/email/services/emailFlow'
import { FlowList } from '@/features/email/components/FlowList'
import type { FlowMetrics } from '@/features/email/types'

/**
 * UN MINUTO, QUE ES EL TECHO.
 *
 * En esta pantalla los correos se escriben con IA, y una llamada así tarda
 * más que el corte por defecto del servidor. Sin esta línea, el botón
 * devuelve un error de servidor sin explicación a los pocos segundos.
 */
export const maxDuration = 60

/**
 * /email — Vista principal del módulo Email Marketing.
 * Muestra los 4 flujos del lanzamiento activo con toggle, métricas y CTA
 * para generar el flujo completo con IA.
 */
export default async function EmailIndexPage() {
  const launch = await getActiveLaunchServer()

  if (!launch) {
    return (
      <>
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
      </>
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
    <>
      <div className="mx-auto max-w-6xl">
        <FlowList
          flows={flows}
          metricsByFlow={metricsByFlow}
          nodeCountsByFlow={nodeCountsByFlow}
        />
      </div>
    </>
  )
}
