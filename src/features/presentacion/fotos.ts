'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import sharp from 'sharp'
import { ALMACEN, ruta as rutaDe } from '@/lib/almacen'

/**
 * TUS TRES FOTOS.
 *
 * Son la materia prima de las seis láminas de tu historia. Sin ellas,
 * la lámina donde cuentas que te arruinaste la protagoniza una cara de
 * banco de imágenes. Eso no se arregla con un buen texto.
 *
 * Se suben AQUÍ, en el bloque del evento, y no en la página de
 * captación: el evento se monta en el bloque 5 y la web en el 7. Para
 * cuando llegara a la web, las diapositivas ya estarían hechas sin su
 * cara.
 */
const COLUMNA = {
  cerca: 'creator_photo_close_url',
  medio: 'creator_photo_medium_url',
  entera: 'creator_photo_full_url',
} as const

export type Encuadre = keyof typeof COLUMNA

export async function misFotos(): Promise<Record<Encuadre, string | null>> {
  const vacio = { cerca: null, medio: null, entera: null }
  const launch = await getActiveLaunchServer()
  if (!launch) return vacio
  const supabase = await createClient()
  const { data } = await supabase
    .from('launches')
    .select('creator_photo_close_url, creator_photo_medium_url, creator_photo_full_url')
    .eq('id', launch.id)
    .maybeSingle()
  if (!data) return vacio
  return {
    cerca: data.creator_photo_close_url ?? null,
    medio: data.creator_photo_medium_url ?? null,
    entera: data.creator_photo_full_url ?? null,
  }
}

export async function subirFoto(
  formData: FormData,
): Promise<{ url?: string; error?: string }> {
  try {
    const encuadre = String(formData.get('encuadre') ?? '') as Encuadre
    if (!COLUMNA[encuadre]) return { error: 'Encuadre desconocido' }

    const launch = await getActiveLaunchServer()
    if (!launch) return { error: 'No hay lanzamiento activo' }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { error: 'Tu sesión ha caducado' }

    const file = formData.get('foto')
    if (!(file instanceof File) || file.size === 0) return { error: 'No ha llegado ninguna foto' }
    if (file.size > 8 * 1024 * 1024) return { error: 'La foto pesa más de 8 MB' }

    const admitido = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)
    if (!admitido) {
      return {
        error: /heic|heif/i.test(file.type || file.name)
          ? 'Tu iPhone la guardó en HEIC. Ábrela y expórtala como JPG.'
          : 'Usa JPG, PNG o WEBP.',
      }
    }

    /**
     * SE ENDEREZA Y SE ENCOGE ANTES DE GUARDARLA.
     *
     * Un móvil no gira la foto: la guarda tumbada y escribe en una
     * etiqueta que hay que girarla al verla. El navegador hace caso de
     * esa etiqueta; los modelos de imagen, no. Resultado: todos los
     * retratos generados salían de lado.
     *
     * `rotate()` sin argumentos aplica esa etiqueta y la borra, así que
     * lo que se guarda ya está derecho para todo el mundo. Y de paso se
     * baja a 1600 píxeles: una foto de doce megapíxeles viaja entera en
     * cada llamada a la IA y no aporta ni un detalle más de la cara.
     */
    const derecha = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer()

    const destino = rutaDe(user.id, 'retrato', 'jpg')
    const { error: fallo } = await supabase.storage
      .from(ALMACEN)
      .upload(destino, derecha, {
        contentType: 'image/jpeg',
        upsert: true,
        cacheControl: '3600',
      })
    if (fallo) return { error: fallo.message }

    const { data: publico } = supabase.storage.from(ALMACEN).getPublicUrl(destino)
    const { error } = await supabase
      .from('launches')
      .update({ [COLUMNA[encuadre]]: publico.publicUrl })
      .eq('id', launch.id)
    if (error) return { error: error.message }

    revalidatePath('/mi-lanzamiento/evento')
    return { url: publico.publicUrl }
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'No se pudo subir' }
  }
}

export async function quitarFoto(encuadre: Encuadre): Promise<{ ok: boolean }> {
  const launch = await getActiveLaunchServer()
  if (!launch || !COLUMNA[encuadre]) return { ok: false }
  const supabase = await createClient()
  await supabase
    .from('launches')
    .update({ [COLUMNA[encuadre]]: null })
    .eq('id', launch.id)
  revalidatePath('/mi-lanzamiento/evento')
  return { ok: true }
}
