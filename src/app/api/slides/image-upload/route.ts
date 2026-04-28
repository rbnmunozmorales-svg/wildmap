import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

const STORAGE_BUCKET = 'wildslaunch-assets'
const MAX_BYTES = 10 * 1024 * 1024 // 10 MB
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])

/**
 * POST /api/slides/image-upload
 *
 * FormData con:
 *   · `file`     — Blob/File de la imagen (jpg/png/webp, ≤10MB)
 *   · `slideId`  — UUID del slide al que asignar la imagen
 *
 * Sube a `wildslaunch-assets/slides/<deck_id>/<slide_id>-custom.<ext>` y
 * actualiza `slides.image_url`. RLS valida que el usuario sea owner del
 * launch (la policy de slides exige el join launch+owner_id).
 */
export async function POST(req: Request) {
  try {
    const form = await req.formData()
    const file = form.get('file')
    const slideId = form.get('slideId')

    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'file requerido' }, { status: 400 })
    }
    if (typeof slideId !== 'string' || slideId.length < 8) {
      return NextResponse.json({ ok: false, error: 'slideId requerido' }, { status: 400 })
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: 'Solo se aceptan jpg, png o webp' },
        { status: 400 }
      )
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Archivo demasiado grande (máx 10 MB)' },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    // Comprobar acceso al slide (RLS) y obtener deck_id
    const { data: slide, error: sErr } = await supabase
      .from('slides')
      .select('id, deck_id')
      .eq('id', slideId)
      .maybeSingle()
    if (sErr) throw sErr
    if (!slide) {
      return NextResponse.json(
        { ok: false, error: 'Slide no encontrado o sin acceso' },
        { status: 404 }
      )
    }

    // Subir
    const ext =
      file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/webp' ? 'webp' : 'png'
    const objectPath = `slides/${slide.deck_id}/${slide.id}-custom.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error: upErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type,
        upsert: true,
        cacheControl: '3600',
      })
    if (upErr) {
      return NextResponse.json({ ok: false, error: upErr.message }, { status: 500 })
    }

    const { data: pub } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(objectPath)
    const url = `${pub.publicUrl}?v=${Date.now()}`

    const { error: uErr } = await supabase
      .from('slides')
      .update({ image_url: url, updated_at: new Date().toISOString() })
      .eq('id', slide.id)
    if (uErr) {
      return NextResponse.json({ ok: false, error: uErr.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true, image_url: url })
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : 'Error' },
      { status: 500 }
    )
  }
}
