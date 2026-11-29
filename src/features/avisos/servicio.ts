import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { soyAdmin } from '@/lib/supabase/admin'

export interface Aviso {
  id: string
  /** La línea que se lee de un vistazo, con la campana cerrada. */
  texto: string
  /** La duda entera, tal y como la escribió. */
  completo: string
  /** Quién la escribió. Null cuando el aviso es para su propio autor. */
  quien: string | null
  /** En qué módulo la dejó. */
  bloque: number | null
  cuando: string
  /**
   * A dónde lleva al pulsarlo, o null si no lleva a ningún sitio.
   *
   * Antes esto era siempre `/camino`, también para Rubén. Y en su
   * camino no está la duda de nadie: la duda vive en el camino de
   * quien la escribió. Pulsar no hacía nada, o peor, lo sacaba de la
   * pantalla en la que estaba para dejarlo donde no había nada que
   * leer. Para él no hay destino: la duda se lee y se contesta aquí.
   */
  ruta: string | null
  /** Solo el administrador puede darlas por contestadas. */
  duda: boolean
}

/**
 * EL NOMBRE DE QUIEN PREGUNTA.
 *
 * Mismo camino que usa Tus clientes para saber cuándo entró cada uno:
 * lo que la sesión no puede leer lo lee el servidor. Si falla, se
 * sigue adelante sin nombre; una campana sin apellido es molesta, una
 * campana que no carga es un cliente sin respuesta.
 */
async function nombresDe(ids: string[]): Promise<Map<string, string>> {
  const salida = new Map<string, string>()
  if (!ids.length) return salida

  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return salida

  try {
    const r = await fetch(
      `${base}/rest/v1/profiles?select=id,full_name&id=in.(${ids.join(',')})`,
      { headers: { apikey: clave, Authorization: `Bearer ${clave}` }, cache: 'no-store' },
    )
    if (!r.ok) return salida
    for (const p of (await r.json()) as { id: string; full_name: string | null }[]) {
      if (p.full_name) salida.set(p.id, p.full_name)
    }
  } catch (e) {
    console.error(`[avisos] no se pudieron leer los nombres: ${String(e)}`)
  }
  return salida
}

/**
 * LO QUE HAY QUE MIRAR AHORA.
 *
 * Para Rubén: las dudas que le han escrito sus salvajes y todavía no
 * ha contestado. Antes solo se veían si entraba en Tu camino, así que
 * una pregunta de un martes podía quedarse sin respuesta hasta el
 * viernes. Ahora se ve desde cualquier pantalla.
 *
 * Para un salvaje: sus dudas ya contestadas, que es lo que él espera
 * saber.
 */
export const getAvisos = cache(async (): Promise<Aviso[]> => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []

  const admin = await soyAdmin()

  const { data, error } = await supabase
    .from('dudas')
    .select('id, texto, bloque, created_at, respondida, owner_id')
    .eq('respondida', false)
    .order('created_at', { ascending: false })
    .limit(20)

  if (error) {
    console.error(`[avisos] no se pudieron leer: ${error.message}`)
    return []
  }

  // Un salvaje solo ve las suyas; Rubén las ve todas.
  const mias = (data ?? []).filter((d) => admin || d.owner_id === user.id)
  if (!mias.length) return []

  // DE QUIÉN ES CADA DUDA.
  //
  // Sin el nombre, la campana dice "Duda del módulo 2" y hay catorce
  // personas que podrían haberla escrito. Una consulta para todas,
  // no una por aviso.
  // Va por la clave de servicio y no por la sesión porque la única
  // política de lectura de `profiles` es "cada uno el suyo", también
  // para Rubén. Esto NO abre nada: es el servidor leyendo un nombre,
  // y solo cuando quien mira ya ha dado positivo en `es_admin()`.
  const nombres = admin
    ? await nombresDe([...new Set(mias.map((d) => d.owner_id as string))])
    : new Map<string, string>()

  return mias.map((d) => {
    const entero = (d.texto as string) ?? ''
    const quien = admin ? (nombres.get(d.owner_id as string) ?? 'Un salvaje') : null
    return {
      id: d.id as string,
      texto: admin
        ? `${quien}, módulo ${d.bloque}`
        : `Tu duda del módulo ${d.bloque} está pendiente de respuesta.`,
      completo: entero,
      quien,
      bloque: (d.bloque as number) ?? null,
      cuando: d.created_at as string,
      // Él la contesta aquí mismo; ella la lee en su camino.
      ruta: admin ? null : '/camino',
      duda: true,
    }
  })
})
