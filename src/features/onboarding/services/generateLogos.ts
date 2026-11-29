'use server'

import { createClient } from '@/lib/supabase/server'
import { ALMACEN, ruta as rutaDe } from '@/lib/almacen'

// ─── Upload manual (PNG/JPG/WEBP/SVG desde el dispositivo del usuario) ─────

export async function uploadManualLogo(
  launchId: string,
  formData: FormData
): Promise<{ url: string | null; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { url: null, error: 'No autenticado' }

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
      return { url: null, error: 'Archivo no recibido' }
    }
    if (file.size === 0) return { url: null, error: 'El archivo llegó vacío' }
    if (file.size > 10 * 1024 * 1024) {
      return { url: null, error: 'Máximo 10 MB. Comprime el logo e intenta de nuevo.' }
    }
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
    if (!allowed.includes(file.type)) {
      return { url: null, error: `Formato no soportado (${file.type}). Usa PNG, JPG, WEBP o SVG.` }
    }
    const ext =
      file.type === 'image/png' ? 'png' :
      file.type === 'image/jpeg' ? 'jpg' :
      file.type === 'image/webp' ? 'webp' :
      file.type === 'image/svg+xml' ? 'svg' : 'png'

    const objectPath = rutaDe(user.id, 'logo', ext)
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error } = await supabase.storage
      .from(ALMACEN)
      .upload(objectPath, buffer, {
        contentType: file.type,
        upsert: true,
        cacheControl: '3600',
      })
    if (error) {
      console.error('[uploadManualLogo] storage error', error.message)
      return { url: null, error: `Storage: ${error.message}` }
    }

    const { data } = supabase.storage.from(ALMACEN).getPublicUrl(objectPath)
    const url = `${data.publicUrl}?v=${Date.now()}`

    // Persistir referencia en brand_identity (mismo patrón que saveLogoSvg)
    const { data: existing } = await supabase
      .from('brand_identity')
      .select('id')
      .eq('launch_id', launchId)
      .maybeSingle()
    if (existing) {
      await supabase
        .from('brand_identity')
        .upsert(
          { launch_id: launchId, logo_url: url, updated_at: new Date().toISOString() },
          { onConflict: 'launch_id' },
        )
    } else {
      await supabase.from('brand_identity').insert({ launch_id: launchId, logo_url: url })
    }

    return { url }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[uploadManualLogo] excepción', msg)
    return { url: null, error: msg }
  }
}

// ─── SVG programático (logoGenerator.ts) → Storage ─────────────────────────

/**
 * Guarda un SVG de logo (string) directamente en Storage como `.svg` y
 * persiste la URL en `brand_identity.logo_url`. Pensado para los logos
 * generados programáticamente desde el cliente con `logoGenerator.ts`.
 *
 * Por qué SVG y no PNG: nitidez infinita, peso < 1KB, control total sobre
 * tipografía. Los modelos de IA generativa (Gemini, DALL-E, Flux) no
 * producen tipografía limpia — siempre meten "garabatos" cursivos
 * ilegibles o letras deformadas.
 */
export async function saveLogoSvg(
  launchId: string,
  svg: string
): Promise<{ url: string | null; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { url: null, error: 'No autenticado' }

    const { data: launch } = await supabase
      .from('launches')
      .select('owner_id')
      .eq('id', launchId)
      .single()
    if (!launch || launch.owner_id !== user.id) {
      return { url: null, error: 'No autorizado' }
    }

    if (!svg || !svg.includes('<svg')) {
      return { url: null, error: 'SVG inválido' }
    }
    if (svg.length > 200_000) {
      return { url: null, error: 'SVG demasiado grande' }
    }

    const objectPath = rutaDe(user.id, 'logo', 'svg')
    const buffer = Buffer.from(svg, 'utf8')

    const { error: upErr } = await supabase.storage
      .from(ALMACEN)
      .upload(objectPath, buffer, {
        contentType: 'image/svg+xml',
        upsert: true,
        cacheControl: '3600',
      })
    if (upErr) {
      console.error('[saveLogoSvg] storage error', upErr.message)
      return { url: null, error: `Storage: ${upErr.message}` }
    }

    const { data } = supabase.storage.from(ALMACEN).getPublicUrl(objectPath)
    const url = `${data.publicUrl}?v=${Date.now()}`

    // Upsert en brand_identity
    const { data: existing } = await supabase
      .from('brand_identity')
      .select('id')
      .eq('launch_id', launchId)
      .maybeSingle()
    if (existing) {
      await supabase
        .from('brand_identity')
        .upsert(
          { launch_id: launchId, logo_url: url, updated_at: new Date().toISOString() },
          { onConflict: 'launch_id' },
        )
    } else {
      await supabase.from('brand_identity').insert({ launch_id: launchId, logo_url: url })
    }

    return { url }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[saveLogoSvg] excepción', msg)
    return { url: null, error: msg }
  }
}

/** Persiste manualmente la `logo_url` en `brand_identity` (sin subir archivo). */
export async function setLogoForLaunch(
  launchId: string,
  logoUrl: string
): Promise<{ success: boolean; error?: string }> {
  try {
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

    const { data: existing } = await supabase
      .from('brand_identity')
      .select('id')
      .eq('launch_id', launchId)
      .maybeSingle()

    if (existing) {
      const { error } = await supabase
        .from('brand_identity')
        .update({ logo_url: logoUrl, updated_at: new Date().toISOString() })
        .eq('launch_id', launchId)
      if (error) return { success: false, error: error.message }
    } else {
      const { error } = await supabase
        .from('brand_identity')
        .insert({ launch_id: launchId, logo_url: logoUrl })
      if (error) return { success: false, error: error.message }
    }
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}
