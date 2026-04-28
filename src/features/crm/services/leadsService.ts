'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import type { Lead, LeadsKpis, LegacyLeadStatus } from '../types/lead'
import { ensureDefaultPipelineForActiveLaunch } from './pipelinesService'

// ─── Listado ────────────────────────────────────────────────────────────────

interface ListOptions {
  query?: string
  status?: LegacyLeadStatus | 'ALL'
  /** Filtros GHL-style. */
  source?: string | null     // 'ALL' | 'landing' | 'crm-manual' | 'import' | 'api' | 'landing-<slug>'
  tag?: string | null
  /** Rango de fecha (ISO). */
  fromDate?: string
  toDate?: string
  /** Filtrar por stage (kanban). */
  stageId?: string
  page?: number
  pageSize?: number
}

interface ListResult {
  leads: Lead[]
  total: number
  page: number
  pageSize: number
}

export async function listLeadsForActiveLaunch(opts: ListOptions = {}): Promise<ListResult> {
  const launch = await getActiveLaunchServer()
  if (!launch) return { leads: [], total: 0, page: 1, pageSize: opts.pageSize ?? 25 }

  const supabase = await createClient()
  const page = Math.max(1, opts.page ?? 1)
  const pageSize = Math.max(1, Math.min(100, opts.pageSize ?? 25))
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let q = supabase
    .from('leads')
    .select('*', { count: 'exact' })
    .eq('launch_id', launch.id)
    .order('last_activity_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (opts.query?.trim()) {
    const term = opts.query.trim().replace(/[%_]/g, '\\$&')
    q = q.or(
      `full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`
    )
  }
  if (opts.status && opts.status !== 'ALL') q = q.eq('status', opts.status)
  if (opts.source && opts.source !== 'ALL') {
    if (opts.source === 'landing') {
      // Cubre 'landing' y 'landing-<slug>'
      q = q.like('source', 'landing%')
    } else {
      q = q.eq('source', opts.source)
    }
  }
  if (opts.tag) q = q.contains('tags', [opts.tag])
  if (opts.fromDate) q = q.gte('created_at', opts.fromDate)
  if (opts.toDate) q = q.lte('created_at', opts.toDate)
  if (opts.stageId) q = q.eq('stage_id', opts.stageId)

  const { data, count, error } = await q.range(from, to)
  if (error) throw error
  return {
    leads: (data ?? []) as Lead[],
    total: count ?? 0,
    page,
    pageSize,
  }
}

export async function getLeadById(id: string): Promise<Lead | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.from('leads').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return (data as Lead | null) ?? null
}

// ─── KPIs ───────────────────────────────────────────────────────────────────

export async function getLeadsKpis(): Promise<LeadsKpis> {
  const launch = await getActiveLaunchServer()
  if (!launch) return { total: 0, purchased: 0, conversionPct: 0, avgTicket: null }
  const supabase = await createClient()

  const [{ count: total }, { count: purchased }] = await Promise.all([
    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .eq('launch_id', launch.id),
    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .eq('launch_id', launch.id)
      .eq('status', 'PURCHASED'),
  ])
  const t = total ?? 0
  const p = purchased ?? 0
  const conversionPct = t > 0 ? Math.round((p / t) * 1000) / 10 : 0
  const avgTicket = launch.price_final && p > 0 ? launch.price_final : null
  return { total: t, purchased: p, conversionPct, avgTicket }
}

/** Devuelve los 5 sources más usados para el filtro de la toolbar. */
export async function listDistinctSources(): Promise<string[]> {
  const launch = await getActiveLaunchServer()
  if (!launch) return []
  const supabase = await createClient()
  const { data } = await supabase
    .from('leads')
    .select('source')
    .eq('launch_id', launch.id)
    .limit(1000)
  const uniq = new Set<string>()
  for (const r of data ?? []) if (r.source) uniq.add(r.source as string)
  return Array.from(uniq)
}

/** Devuelve todas las tags usadas, con frecuencia. */
export async function listDistinctTags(): Promise<Array<{ name: string; count: number }>> {
  const launch = await getActiveLaunchServer()
  if (!launch) return []
  const supabase = await createClient()
  const { data } = await supabase
    .from('leads')
    .select('tags')
    .eq('launch_id', launch.id)
    .limit(2000)
  const counts = new Map<string, number>()
  for (const row of data ?? []) {
    const tags = (row.tags as string[] | null) ?? []
    for (const t of tags) counts.set(t, (counts.get(t) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
}

// ─── Mutaciones simples ─────────────────────────────────────────────────────

const updateStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['NEW', 'CONFIRMED', 'PURCHASED', 'CHURNED']),
})

export async function updateLeadStatus(input: z.infer<typeof updateStatusSchema>) {
  try {
    const parsed = updateStatusSchema.parse(input)
    const supabase = await createClient()
    const { error } = await supabase
      .from('leads')
      .update({ status: parsed.status, last_activity_at: new Date().toISOString() })
      .eq('id', parsed.id)
    if (error) throw error
    revalidatePath('/crm/leads')
    revalidatePath('/crm/pipeline')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

const updateStageSchema = z.object({
  id: z.string().uuid(),
  stageId: z.string().uuid(),
})

export async function updateLeadStage(input: z.infer<typeof updateStageSchema>) {
  try {
    const parsed = updateStageSchema.parse(input)
    const supabase = await createClient()
    // Verificar que stage existe (RLS valida ownership)
    const { error } = await supabase
      .from('leads')
      .update({ stage_id: parsed.stageId })
      .eq('id', parsed.id)
    if (error) throw error
    // El trigger SQL log_lead_stage_change añade activity automáticamente.
    revalidatePath('/crm/leads')
    revalidatePath('/crm/pipeline')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

const updateLeadSchema = z.object({
  id: z.string().uuid(),
  full_name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  value: z.number().nullable().optional(),
  tags: z.array(z.string()).optional(),
})

export async function updateLead(input: z.infer<typeof updateLeadSchema>) {
  try {
    const parsed = updateLeadSchema.parse(input)
    const supabase = await createClient()
    const patch: Record<string, unknown> = { last_activity_at: new Date().toISOString() }
    if (parsed.full_name !== undefined) patch.full_name = parsed.full_name
    if (parsed.email !== undefined) patch.email = parsed.email
    if (parsed.phone !== undefined) patch.phone = parsed.phone
    if (parsed.notes !== undefined) patch.notes = parsed.notes
    if (parsed.value !== undefined) patch.value = parsed.value
    if (parsed.tags !== undefined) patch.tags = parsed.tags
    const { error } = await supabase.from('leads').update(patch).eq('id', parsed.id)
    if (error) throw error
    revalidatePath('/crm/leads')
    revalidatePath('/crm/pipeline')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

export async function deleteLead(id: string) {
  try {
    const supabase = await createClient()
    const { error } = await supabase.from('leads').delete().eq('id', id)
    if (error) throw error
    revalidatePath('/crm/leads')
    revalidatePath('/crm/pipeline')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Crear lead manual ──────────────────────────────────────────────────────

const addLeadSchema = z.object({
  full_name: z.string().min(2, 'Nombre requerido'),
  email: z.string().email('Email inválido'),
  phone: z.string().optional(),
  value: z.number().optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
  stageId: z.string().uuid().optional(),
})

export async function addLeadManually(input: z.infer<typeof addLeadSchema>) {
  try {
    const parsed = addLeadSchema.parse(input)
    const launch = await getActiveLaunchServer()
    if (!launch) return { success: false, error: 'Sin lanzamiento activo' }

    const pipeline = await ensureDefaultPipelineForActiveLaunch()
    const supabase = await createClient()

    // Si no se pasa stageId, usar la primera stage del pipeline default
    let stageId = parsed.stageId
    if (!stageId && pipeline) {
      const { data: firstStage } = await supabase
        .from('pipeline_stages')
        .select('id')
        .eq('pipeline_id', pipeline.id)
        .order('position', { ascending: true })
        .limit(1)
        .maybeSingle()
      stageId = firstStage?.id
    }

    const { data, error } = await supabase
      .from('leads')
      .insert({
        launch_id: launch.id,
        full_name: parsed.full_name,
        email: parsed.email,
        phone: parsed.phone || null,
        value: parsed.value ?? null,
        tags: parsed.tags ?? [],
        notes: parsed.notes || null,
        source: 'crm-manual',
        status: 'NEW',
        pipeline_id: pipeline?.id ?? null,
        stage_id: stageId ?? null,
      })
      .select()
      .single()
    if (error) {
      if (error.code === '23505') return { success: false, error: 'Ya existe un lead con ese email' }
      throw error
    }

    // Log activity
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('lead_activities').insert({
      lead_id: data.id,
      kind: 'created',
      payload: { source: 'crm-manual' },
      created_by: user?.id ?? null,
    })

    revalidatePath('/crm/leads')
    revalidatePath('/crm/pipeline')
    return { success: true, lead: data as Lead }
  } catch (e) {
    if (e && typeof e === 'object' && 'issues' in e) {
      const issues = (e as { issues: Array<{ message: string }> }).issues
      return { success: false, error: issues[0]?.message ?? 'Datos inválidos' }
    }
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Bulk actions ───────────────────────────────────────────────────────────

const bulkSchema = z.object({
  leadIds: z.array(z.string().uuid()).min(1, 'Selecciona al menos un lead'),
})

export async function bulkDeleteLeads(input: z.infer<typeof bulkSchema>) {
  try {
    const parsed = bulkSchema.parse(input)
    const supabase = await createClient()
    const { error } = await supabase.from('leads').delete().in('id', parsed.leadIds)
    if (error) throw error
    revalidatePath('/crm/leads')
    revalidatePath('/crm/pipeline')
    return { success: true, count: parsed.leadIds.length }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

const bulkMoveStageSchema = bulkSchema.extend({
  stageId: z.string().uuid(),
})

export async function bulkMoveStage(input: z.infer<typeof bulkMoveStageSchema>) {
  try {
    const parsed = bulkMoveStageSchema.parse(input)
    const supabase = await createClient()
    const { error } = await supabase
      .from('leads')
      .update({ stage_id: parsed.stageId })
      .in('id', parsed.leadIds)
    if (error) throw error
    revalidatePath('/crm/leads')
    revalidatePath('/crm/pipeline')
    return { success: true, count: parsed.leadIds.length }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

const bulkAddTagSchema = bulkSchema.extend({
  tag: z.string().min(1).max(40),
})

export async function bulkAddTag(input: z.infer<typeof bulkAddTagSchema>) {
  try {
    const parsed = bulkAddTagSchema.parse(input)
    const supabase = await createClient()

    // Hay que merge con lo existente. Hacemos por lead.
    const { data: existing, error: e1 } = await supabase
      .from('leads')
      .select('id, tags')
      .in('id', parsed.leadIds)
    if (e1) throw e1

    await Promise.all(
      (existing ?? []).map((row) => {
        const tags = new Set<string>([...(row.tags ?? []), parsed.tag])
        return supabase
          .from('leads')
          .update({ tags: Array.from(tags), last_activity_at: new Date().toISOString() })
          .eq('id', row.id)
      })
    )
    revalidatePath('/crm/leads')
    revalidatePath('/crm/pipeline')
    return { success: true, count: parsed.leadIds.length }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Import CSV ─────────────────────────────────────────────────────────────

const importSchema = z.object({
  rows: z
    .array(
      z.object({
        full_name: z.string().min(1),
        email: z.string().email(),
        phone: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .min(1, 'Sin filas que importar'),
  /** Opcional: tag a aplicar a todos los importados. */
  tag: z.string().optional(),
})

export async function importLeadsFromRows(input: z.infer<typeof importSchema>) {
  try {
    const parsed = importSchema.parse(input)
    const launch = await getActiveLaunchServer()
    if (!launch) return { success: false, error: 'Sin lanzamiento activo' }

    const pipeline = await ensureDefaultPipelineForActiveLaunch()
    const supabase = await createClient()

    let stageId: string | null = null
    if (pipeline) {
      const { data: firstStage } = await supabase
        .from('pipeline_stages')
        .select('id')
        .eq('pipeline_id', pipeline.id)
        .order('position', { ascending: true })
        .limit(1)
        .maybeSingle()
      stageId = firstStage?.id ?? null
    }

    const tags = parsed.tag ? [parsed.tag] : []
    const insertRows = parsed.rows.map((r) => ({
      launch_id: launch.id,
      full_name: r.full_name,
      email: r.email,
      phone: r.phone || null,
      notes: r.notes || null,
      tags,
      source: 'import' as const,
      status: 'NEW' as const,
      pipeline_id: pipeline?.id ?? null,
      stage_id: stageId,
    }))

    // upsert por (launch_id, email) — no duplica
    const { data, error } = await supabase
      .from('leads')
      .upsert(insertRows, { onConflict: 'launch_id,email', ignoreDuplicates: true })
      .select('id')
    if (error) throw error

    const inserted = data?.length ?? 0
    const skipped = parsed.rows.length - inserted

    // Log activity de importación a cada nuevo lead
    if (data && data.length > 0) {
      const { data: { user } } = await supabase.auth.getUser()
      await supabase.from('lead_activities').insert(
        data.map((row) => ({
          lead_id: row.id,
          kind: 'imported' as const,
          payload: { batch_size: parsed.rows.length },
          created_by: user?.id ?? null,
        }))
      )
    }

    revalidatePath('/crm/leads')
    revalidatePath('/crm/pipeline')
    return { success: true, inserted, skipped }
  } catch (e) {
    if (e && typeof e === 'object' && 'issues' in e) {
      const issues = (e as { issues: Array<{ message: string }> }).issues
      return { success: false, error: issues[0]?.message ?? 'CSV inválido' }
    }
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Export CSV (mantener) ──────────────────────────────────────────────────

export async function exportLeadsCSV() {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { success: false, error: 'Sin lanzamiento activo' }

    const supabase = await createClient()
    const { data, error } = await supabase
      .from('leads')
      .select('full_name,email,phone,status,source,tags,value,created_at')
      .eq('launch_id', launch.id)
      .order('created_at', { ascending: false })
    if (error) throw error

    const rows = data ?? []
    const header = [
      'Nombre',
      'Email',
      'Teléfono',
      'Estado',
      'Origen',
      'Etiquetas',
      'Valor',
      'Registrado',
    ]
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          csvEscape(r.full_name),
          csvEscape(r.email),
          csvEscape(r.phone ?? ''),
          csvEscape(r.status ?? ''),
          csvEscape(r.source ?? ''),
          csvEscape(((r.tags as string[] | null) ?? []).join('|')),
          csvEscape(r.value != null ? String(r.value) : ''),
          csvEscape(new Date(r.created_at as string).toISOString()),
        ].join(',')
      ),
    ]
    const csv = lines.join('\n')
    const today = new Date().toISOString().slice(0, 10)
    const slug = launch.slug ?? launch.id.slice(0, 8)
    return { success: true, csv, filename: `leads-${slug}-${today}.csv` }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

function csvEscape(s: string): string {
  if (s == null) return ''
  const needsQuote = /[",\n]/.test(s)
  const escaped = s.replace(/"/g, '""')
  return needsQuote ? `"${escaped}"` : escaped
}

// (LeadActivity se importa directamente desde '../types/lead' donde se necesite —
//  'use server' files no pueden re-exportar tipos, solo async functions.)
