import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { ALMACEN, ruta as rutaDe } from '@/lib/almacen'

export const dynamic = 'force-dynamic'

/**
 * POST /api/intensivo/foto · la foto de la ficha del alumno del Intensivo.
 *
 * La ficha vive DENTRO de la academia (public/intensivo-app/wildmap-fin.js)
 * y nunca enlaza a pantallas de 11.10K. La foto llega ya recortada y
 * reducida en el navegador (cuadrada, webp o jpg) y se sube con la sesión
 * de quien la manda: la política de Storage solo deja escribir en su propia
 * carpeta (<su id>/ficha/…), igual que la ficha de 11.10K.
 *
 * NO toca ninguna tabla: devuelve el enlace y la academia lo guarda en su
 * ficha (clave is-ficha-v1) junto a lo demás.
 */
const FORMATOS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const MAX = 3 * 1024 * 1024

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Tu sesión ha caducado. Vuelve a entrar.' }, { status: 401 })

  let foto: FormDataEntryValue | null = null
  try {
    foto = (await request.formData()).get('foto')
  } catch {
    return NextResponse.json({ error: 'No ha llegado ninguna foto' }, { status: 400 })
  }
  if (!(foto instanceof File) || foto.size === 0) {
    return NextResponse.json({ error: 'No ha llegado ninguna foto' }, { status: 400 })
  }
  if (foto.size > MAX) return NextResponse.json({ error: 'La foto pesa demasiado' }, { status: 400 })
  const ext = FORMATOS[foto.type]
  if (!ext) return NextResponse.json({ error: 'Usa una foto JPG, PNG o WEBP' }, { status: 400 })

  const ruta = rutaDe(user.id, 'ficha', ext)
  const { error } = await supabase.storage
    .from(ALMACEN)
    .upload(ruta, Buffer.from(await foto.arrayBuffer()), { contentType: foto.type, upsert: true, cacheControl: '3600' })
  if (error) {
    console.error(`[intensivo/foto] no se pudo subir: ${error.message}`)
    return NextResponse.json({ error: 'No se pudo subir la foto. Prueba otra vez.' }, { status: 503 })
  }
  const { data } = supabase.storage.from(ALMACEN).getPublicUrl(ruta)
  return NextResponse.json({ url: data.publicUrl })
}
