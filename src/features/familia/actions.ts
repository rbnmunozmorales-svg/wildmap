'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { MiFicha } from './tipos'

/** Vacío es null. Un dato que no está no se guarda como cadena vacía. */
const t = (v: string) => (v.trim() === '' ? null : v.trim())

/**
 * El enlace al perfil, tal cual, pero comprobado.
 *
 * Se guarda la URL COMPLETA y no el usuario porque el botón de la
 * tarjeta tiene que abrir el perfil directamente. Reconstruirla a
 * partir del nombre fallaba con los canales de YouTube que no usan
 * arroba, y mandaba a la gente a una página que no existe.
 *
 * Solo se acepta el dominio que toca: así un enlace pegado por error
 * no acaba siendo un botón de la Familia Salvaje que lleva a
 * cualquier sitio.
 */
function enlace(v: string, dominios: string[]): string | null {
  const s = v.trim()
  if (!s) return null
  const conEsquema = /^https?:\/\//i.test(s) ? s : `https://${s.replace(/^\/+/, '')}`
  try {
    const u = new URL(conEsquema)
    const host = u.hostname.replace(/^www\./i, '').toLowerCase()
    if (!dominios.some((d) => host === d || host.endsWith(`.${d}`))) return null
    return u.toString()
  } catch {
    return null
  }
}

const numero = (v: string, min: number, max: number) => {
  const n = parseInt(v, 10)
  return Number.isInteger(n) && n >= min && n <= max ? n : null
}

export async function guardarMiFicha(
  f: MiFicha,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  if (!f.nombre.trim()) {
    return { ok: false, error: 'Pon tu nombre, que es lo que verá el resto' }
  }

  const ig = enlace(f.instagram, ['instagram.com'])
  if (f.instagram.trim() && !ig) {
    return { ok: false, error: 'El enlace de Instagram no es válido' }
  }
  const yt = enlace(f.youtube, ['youtube.com', 'youtu.be'])
  if (f.youtube.trim() && !yt) {
    return { ok: false, error: 'El enlace de YouTube no es válido' }
  }

  const telefono = t(f.telefono)

  const { error } = await supabase.from('fichas_salvajes').upsert({
    id: user.id,
    nombre: t(f.nombre),
    foto_url: t(f.foto_url),
    ciudad: t(f.ciudad),
    instagram: ig,
    youtube: yt,
    telefono,
    cumple_dia: numero(f.cumple_dia, 1, 31),
    cumple_mes: numero(f.cumple_mes, 1, 12),
    frase_favorita: t(f.frase_favorita),
    cambio: t(f.cambio),
    // Ya no hay interruptores en pantalla, así que el que decide es
    // el propio dato: si escribes tu teléfono, se comparte; si lo
    // dejas vacío, no hay nada que compartir. Un campo, una regla.
    mostrar_telefono: telefono != null,
    mostrar_cumple: true,
    visible: true,
    updated_at: new Date().toISOString(),
  })

  if (error) return { ok: false, error: error.message }

  revalidatePath('/familia')
  revalidatePath('/familia/mi-ficha')
  return { ok: true }
}

/**
 * Apunta los números de hoy.
 *
 * Va con upsert sobre (persona, fecha): meterlos dos veces el mismo
 * día corrige el punto en vez de crear dos pegados que ensucian la
 * línea.
 */
export async function apuntarNumeros(
  seguidoresIg: string,
  suscriptoresYt: string,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const entero = (v: string) => {
    const s = v.trim().replace(/[.\s]/g, '')
    if (!s) return null
    const n = parseInt(s, 10)
    return Number.isInteger(n) && n >= 0 ? n : undefined
  }

  const ig = entero(seguidoresIg)
  const yt = entero(suscriptoresYt)
  if (ig === undefined || yt === undefined) {
    return { ok: false, error: 'Pon solo números' }
  }
  if (ig === null && yt === null) {
    return { ok: false, error: 'Escribe al menos uno de los dos' }
  }

  // La fecha la pone el servidor. Si la mandase el navegador, un reloj
  // mal puesto dejaría un punto en el futuro y torcería la curva de
  // esa persona para siempre.
  const hoy = new Date().toISOString().slice(0, 10)

  const { error } = await supabase.from('metricas_salvajes').upsert(
    {
      salvaje_id: user.id,
      fecha: hoy,
      seguidores_ig: ig,
      suscriptores_yt: yt,
    },
    { onConflict: 'salvaje_id,fecha' },
  )
  if (error) return { ok: false, error: error.message }

  revalidatePath('/familia')
  revalidatePath('/familia/mi-ficha')
  return { ok: true }
}
