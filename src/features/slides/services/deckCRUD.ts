'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import type { DeckWithSlides, Slide, SlideDeck } from '../types'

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
