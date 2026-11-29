'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { ESTILOS, PAREJAS, POR_DEFECTO, colorFinal, type Elecciones } from './branding'

/** Lo que ha elegido, o lo de partida si todavía no ha elegido nada. */
export async function miBranding(): Promise<Elecciones> {
  const launch = await getActiveLaunchServer()
  if (!launch) return POR_DEFECTO
  const supabase = await createClient()
  const { data } = await supabase
    .from('brand_identity')
    .select('colors, fonts, elecciones')
    .eq('launch_id', launch.id)
    .maybeSingle()

  const colores = (data?.colors ?? {}) as Record<string, string>
  const fuentes = (data?.fonts ?? {}) as Record<string, string>
  const el = (data?.elecciones ?? {}) as Partial<Elecciones>

  return {
    estilo: (el.estilo as string) ?? POR_DEFECTO.estilo,
    fuente: fuentes.primary || POR_DEFECTO.fuente,
    // Sin segunda guardada, la del texto es la misma: así siguen
    // funcionando las marcas de antes de que hubiera parejas.
    fuenteTexto: fuentes.secondary || fuentes.primary || POR_DEFECTO.fuenteTexto,
    // El color fuerte vive en `elecciones`. En `colors.primary` está el
    // ya suavizado, que es el que pinta la web. Si todavía no había
    // elegido intensidad, los dos son el mismo.
    principal: (el.principal as string) || colores.primary || POR_DEFECTO.principal,
    fondo: colores.secondary || POR_DEFECTO.fondo,
    intensidad: typeof el.intensidad === 'number' ? el.intensidad : 1,
    pantone: typeof el.pantone === 'string' ? el.pantone : '',
  }
}

/**
 * GUARDA SUS TRES DECISIONES.
 *
 * Se escriben en `colors` y `fonts`, que es de donde ya bebe su
 * página. Así no hay dos sitios con el color de su marca: hay uno,
 * y esta pantalla es la que lo escribe.
 */
export async function guardarBranding(e: Elecciones) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
  const supabase = await createClient()

  if (!ESTILOS.some((x) => x.id === e.estilo)) return { ok: false, error: 'Ese estilo no existe' }
  if (!PAREJAS.some((p) => p.titulos === e.fuente && p.texto === e.fuenteTexto)) {
    return { ok: false, error: 'Esa pareja de tipografías no existe' }
  }
  for (const c of [e.principal, e.fondo]) {
    if (!/^#[0-9a-fA-F]{6}$/.test(c)) return { ok: false, error: 'Ese color no es válido' }
  }
  const intensidad = Math.min(1, Math.max(0.25, Number(e.intensidad) || 1))
  const pintado = colorFinal({ ...e, intensidad })

  const { error } = await supabase.from('brand_identity').upsert(
    {
      launch_id: launch.id,
      colors: { primary: pintado, secondary: e.fondo },
      fonts: { primary: e.fuente, secondary: e.fuenteTexto },
      elecciones: {
        estilo: e.estilo,
        principal: e.principal,
        intensidad,
        pantone: (e.pantone ?? '').trim().slice(0, 40),
      },
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'launch_id' },
  )
  if (error) return { ok: false, error: error.message }

  // Todo lo que lleva su cara. Si no se refresca aquí, guarda y no ve
  // el cambio hasta que caduque la caché, que es exactamente la forma
  // de que crea que el botón no hace nada.
  for (const ruta of [
    '/marca/branding',
    '/landing/captacion',
    '/mi-lanzamiento/captacion',
    '/presentacion',
    '/vista-previa',
  ]) {
    revalidatePath(ruta)
  }
  revalidatePath('/[slug]', 'page')
  return { ok: true }
}

/**
 * TU HISTORIA Y TU MARCA INTERNA.
 *
 * Las dos se guardan campo a campo, según se sale de cada caja. Nadie
 * pierde media hora de escritura por cerrar una pestaña, que es lo que
 * pasa con un botón de guardar al final.
 *
 * Viven en `brand_identity` y no en una tabla propia porque son de la
 * marca del lanzamiento y ya hay una fila para eso.
 */
async function leerCampo(campo: 'historia' | 'interna'): Promise<Record<string, string>> {
  const launch = await getActiveLaunchServer()
  if (!launch) return {}
  const supabase = await createClient()
  const { data } = await supabase
    .from('brand_identity')
    .select(campo)
    .eq('launch_id', launch.id)
    .maybeSingle()
  const valor = (data as Record<string, unknown> | null)?.[campo]
  return (valor as Record<string, string> | null) ?? {}
}

async function guardarCampo(
  campo: 'historia' | 'interna',
  clave: string,
  texto: string,
) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
  if (!/^[a-z_]{2,24}$/.test(clave)) return { ok: false, error: 'Ese campo no existe' }

  const supabase = await createClient()
  const previo = await leerCampo(campo)
  const { error } = await supabase.from('brand_identity').upsert(
    {
      launch_id: launch.id,
      [campo]: { ...previo, [clave]: texto.slice(0, 4000) },
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'launch_id' },
  )
  if (error) return { ok: false, error: error.message }
  revalidatePath('/marca/historia')
  revalidatePath('/marca/interna')
  return { ok: true }
}

export async function miHistoria() {
  return leerCampo('historia')
}

export async function guardarHistoria(clave: string, texto: string) {
  return guardarCampo('historia', clave, texto)
}

export async function miMarcaInterna() {
  return leerCampo('interna')
}

export async function guardarMarcaInterna(clave: string, texto: string) {
  return guardarCampo('interna', clave, texto)
}

/**
 * SU FRECUENCIA DE PUBLICACIÓN.
 *
 * Vive en `brand_identity` y no en el lanzamiento: publicar tres veces
 * por semana es una decisión de marca, y sigue en pie el mes que no
 * está lanzando nada.
 */
export async function miSistemaContenido(): Promise<{ instagram: number[]; youtube: number[] }> {
  const launch = await getActiveLaunchServer()
  if (!launch) return { instagram: [], youtube: [] }
  const supabase = await createClient()
  const { data } = await supabase
    .from('brand_identity')
    .select('contenido')
    .eq('launch_id', launch.id)
    .maybeSingle()
  const c = (data?.contenido ?? {}) as { instagram?: number[]; youtube?: number[] }
  return {
    instagram: Array.isArray(c.instagram) ? c.instagram : [],
    youtube: Array.isArray(c.youtube) ? c.youtube : [],
  }
}

export async function guardarSistemaContenido(s: {
  instagram: number[]
  youtube: number[]
}) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }

  // Días de 0 a 6, sin repetidos y ordenados. Lo que llegue fuera de
  // ahí se cae: es la única forma de que la semana no se dibuje rota.
  const limpiar = (d: unknown) =>
    [...new Set((Array.isArray(d) ? d : []).map(Number))]
      .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
      .sort((a, b) => a - b)

  const supabase = await createClient()
  const { error } = await supabase.from('brand_identity').upsert(
    {
      launch_id: launch.id,
      contenido: { instagram: limpiar(s.instagram), youtube: limpiar(s.youtube) },
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'launch_id' },
  )
  if (error) return { ok: false, error: error.message }
  revalidatePath('/marca/contenido')
  return { ok: true }
}
