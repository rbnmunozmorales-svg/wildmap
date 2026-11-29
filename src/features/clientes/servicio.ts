'use server'

import { createClient } from '@/lib/supabase/server'
import {
  SEMANAS_DEL_PROGRAMA,
  UMBRAL_SEGUNDO_PAGO,
  type Cliente,
  type ClienteVivo,
} from './tipos'

const DIA = 86_400_000

/**
 * TUS CLIENTES, con lo que se sabe de ellos aunque no lo hayas escrito.
 *
 * La ficha la rellenas tú, pero su facturación y su última entrada
 * salen solas de su cuenta. Eso es lo que convierte una lista en un
 * aviso: cuando alguien cruza los 10.000€ y el segundo pago sigue
 * pendiente, la fila lo dice sin que tengas que acordarte de mirar.
 */
export async function misClientes(): Promise<ClienteVivo[]> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('clientes')
    .select('*')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })
  const filas = (data ?? []) as Cliente[]
  if (!filas.length) return []

  const cuentas = filas.map((c) => c.usuario_id).filter(Boolean) as string[]

  // Lo que llevan facturado, de lo que ellos mismos meten al cerrar
  // cada lanzamiento.
  const facturacion = new Map<string, number>()
  const lanzamientos = new Map<string, number>()
  if (cuentas.length) {
    const { data: res } = await supabase
      .from('launch_results')
      .select('owner_id, facturacion')
      .in('owner_id', cuentas)
    for (const r of (res ?? []) as { owner_id: string; facturacion: number | null }[]) {
      lanzamientos.set(r.owner_id, (lanzamientos.get(r.owner_id) ?? 0) + 1)
      if (r.facturacion == null) continue
      facturacion.set(r.owner_id, (facturacion.get(r.owner_id) ?? 0) + Number(r.facturacion))
    }
  }

  const entradas = await ultimasEntradas(cuentas)
  const hoy = Date.now()

  const vivos = filas.map((c) => {
    const facturado = c.usuario_id ? (facturacion.get(c.usuario_id) ?? null) : null

    let semana: number | null = null
    let fin: string | null = null
    if (c.inicio) {
      const arranque = new Date(c.inicio + 'T00:00:00').getTime()
      semana = Math.max(1, Math.floor((hoy - arranque) / (DIA * 7)) + 1)
      fin = new Date(arranque + DIA * 7 * SEMANAS_DEL_PROGRAMA)
        .toISOString()
        .slice(0, 10)
    }

    const ultima = c.usuario_id ? entradas.get(c.usuario_id) : undefined
    const diasSinEntrar = ultima ? Math.floor((hoy - ultima) / DIA) : null

    return {
      ...c,
      facturado,
      lanzamientos: c.usuario_id ? (lanzamientos.get(c.usuario_id) ?? 0) : 0,
      diasSinEntrar,
      semana,
      fin,
      tocaCobrar:
        !c.fecha_pago_2 && facturado != null && facturado >= UMBRAL_SEGUNDO_PAGO,
    }
  })

  /**
   * ARRIBA QUIEN ACABA DE ENTRAR.
   *
   * Antes mandaba la fecha de alta, que después de la primera semana ya
   * no dice nada de nadie. La última entrada sí: arriba quien está
   * dentro esta semana, y al final quien no ha entrado nunca, que es
   * justo a quien hay que escribirle.
   *
   * Entre los que nunca han entrado, el más reciente primero: ese
   * todavía está a tiempo de arrancar bien.
   */
  return vivos.sort((a, b) => {
    const ea = a.usuario_id ? (entradas.get(a.usuario_id) ?? 0) : 0
    const eb = b.usuario_id ? (entradas.get(b.usuario_id) ?? 0) : 0
    if (ea !== eb) return eb - ea
    return (b.created_at ?? '').localeCompare(a.created_at ?? '')
  })
}

/**
 * La última vez que entró cada uno.
 *
 * Va contra la API de administración porque `last_sign_in_at` vive en
 * el esquema de autenticación y desde el cliente no se ve.
 */
async function ultimasEntradas(ids: string[]): Promise<Map<string, number>> {
  const salida = new Map<string, number>()
  if (!ids.length) return salida

  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return salida

  try {
    const r = await fetch(`${base}/auth/v1/admin/users?per_page=200`, {
      headers: { apikey: clave, Authorization: `Bearer ${clave}` },
      cache: 'no-store',
    })
    if (!r.ok) return salida
    const datos = (await r.json()) as {
      users?: { id: string; last_sign_in_at: string | null }[]
    }
    for (const u of datos.users ?? []) {
      if (ids.includes(u.id) && u.last_sign_in_at) {
        salida.set(u.id, new Date(u.last_sign_in_at).getTime())
      }
    }
  } catch (e) {
    console.error(`[clientes] no se pudieron leer las entradas: ${String(e)}`)
  }
  return salida
}
