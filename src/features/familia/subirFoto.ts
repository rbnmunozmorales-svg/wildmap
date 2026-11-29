'use server'

import { createClient } from '@/lib/supabase/server'
import { ALMACEN, ruta as rutaDe } from '@/lib/almacen'

/** JPG, PNG y WEBP. Un HEIC de iPhone se rechaza con su nombre, no con
 *  un "formato no soportado" que no dice qué hacer. */
const FORMATOS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const MAX = 8 * 1024 * 1024

/**
 * Sube la foto de la ficha y devuelve su enlace.
 *
 * NO la guarda en la ficha. Eso lo hace "Guardar mi ficha" como todo
 * lo demás: si subir escribiese ya en la base de datos, alguien que
 * elige una foto y se marcha dejaría media ficha creada y saldría en
 * el listado como "Sin nombre".
 */
export async function subirFotoFicha(
  formData: FormData,
): Promise<{ url?: string; error?: string }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { error: 'Tu sesión ha caducado' }

    const file = formData.get('foto')
    if (!(file instanceof File) || file.size === 0) {
      return { error: 'No ha llegado ninguna foto' }
    }
    if (file.size > MAX) {
      return { error: 'La foto pesa más de 8 MB. Hazla más pequeña.' }
    }

    const ext = FORMATOS[file.type]
    if (!ext) {
      // Los iPhone guardan en HEIC y es el caso que más va a pasar.
      const pista = /heic|heif/i.test(file.type || file.name)
        ? 'Tu iPhone la ha guardado en HEIC. Ábrela y expórtala como JPG.'
        : 'Usa JPG, PNG o WEBP.'
      return { error: pista }
    }

    // La carpeta lleva el id de quien sube. La política de Storage solo
    // deja escribir dentro de la tuya, así que nadie puede pisar la
    // foto de otro aunque adivine el nombre del archivo.
    const ruta = rutaDe(user.id, 'ficha', ext)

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
    console.error(`[familia] fallo subiendo la foto: ${msg}`)
    return { error: msg }
  }
}
