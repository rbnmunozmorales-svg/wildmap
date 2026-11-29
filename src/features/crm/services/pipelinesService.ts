'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import type { Pipeline, PipelineStage, StageColor } from '../types/lead'

// ─── Listado ────────────────────────────────────────────────────────────────

export async function listPipelinesForActiveLaunch(): Promise<Pipeline[]> {
  const launch = await getActiveLaunchServer()
  if (!launch) return []
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('pipelines')
    .select('*')
    .eq('launch_id', launch.id)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as Pipeline[]
}

export async function listStagesForPipeline(pipelineId: string): Promise<PipelineStage[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('pipeline_stages')
    .select('*')
    .eq('pipeline_id', pipelineId)
    .order('position', { ascending: true })
  if (error) throw error
  return (data ?? []) as PipelineStage[]
}

/**
 * Devuelve el pipeline por defecto del lanzamiento activo, creándolo (con sus
 * 6 stages estándar) si no existe. Llama al RPC `ensure_default_pipeline_for_launch`.
 */
export async function ensureDefaultPipelineForActiveLaunch(): Promise<Pipeline | null> {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  const supabase = await createClient()

  const { data: pipelineId, error: rpcError } = await supabase.rpc(
    'ensure_default_pipeline_for_launch',
    { p_launch_id: launch.id }
  )
  if (rpcError) throw rpcError

  /**
   * FUERA LA COLUMNA "BAJÓ".
   *
   * 11.10K no es una membresía: nadie se da de baja. Un lead que no
   * compra se queda donde se quedó, y una columna de bajas solo añade
   * una casilla que nadie va a usar.
   *
   * Se borra AQUÍ y no en la función de la base de datos porque esa
   * función la comparte el proyecto de Anha, que sí la usa y tiene
   * gente dentro de esa columna. Lo suyo no se toca: se limpia al
   * abrir el tablero, y solo el pipeline que se está abriendo.
   */
  await supabase
    .from('pipeline_stages')
    .delete()
    .eq('pipeline_id', pipelineId as string)
    .eq('name', 'Bajó')

  const { data, error } = await supabase
    .from('pipelines')
    .select('*')
    .eq('id', pipelineId as string)
    .single()
  if (error) throw error
  return data as Pipeline
}

// ─── Crear pipeline ─────────────────────────────────────────────────────────

const createPipelineSchema = z.object({
  name: z.string().min(2, 'Nombre demasiado corto').max(80),
})

const DEFAULT_STAGES: Array<{ name: string; color: StageColor }> = [
  { name: 'Registrado', color: 'neutral' },
  { name: 'Confirmó asistencia', color: 'blue' },
  { name: 'Asistió al evento', color: 'orange' },
  { name: 'Oferta enviada', color: 'salvaje' },
  { name: 'Cliente', color: 'green' },
]

export async function createPipeline(
  input: z.infer<typeof createPipelineSchema>
): Promise<{ success: boolean; pipeline?: Pipeline; error?: string }> {
  try {
    const parsed = createPipelineSchema.parse(input)
    const launch = await getActiveLaunchServer()
    if (!launch) return { success: false, error: 'Sin lanzamiento activo' }

    const supabase = await createClient()

    // Position = max + 1
    const { data: maxRow } = await supabase
      .from('pipelines')
      .select('position')
      .eq('launch_id', launch.id)
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle()
    const nextPos = (maxRow?.position ?? -1) + 1

    const { data: created, error } = await supabase
      .from('pipelines')
      .insert({
        launch_id: launch.id,
        name: parsed.name,
        position: nextPos,
        is_default: nextPos === 0,
      })
      .select()
      .single()
    if (error) throw error

    // Crear 6 stages por defecto
    await supabase.from('pipeline_stages').insert(
      DEFAULT_STAGES.map((s, i) => ({
        pipeline_id: created.id,
        name: s.name,
        color: s.color,
        position: i,
      }))
    )

    revalidatePath('/crm/pipeline')
    return { success: true, pipeline: created as Pipeline }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error al crear pipeline',
    }
  }
}

// ─── Stages: crear / renombrar / reordenar / eliminar ───────────────────────

const stageMutateSchema = z.object({
  pipelineId: z.string().uuid(),
  name: z.string().min(1).max(80),
  color: z
    .enum(['neutral', 'blue', 'green', 'orange', 'red', 'salvaje'])
    .optional(),
})

export async function createStage(
  input: z.infer<typeof stageMutateSchema>
): Promise<{ success: boolean; stage?: PipelineStage; error?: string }> {
  try {
    const parsed = stageMutateSchema.parse(input)
    const supabase = await createClient()
    const { data: maxRow } = await supabase
      .from('pipeline_stages')
      .select('position')
      .eq('pipeline_id', parsed.pipelineId)
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle()
    const nextPos = (maxRow?.position ?? -1) + 1
    const { data, error } = await supabase
      .from('pipeline_stages')
      .insert({
        pipeline_id: parsed.pipelineId,
        name: parsed.name,
        color: parsed.color ?? 'neutral',
        position: nextPos,
      })
      .select()
      .single()
    if (error) throw error
    revalidatePath('/crm/pipeline')
    return { success: true, stage: data as PipelineStage }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

const updateStageSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(80).optional(),
  color: z.enum(['neutral', 'blue', 'green', 'orange', 'red', 'salvaje']).optional(),
})

export async function updateStage(
  input: z.infer<typeof updateStageSchema>
): Promise<{ success: boolean; error?: string }> {
  try {
    const parsed = updateStageSchema.parse(input)
    const supabase = await createClient()
    const patch: Record<string, unknown> = {}
    if (parsed.name !== undefined) patch.name = parsed.name
    if (parsed.color !== undefined) patch.color = parsed.color
    const { error } = await supabase
      .from('pipeline_stages')
      .update(patch)
      .eq('id', parsed.id)
    if (error) throw error
    revalidatePath('/crm/pipeline')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

/**
 * Reordena stages dentro de un pipeline. Recibe el orden completo en el
 * cliente (después del drag) y aplica position = índice.
 */
export async function reorderStages(
  pipelineId: string,
  stageIds: string[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    // Update batched
    await Promise.all(
      stageIds.map((id, idx) =>
        supabase
          .from('pipeline_stages')
          .update({ position: idx })
          .eq('id', id)
          .eq('pipeline_id', pipelineId)
      )
    )
    revalidatePath('/crm/pipeline')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

export async function deleteStage(
  stageId: string,
  moveToStageId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    // 1) Mover leads al stage destino
    const { error: moveErr } = await supabase
      .from('leads')
      .update({ stage_id: moveToStageId })
      .eq('stage_id', stageId)
    if (moveErr) throw moveErr
    // 2) Eliminar stage
    const { error: delErr } = await supabase
      .from('pipeline_stages')
      .delete()
      .eq('id', stageId)
    if (delErr) throw delErr
    revalidatePath('/crm/pipeline')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Eliminar pipeline ──────────────────────────────────────────────────────

export async function deletePipeline(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { error } = await supabase.from('pipelines').delete().eq('id', id)
    if (error) throw error
    revalidatePath('/crm/pipeline')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}
