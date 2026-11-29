'use server'

/**
 * SCS · SERVER ACTIONS.
 *
 * Todo lo que la UI puede llamar. Cinco grupos:
 *   1. Brain, leer / crear / editar / borrar piezas del cerebro.
 *   2. Experiencias, entrada libre que la IA estructura y guarda.
 *   3. Semana, generar, leer, marcar publicada.
 *   4. Feedback, me_gusta / no_soy_yo con motivo.
 *   5. Ideas, banco.
 *
 * Nada de constantes ni tipos aqui. Vive en tipos.ts y en generador.ts.
 * Regla del proyecto, un fichero 'use server' solo exporta funciones.
 */

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type {
  SCSBrain,
  SCSBrainResumen,
  SCSCategoria,
  SCSFeedback,
  SCSIdea,
  SCSPieza,
  SCSSemana,
  SCSSemanaCompleta,
} from './tipos'
import { estructurarExperiencia, generarSemanaCompleta } from './generador'
import { SEMILLAS_INICIALES } from './poblar-inicial'

/** Helper interno. Devuelve el user.id (= ficha_id) o null si no hay sesion. */
async function miFichaId(): Promise<string | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user?.id ?? null
}

// ──────────────────────────────────────────────────────────────────────────
// BRAIN
// ──────────────────────────────────────────────────────────────────────────

/** Contadores por categoria + ultima actualizacion. Para el hub principal. */
export async function getBrainResumen(): Promise<SCSBrainResumen[]> {
  const ficha_id = await miFichaId()
  if (!ficha_id) return []
  const supabase = await createClient()
  const { data } = await supabase
    .from('scs_brain')
    .select('categoria, updated_at')
    .eq('ficha_id', ficha_id)
  if (!data) return []

  const map = new Map<string, { total: number; ultima: string | null }>()
  for (const row of data) {
    const cat = row.categoria as string
    const prev = map.get(cat) ?? { total: 0, ultima: null }
    prev.total += 1
    if (!prev.ultima || row.updated_at > prev.ultima) prev.ultima = row.updated_at
    map.set(cat, prev)
  }
  return [...map.entries()].map(([categoria, v]) => ({
    categoria,
    total: v.total,
    ultima_actualizacion: v.ultima,
  }))
}

/** Todas las piezas de una categoria. Ordenadas por peso desc, updated_at desc. */
export async function getBrainCategoria(categoria: string): Promise<SCSBrain[]> {
  const ficha_id = await miFichaId()
  if (!ficha_id) return []
  const supabase = await createClient()
  const { data } = await supabase
    .from('scs_brain')
    .select('*')
    .eq('ficha_id', ficha_id)
    .eq('categoria', categoria)
    .order('peso', { ascending: false })
    .order('updated_at', { ascending: false })
  return (data as SCSBrain[]) ?? []
}

/** Una pieza concreta. */
export async function getBrainPieza(id: string): Promise<SCSBrain | null> {
  const supabase = await createClient()
  const { data } = await supabase.from('scs_brain').select('*').eq('id', id).maybeSingle()
  return (data as SCSBrain | null) ?? null
}

export interface NuevaPiezaBrain {
  categoria: SCSCategoria | string
  titulo: string
  contenido?: Record<string, unknown>
  fuente?: string
  tags?: string[]
}

/** Crea una pieza manual. */
export async function addBrainPieza(pieza: NuevaPiezaBrain): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const ficha_id = await miFichaId()
  if (!ficha_id) return { ok: false, error: 'Sesion caducada' }
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('scs_brain')
    .insert({
      ficha_id,
      categoria: pieza.categoria,
      titulo: pieza.titulo,
      contenido: pieza.contenido ?? {},
      fuente: pieza.fuente ?? 'manual',
      tags: pieza.tags ?? [],
    })
    .select('id')
    .single()
  if (error) return { ok: false, error: error.message }
  revalidatePath('/marca/contenido/scs')
  return { ok: true, id: data.id }
}

/** Actualiza titulo / contenido / tags / peso. La categoria no se cambia. */
export async function updateBrainPieza(
  id: string,
  patch: Partial<Pick<SCSBrain, 'titulo' | 'contenido' | 'tags' | 'peso'>>,
) {
  const supabase = await createClient()
  const { error } = await supabase.from('scs_brain').update(patch).eq('id', id)
  if (error) return { ok: false as const, error: error.message }
  revalidatePath('/marca/contenido/scs')
  return { ok: true as const }
}

export async function deleteBrainPieza(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('scs_brain').delete().eq('id', id)
  if (error) return { ok: false as const, error: error.message }
  revalidatePath('/marca/contenido/scs')
  return { ok: true as const }
}

// ──────────────────────────────────────────────────────────────────────────
// EXPERIENCIA (entrada libre → IA estructura y guarda)
// ──────────────────────────────────────────────────────────────────────────

/**
 * El corazon del + AÑADIR EXPERIENCIA. Ruben escribe algo natural,
 * la IA lo estructura (categoria + titulo + contenido + tags + tipo
 * psicologico) y lo guarda. Tambien puede generar ideas para el banco
 * si la experiencia lo pide.
 *
 * Devuelve el brain_id creado y, si hay, los ids de ideas nuevas.
 */
export async function anadirExperiencia(texto: string): Promise<
  | { ok: true; brain_id: string; ideas_ids: string[] }
  | { ok: false; error: string }
> {
  const ficha_id = await miFichaId()
  if (!ficha_id) return { ok: false, error: 'Sesion caducada' }
  if (!texto.trim()) return { ok: false, error: 'Escribe algo primero' }

  try {
    const analisis = await estructurarExperiencia(texto)
    const supabase = await createClient()

    // 1) Guardar la pieza brain con la fuente original + el analisis.
    const { data: brain, error: errBrain } = await supabase
      .from('scs_brain')
      .insert({
        ficha_id,
        categoria: analisis.categoria,
        titulo: analisis.titulo,
        contenido: { ...analisis.contenido, fuente_original: texto },
        fuente: 'experiencia',
        tags: analisis.tags,
      })
      .select('id')
      .single()
    if (errBrain) return { ok: false, error: errBrain.message }

    // 2) Ideas generadas de esta experiencia, si las hay.
    const ideas_ids: string[] = []
    for (const idea of analisis.ideas) {
      const { data: ins } = await supabase
        .from('scs_ideas')
        .insert({
          ficha_id,
          idea: idea.idea,
          tema: idea.tema ?? null,
          creencia: idea.creencia ?? null,
          fuente: 'experiencia añadida',
          brain_id: brain.id,
          tipo_psicologico: idea.tipo_psicologico ?? null,
          prioridad: idea.prioridad ?? 3,
        })
        .select('id')
        .single()
      if (ins) ideas_ids.push(ins.id)
    }

    revalidatePath('/marca/contenido/scs')
    return { ok: true, brain_id: brain.id, ideas_ids }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error al estructurar' }
  }
}

// ──────────────────────────────────────────────────────────────────────────
// SEMANAS
// ──────────────────────────────────────────────────────────────────────────

/** Ultimas N semanas generadas, sin las piezas. Para el listado del hub. */
export async function getUltimasSemanas(limite = 12): Promise<SCSSemana[]> {
  const ficha_id = await miFichaId()
  if (!ficha_id) return []
  const supabase = await createClient()
  const { data } = await supabase
    .from('scs_semanas')
    .select('*')
    .eq('ficha_id', ficha_id)
    .order('anio', { ascending: false })
    .order('semana', { ascending: false })
    .limit(limite)
  return (data as SCSSemana[]) ?? []
}

/** Una semana completa (metadata + 7 piezas). */
export async function getSemanaCompleta(id: string): Promise<SCSSemanaCompleta | null> {
  const supabase = await createClient()
  const { data: semana } = await supabase.from('scs_semanas').select('*').eq('id', id).maybeSingle()
  if (!semana) return null
  const { data: piezas } = await supabase
    .from('scs_piezas_semana')
    .select('*')
    .eq('semana_id', id)
    .order('dia', { ascending: true })
  return { ...(semana as SCSSemana), piezas: (piezas as SCSPieza[]) ?? [] }
}

/**
 * EL BOTON. Genera la proxima semana consultando todo el brand brain.
 * Si ya existe la semana para el ano/semana ISO indicados, la borra
 * antes (regenerar completa).
 */
export async function generarSemana(
  opciones?: { anio?: number; semana?: number; regenerar?: boolean }
): Promise<{ ok: true; semana_id: string } | { ok: false; error: string }> {
  const ficha_id = await miFichaId()
  if (!ficha_id) return { ok: false, error: 'Sesion caducada' }

  const hoy = new Date()
  const anio = opciones?.anio ?? hoy.getFullYear()
  // Por defecto se genera la semana SIGUIENTE, para el domingo por la tarde.
  const semana = opciones?.semana ?? isoWeekNumber(addDays(hoy, 1))

  const supabase = await createClient()

  // Si ya existe y no se pide regenerar, la devolvemos tal cual.
  const { data: existente } = await supabase
    .from('scs_semanas')
    .select('id')
    .eq('ficha_id', ficha_id)
    .eq('anio', anio)
    .eq('semana', semana)
    .maybeSingle()
  if (existente && !opciones?.regenerar) {
    return { ok: true, semana_id: existente.id }
  }
  if (existente && opciones?.regenerar) {
    await supabase.from('scs_semanas').delete().eq('id', existente.id)
  }

  try {
    // 1) Recolectar contexto para el generador.
    const [brain, ideasNoUsadas, ultimasSemanas] = await Promise.all([
      supabase.from('scs_brain').select('*').eq('ficha_id', ficha_id),
      supabase.from('scs_ideas').select('*').eq('ficha_id', ficha_id).eq('usada', false).limit(30),
      supabase
        .from('scs_semanas')
        .select('id, piezas:scs_piezas_semana(hook, idea, creencia)')
        .eq('ficha_id', ficha_id)
        .order('generada_at', { ascending: false })
        .limit(4),
    ])

    const brainRows = (brain.data as SCSBrain[]) ?? []
    if (brainRows.length === 0) {
      return { ok: false, error: 'El Brand Brain esta vacio. Puebla primero o añade una experiencia.' }
    }

    // 2) Llamar al generador que devuelve las 7 piezas ya estructuradas.
    const piezasGeneradas = await generarSemanaCompleta({
      brain: brainRows,
      ideas: (ideasNoUsadas.data as SCSIdea[]) ?? [],
      historialReciente: (ultimasSemanas.data ?? []) as Array<{ piezas: Array<{ hook: string; idea: string; creencia: string }> }>,
    })

    // 3) Insertar la semana y las 7 piezas.
    const { data: semanaIns, error: errSemana } = await supabase
      .from('scs_semanas')
      .insert({ ficha_id, anio, semana })
      .select('id')
      .single()
    if (errSemana) return { ok: false, error: errSemana.message }

    const piezasParaInsert = piezasGeneradas.map((p) => ({
      semana_id: semanaIns.id,
      dia: p.dia,
      funcion: p.funcion,
      idea: p.idea,
      creencia: p.creencia,
      hook: p.hook,
      guion: p.guion,
      cierre: p.cierre ?? null,
      historia_id: p.historia_id ?? null,
      creencia_id: p.creencia_id ?? null,
    }))
    const { error: errPiezas } = await supabase.from('scs_piezas_semana').insert(piezasParaInsert)
    if (errPiezas) return { ok: false, error: errPiezas.message }

    // 4) Marcar las ideas usadas en esta semana (si el generador uso alguna).
    const ideasUsadasIds = piezasGeneradas.map(p => p.idea_id).filter(Boolean) as string[]
    if (ideasUsadasIds.length > 0) {
      await supabase
        .from('scs_ideas')
        .update({ usada: true, usada_en_semana: semanaIns.id, fecha_ultimo_uso: new Date().toISOString() })
        .in('id', ideasUsadasIds)
    }

    revalidatePath('/marca/contenido/scs')
    return { ok: true, semana_id: semanaIns.id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error al generar' }
  }
}

// ──────────────────────────────────────────────────────────────────────────
// PIEZAS · publicar y feedback
// ──────────────────────────────────────────────────────────────────────────

export async function marcarPublicado(pieza_id: string, publicado: boolean) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('scs_piezas_semana')
    .update({
      estado: publicado ? 'publicado' : 'generado',
      publicado_at: publicado ? new Date().toISOString() : null,
    })
    .eq('id', pieza_id)
  if (error) return { ok: false as const, error: error.message }
  revalidatePath('/marca/contenido/scs')
  return { ok: true as const }
}

export async function marcarDescartada(pieza_id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('scs_piezas_semana')
    .update({ estado: 'descartado' })
    .eq('id', pieza_id)
  if (error) return { ok: false as const, error: error.message }
  revalidatePath('/marca/contenido/scs')
  return { ok: true as const }
}

/**
 * Registrar feedback. Si es no_soy_yo, ademas baja el peso de la
 * historia / creencia que origino la pieza (para que aparezca menos).
 * Si es me_gusta, sube el peso.
 */
export async function registrarFeedback(
  pieza_id: string,
  tipo: 'me_gusta' | 'no_soy_yo',
  detalle?: { motivo?: string; elemento?: SCSFeedback['elemento'] },
) {
  const supabase = await createClient()
  await supabase.from('scs_feedback').insert({
    pieza_id,
    tipo,
    motivo: detalle?.motivo ?? null,
    elemento: detalle?.elemento ?? null,
  })
  // Ajustar pesos de las piezas del brain que originaron la pieza.
  const { data: pieza } = await supabase
    .from('scs_piezas_semana')
    .select('historia_id, creencia_id')
    .eq('id', pieza_id)
    .maybeSingle()
  const delta = tipo === 'me_gusta' ? 0.2 : -0.2
  const ids = [pieza?.historia_id, pieza?.creencia_id].filter(Boolean) as string[]
  for (const id of ids) {
    const { data: b } = await supabase.from('scs_brain').select('peso').eq('id', id).maybeSingle()
    if (b) {
      const nuevo = Math.max(0.1, Math.min(5, (b.peso ?? 1) + delta))
      await supabase.from('scs_brain').update({ peso: nuevo }).eq('id', id)
    }
  }
  revalidatePath('/marca/contenido/scs')
  return { ok: true as const }
}

// ──────────────────────────────────────────────────────────────────────────
// UTILIDADES DE FECHA (semana ISO)
// ──────────────────────────────────────────────────────────────────────────

function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

/** ISO week number (1-53). Usa el algoritmo estandar de ISO 8601. */
function isoWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7)
}

// ──────────────────────────────────────────────────────────────────────────
// AUTO POBLAR BRAIN INICIAL
// ──────────────────────────────────────────────────────────────────────────

/**
 * Carga las 41 piezas verificadas del brand brain inicial. Idempotente,
 * si ya existen piezas con fuente 'auto-populated' no vuelve a insertar.
 * Ideal para el primer arranque o para un reset.
 */
export async function poblarBrainInicial(): Promise<
  | { ok: true; insertadas: number; ya_existian: boolean }
  | { ok: false; error: string }
> {
  const ficha_id = await miFichaId()
  if (!ficha_id) return { ok: false, error: 'Sesion caducada' }
  const supabase = await createClient()

  // Idempotencia. Si ya hay alguna pieza auto-populated, no repetir.
  const { data: yaHay } = await supabase
    .from('scs_brain')
    .select('id')
    .eq('ficha_id', ficha_id)
    .eq('fuente', 'auto-populated')
    .limit(1)
  if (yaHay && yaHay.length > 0) {
    return { ok: true, insertadas: 0, ya_existian: true }
  }

  const filas = SEMILLAS_INICIALES.map(s => ({
    ficha_id,
    categoria: s.categoria,
    titulo: s.titulo,
    contenido: s.contenido,
    fuente: 'auto-populated',
    tags: s.tags,
  }))
  const { error } = await supabase.from('scs_brain').insert(filas)
  if (error) return { ok: false, error: error.message }

  revalidatePath('/marca/contenido/scs')
  return { ok: true, insertadas: filas.length, ya_existian: false }
}

/**
 * Elimina TODAS las piezas auto-populated para permitir repoblar. NO
 * borra piezas manuales ni experiencias añadidas por Ruben.
 */
export async function limpiarPobladoInicial() {
  const ficha_id = await miFichaId()
  if (!ficha_id) return { ok: false as const, error: 'Sesion caducada' }
  const supabase = await createClient()
  const { error } = await supabase
    .from('scs_brain')
    .delete()
    .eq('ficha_id', ficha_id)
    .eq('fuente', 'auto-populated')
  if (error) return { ok: false as const, error: error.message }
  revalidatePath('/marca/contenido/scs')
  return { ok: true as const }
}
