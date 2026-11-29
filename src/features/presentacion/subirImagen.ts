'use server'

import { createClient } from '@/lib/supabase/server'
import { ALMACEN, ruta as rutaDe } from '@/lib/almacen'

const FORMATOS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const MAX = 8 * 1024 * 1024

/**
 * Sube una imagen de la presentación y devuelve su enlace.
 *
 * No escribe en la lámina: eso lo hace la pantalla al guardar. Igual
 * que en las fichas, subir y guardar son dos actos distintos.
 */
export async function subirImagenLamina(
  formData: FormData,
): Promise<{ url?: string; error?: string }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { error: 'Tu sesión ha caducado' }

    const file = formData.get('imagen')
    if (!(file instanceof File) || file.size === 0) {
      return { error: 'No ha llegado ninguna imagen' }
    }
    if (file.size > MAX) return { error: 'La imagen pesa más de 8 MB' }

    const ext = FORMATOS[file.type]
    if (!ext) {
      const pista = /heic|heif/i.test(file.type || file.name)
        ? 'Tu iPhone la ha guardado en HEIC. Ábrela y expórtala como JPG.'
        : 'Usa JPG, PNG o WEBP.'
      return { error: pista }
    }

    const ruta = rutaDe(user.id, 'presentacion', ext)
    const { error } = await supabase.storage
      .from(ALMACEN)
      .upload(ruta, Buffer.from(await file.arrayBuffer()), {
        contentType: file.type,
        upsert: true,
        cacheControl: '3600',
      })
    if (error) return { error: `No se pudo subir: ${error.message}` }

    const { data } = supabase.storage.from(ALMACEN).getPublicUrl(ruta)
    return { url: data.publicUrl }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error(`[presentacion] fallo subiendo imagen: ${msg}`)
    return { error: msg }
  }
}
