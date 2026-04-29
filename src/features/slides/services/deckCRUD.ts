'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import type { DeckWithSlides, Slide, SlideDeck, SlideEditorOverrides } from '../types'
import { slideEditorSchema } from '../types'

// ─── Lectura ────────────────────────────────────────────────────────────────

export async function getDeckForActiveLaunch(): Promise<DeckWithSlides | null> {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  const supabase = await createClient()

  const { data: deck } = await supabase
    .from('slide_decks')
    .select('*')
    .eq('launch_id', launch.id)
    .maybeSingle()
  if (!deck) return null

  const { data: slides } = await supabase
    .from('slides')
    .select('*')
    .eq('deck_id', deck.id)
    .order('position', { ascending: true })

  return {
    deck: deck as SlideDeck,
    slides: (slides ?? []) as Slide[],
  }
}

// ─── Mutaciones ─────────────────────────────────────────────────────────────

const updateSlideSchema = z.object({
  id: z.string().uuid(),
  audience_text: z.string().optional(),
  script_text: z.string().optional(),
  duration_estimate: z.string().optional(),
  direction_notes: z.string().optional(),
  image_url: z.string().nullable().optional(),
  /** Encuadre Canva-style sobre la imagen (zoom + pan). */
  image_scale: z.number().min(1).max(4).optional(),
  image_position_x: z.number().min(-100).max(100).optional(),
  image_position_y: z.number().min(-100).max(100).optional(),
  /** Cambio de plantilla/layout desde el panel "Plantillas". */
  layout: z
    .enum([
      'hero_image_side',
      'text_only',
      'image_full_overlay',
      'image_inline',
      'data_metrics',
    ])
    .optional(),
})

export async function updateSlide(input: z.infer<typeof updateSlideSchema>) {
  try {
    const parsed = updateSlideSchema.parse(input)
    const supabase = await createClient()
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    for (const [k, v] of Object.entries(parsed)) {
      if (k === 'id') continue
      patch[k] = v
    }
    const { error } = await supabase.from('slides').update(patch).eq('id', parsed.id)
    if (error) throw error
    revalidatePath('/slides')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

/**
 * Persiste los overrides del editor in-place. Acepta un MERGE parcial:
 * el cliente envía solo lo que cambió, el server hace deep-merge sobre
 * el JSON actual. Esto evita que un click en "color" pisotee la
 * posición ya guardada de otro usuario u otra sesión.
 */
export async function updateSlideEditor(
  slideId: string,
  patch: SlideEditorOverrides
): Promise<{ success: boolean; error?: string; editor?: SlideEditorOverrides }> {
  try {
    // Validación blanda — los overrides son opcionales en su mayoría
    const parsed = slideEditorSchema.partial().parse(patch)
    const supabase = await createClient()

    const { data: current } = await supabase
      .from('slides')
      .select('editor')
      .eq('id', slideId)
      .single()

    const merged: SlideEditorOverrides = deepMerge(
      (current?.editor as SlideEditorOverrides | null) ?? {},
      parsed
    )

    const { error } = await supabase
      .from('slides')
      .update({ editor: merged, updated_at: new Date().toISOString() })
      .eq('id', slideId)
    if (error) throw error
    revalidatePath('/slides')
    return { success: true, editor: merged }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

/**
 * Deep merge superficial 2-niveles que respeta `undefined` como "borra
 * este override" — útil para resetear un campo a su default de layout.
 *
 * EXCEPCIÓN: el campo `extras` es un Array — los arrays no se mergean
 * elemento a elemento (eso da resultados extraños cuando hay reordenamientos
 * o borrados). Se REEMPLAZA entero si viene en el patch.
 */
function deepMerge(
  base: SlideEditorOverrides,
  patch: Partial<SlideEditorOverrides>
): SlideEditorOverrides {
  const out: SlideEditorOverrides = { ...base }
  for (const k of Object.keys(patch) as Array<keyof SlideEditorOverrides>) {
    const v = patch[k]
    if (v === undefined) continue
    if (v === null) {
      delete (out as Record<string, unknown>)[k]
      continue
    }
    // Arrays (extras) → replace, no merge
    if (Array.isArray(v)) {
      ;(out as Record<string, unknown>)[k] = v
      continue
    }
    if (typeof v === 'object') {
      const baseV = (base[k] ?? {}) as Record<string, unknown>
      const patchV = v as Record<string, unknown>
      const mergedV: Record<string, unknown> = { ...baseV }
      for (const sk of Object.keys(patchV)) {
        const sv = patchV[sk]
        if (sv === null) {
          delete mergedV[sk]
        } else if (sv !== undefined) {
          mergedV[sk] = sv
        }
      }
      ;(out as Record<string, unknown>)[k] = mergedV
    } else {
      ;(out as Record<string, unknown>)[k] = v
    }
  }
  return out
}

/**
 * Sube una imagen al bucket. Path por LAUNCH (no por slide) para que el
 * panel "Subidos" del editor pueda listar TODAS las imágenes que el
 * usuario ha subido a este lanzamiento, no solo las de la slide actual.
 */
export async function uploadSlideAsset(
  slideId: string,
  formData: FormData
): Promise<{ url: string | null; error?: string }> {
  try {
    const supabase = await createClient()
    const file = formData.get('file')
    if (!(file instanceof File)) return { url: null, error: 'Archivo no recibido' }
    if (file.size === 0) return { url: null, error: 'Archivo vacío' }
    if (file.size > 10 * 1024 * 1024)
      return { url: null, error: 'Máximo 10 MB' }
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
    if (!allowed.includes(file.type))
      return { url: null, error: `Formato no soportado (${file.type})` }
    const ext =
      file.type === 'image/png' ? 'png' :
      file.type === 'image/jpeg' ? 'jpg' :
      file.type === 'image/webp' ? 'webp' : 'svg'

    // Resolver launch_id desde el slide_id (slides → slide_decks)
    const launchId = await resolveLaunchIdFromSlideId(slideId)
    if (!launchId) return { url: null, error: 'No se pudo resolver el lanzamiento' }

    const objectPath = `slides/${launchId}/asset-${Date.now()}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())
    const { error } = await supabase.storage
      .from('wildslaunch-assets')
      .upload(objectPath, buffer, {
        contentType: file.type,
        upsert: true,
        cacheControl: '3600',
      })
    if (error) return { url: null, error: error.message }
    const { data } = supabase.storage
      .from('wildslaunch-assets')
      .getPublicUrl(objectPath)
    return { url: `${data.publicUrl}?v=${Date.now()}` }
  } catch (e) {
    return { url: null, error: e instanceof Error ? e.message : 'Error' }
  }
}

async function resolveLaunchIdFromSlideId(slideId: string): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('slides')
    .select('deck_id')
    .eq('id', slideId)
    .maybeSingle()
  if (!data) return null
  const { data: deck } = await supabase
    .from('slide_decks')
    .select('launch_id')
    .eq('id', data.deck_id)
    .maybeSingle()
  return deck?.launch_id ?? null
}

/**
 * Lista todos los assets subidos al lanzamiento del slide. Usado por
 * el panel "Subidos" para que el usuario pueda reutilizar imágenes
 * que ya subió antes en otras slides.
 */
export async function listLaunchAssets(
  slideId: string
): Promise<{ urls: string[]; error?: string }> {
  try {
    const supabase = await createClient()
    const launchId = await resolveLaunchIdFromSlideId(slideId)
    if (!launchId) return { urls: [], error: 'No se pudo resolver el lanzamiento' }

    const { data: files, error } = await supabase.storage
      .from('wildslaunch-assets')
      .list(`slides/${launchId}`, {
        limit: 100,
        sortBy: { column: 'created_at', order: 'desc' },
      })
    if (error) return { urls: [], error: error.message }
    const urls =
      files
        ?.filter((f) => f.name && !f.name.startsWith('.'))
        .map((f) => {
          const { data } = supabase.storage
            .from('wildslaunch-assets')
            .getPublicUrl(`slides/${launchId}/${f.name}`)
          return data.publicUrl
        }) ?? []
    return { urls }
  } catch (e) {
    return { urls: [], error: e instanceof Error ? e.message : 'Error' }
  }
}

export async function removeSlideImage(
  slideId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { error } = await supabase
      .from('slides')
      .update({ image_url: null, updated_at: new Date().toISOString() })
      .eq('id', slideId)
    if (error) throw error
    revalidatePath('/slides')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

export async function deleteDeckForActiveLaunch(): Promise<{ success: boolean; error?: string }> {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { success: false, error: 'Sin lanzamiento activo' }
    const supabase = await createClient()
    const { error } = await supabase
      .from('slide_decks')
      .delete()
      .eq('launch_id', launch.id)
    if (error) throw error
    revalidatePath('/slides')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}
