import { AppShell } from '@/shared/components/layout/AppShell'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import {
  listLeadsForActiveLaunch,
  getLeadsKpis,
  listDistinctSources,
  listDistinctTags,
} from '@/features/crm/services/leadsService'
import {
  ensureDefaultPipelineForActiveLaunch,
  listStagesForPipeline,
} from '@/features/crm/services/pipelinesService'
import { CrmTabs } from '@/features/crm/components/CrmTabs'
import { LeadsKpisRow } from '@/features/crm/components/LeadsKpisRow'
import { LeadsTableShell } from '@/features/crm/components/LeadsTableShell'
import type { LegacyLeadStatus } from '@/features/crm/types/lead'

const PAGE_SIZE = 25

interface PageProps {
  searchParams: Promise<{
    q?: string
    status?: string
    source?: string
    tag?: string
    page?: string
  }>
}

/**
 * /crm/leads — Tabla de Leads (clon UX GoHighLevel Contacts/SmartList)
 *
 * Server component que carga: launch activo, pipeline default + stages,
 * KPIs, lista de leads (paginada+filtrada), tags y sources únicos para los
 * filtros. Pasa todo a LeadsTableShell que orquesta las interacciones.
 */
export default async function CrmLeadsPage({ searchParams }: PageProps) {
  const params = await searchParams
  const launch = await getActiveLaunchServer()

  const query = params.q?.trim() ?? ''
  const status = (params.status as LegacyLeadStatus | 'ALL' | undefined) ?? 'ALL'
  const source = params.source ?? 'ALL'
  const tag = params.tag ?? ''
  const page = Math.max(1, parseInt(params.page ?? '1', 10) || 1)

  if (!launch) {
    return (
      <AppShell title="CRM · Leads">
        <div className="mx-auto max-w-[1280px]">
          <CrmTabs />
          <div className="rounded-[14px] border border-dashed border-neutral-200 bg-cream p-10 text-center">
            <h3 className="text-[16px] font-black text-salvaje-deep">
              Sin lanzamiento activo
            </h3>
            <p className="mt-1 text-[13px] text-neutral-500">
              Crea o selecciona un lanzamiento en el sidebar para gestionar sus leads.
            </p>
          </div>
        </div>
      </AppShell>
    )
  }

  // Asegurar pipeline default + stages
  const pipeline = await ensureDefaultPipelineForActiveLaunch()
  const stages = pipeline ? await listStagesForPipeline(pipeline.id) : []

  // Datos de la tabla
  const [kpis, listResult, tagsWithCount, sources] = await Promise.all([
    getLeadsKpis(),
    listLeadsForActiveLaunch({
      query,
      status,
      source: source === 'ALL' ? null : source,
      tag: tag || null,
      page,
      pageSize: PAGE_SIZE,
    }),
    listDistinctTags(),
    listDistinctSources(),
  ])

  const allTags = tagsWithCount.map((t) => t.name)

  return (
    <AppShell title={`CRM · Leads — ${launch.name}`}>
      <div className="mx-auto max-w-[1280px]">
        <CrmTabs />
        <LeadsKpisRow kpis={kpis} />
        <LeadsTableShell
          initialQuery={query}
          initialStatus={status}
          initialSource={source}
          initialTag={tag}
          leads={listResult.leads}
          total={listResult.total}
          page={listResult.page}
          pageSize={listResult.pageSize}
          pipeline={pipeline}
          stages={stages}
          allTags={allTags}
          allSources={sources}
        />
      </div>
    </AppShell>
  )
}
