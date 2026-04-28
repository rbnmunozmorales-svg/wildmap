'use server'

import { createClient } from '@/lib/supabase/server'

const STORAGE_BUCKET = 'wildslaunch-assets'

export type CreatorPhotoSlot = 'close' | 'medium' | 'full'

const COLUMN_BY_SLOT: Record<CreatorPhotoSlot, string> = {
  close: 'creator_photo_close_url',
  medium: 'creator_photo_medium_url',
  full: 'creator_photo_full_url',
}

/**
 * Sube una foto del creador a Storage y persiste la URL en
 * `launches.creator_photo_{slot}_url`.
 */
export async function uploadCreatorPhoto(
  launchId: string,
  slot: CreatorPhotoSlot,
  formData: FormData
): Promise<{ url: string | null; error?: string }> {
  // Envolvemos TODO en try/catch para que NUNCA tiremos una excepción no
  // controlada (eso provocaría que el server action devuelva HTML 500 y el
  // cliente tira "An unexpected response was received from the server").
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      console.error('[uploadCreatorPhoto] no auth', { slot, launchId })
      return { url: null, error: 'No autenticado' }
    }

    const { data: launch } = await supabase
      .from('launches')
      .select('owner_id')
      .eq('id', launchId)
      .single()
    if (!launch || launch.owner_id !== user.id) {
      return { url: null, error: 'No autorizado' }
    }

    const file = formData.get('file')
    if (!(file instanceof File)) {
      console.error('[uploadCreatorPhoto] FormData sin file', {
        slot,
        keys: Array.from(formData.keys()),
      })
      return { url: null, error: 'Archivo no recibido' }
    }
    console.log('[uploadCreatorPhoto] ▶', {
      slot,
      launchId,
      size: file.size,
      type: file.type,
      name: file.name,
    })

    if (file.size > 10 * 1024 * 1024) {
      return { url: null, error: 'Máximo 10 MB. Comprime la foto e intenta de nuevo.' }
    }
    if (file.size === 0) {
      return { url: null, error: 'El archivo llegó vacío' }
    }

    const allowed = ['image/png', 'image/jpeg', 'image/webp']
    if (!allowed.includes(file.type)) {
      return { url: null, error: `Formato no soportado (${file.type}). Usa PNG, JPG o WEBP.` }
    }
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'

    const objectPath = `creator-photos/${launchId}/${slot}-${Date.now()}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error: upErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type,
        upsert: true,
        cacheControl: '3600',
      })
    if (upErr) {
      console.error('[uploadCreatorPhoto] storage error', upErr.message, { slot })
      return { url: null, error: `Storage: ${upErr.message}` }
    }

    const { data: pub } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath)
    const url = `${pub.publicUrl}?v=${Date.now()}`

    const column = COLUMN_BY_SLOT[slot]
    const { error: updErr } = await supabase
      .from('launches')
      .update({ [column]: url, updated_at: new Date().toISOString() })
      .eq('id', launchId)
    if (updErr) {
      console.error('[uploadCreatorPhoto] update launch error', updErr.message, { slot })
      return { url: null, error: `DB: ${updErr.message}` }
    }

    console.log('[uploadCreatorPhoto] ✓ uploaded', { slot, url })
    return { url }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[uploadCreatorPhoto] excepción no capturada', msg, { slot, launchId })
    return { url: null, error: msg }
  }
}

export async function clearCreatorPhoto(
  launchId: string,
  slot: CreatorPhotoSlot
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'No autenticado' }

  const { data: launch } = await supabase
    .from('launches')
    .select('owner_id')
    .eq('id', launchId)
    .single()
  if (!launch || launch.owner_id !== user.id) {
    return { success: false, error: 'No autorizado' }
  }

  const column = COLUMN_BY_SLOT[slot]
  const { error } = await supabase
    .from('launches')
    .update({ [column]: null })
    .eq('id', launchId)
  if (error) return { success: false, error: error.message }
  return { success: true }
}
