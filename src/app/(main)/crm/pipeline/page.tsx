import { AppShell } from '@/shared/components/layout/AppShell'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import {
  ensureDefaultPipelineForActiveLaunch,
  listPipelinesForActiveLaunch,
  listStagesForPipeline,
} from '@/features/crm/services/pipelinesService'
import { listLeadsForActiveLaunch } from '@/features/crm/services/leadsService'
import { CrmTabs } from '@/features/crm/components/CrmTabs'
import { PipelineBoard } from '@/features/crm/components/PipelineBoard'

interface PageProps {
  searchParams: Promise<{ pipeline?: string }>
}

/**
 * /crm/pipeline — Kanban de Opportunities (clon UX GoHighLevel).
 *
 * Selector de pipeline arriba (un launch puede tener N), board con stages
 * draggable, cards con info del lead, drag & drop entre stages, "+" por
 * columna, click en card → mismo drawer que la tabla.
 */
export default async function CrmPipelinePage({ searchParams }: PageProps) {
  const params = await searchParams
  const launch = await getActiveLaunchServer()

  if (!launch) {
    return (
      <AppShell title="CRM · Pipeline">
        <div className="mx-auto max-w-[1280px]">
          <CrmTabs />
          <div className="rounded-[14px] border border-dashed border-neutral-200 bg-cream p-10 text-center">
            <h3 className="text-[16px] font-black text-salvaje-deep">
              Sin lanzamiento activo
            </h3>
            <p className="mt-1 text-[13px] text-neutral-500">
              Crea o selecciona un lanzamiento en el sidebar para gestionar su pipeline.
            </p>
          </div>
        </div>
      </AppShell>
    )
  }

  // Asegurar pipeline default existe
  await ensureDefaultPipelineForActiveLaunch()

  const pipelines = await listPipelinesForActiveLaunch()
  const activePipelineId =
    (params.pipeline && pipelines.find((p) => p.id === params.pipeline)?.id) ||
    pipelines[0]?.id

  if (!activePipelineId) {
    return (
      <AppShell title="CRM · Pipeline">
        <div className="mx-auto max-w-[1280px]">
          <CrmTabs />
          <p className="mt-10 text-center text-[13px] text-neutral-500">
            No se pudo cargar el pipeline.
          </p>
        </div>
      </AppShell>
    )
  }

  const stages = await listStagesForPipeline(activePipelineId)
  // Para el kanban traemos hasta 500 leads (paginación a futuro si hace falta).
  const { leads } = await listLeadsForActiveLaunch({ pageSize: 500, page: 1 })
  // Filtrar a leads con stage del pipeline activo (los que no, no se ven en este board).
  const stageIds = new Set(stages.map((s) => s.id))
  const filteredLeads = leads.filter((l) => l.stage_id && stageIds.has(l.stage_id))

  return (
    <AppShell title={`CRM · Pipeline — ${launch.name}`}>
      <div className="mx-auto max-w-[1600px]">
        <CrmTabs />
        <PipelineBoard
          pipelines={pipelines}
          activePipelineId={activePipelineId}
          stages={stages}
          leads={filteredLeads}
        />
      </div>
    </AppShell>
  )
}
