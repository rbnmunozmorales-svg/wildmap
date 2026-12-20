'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { admitir, reenviarLlave } from '@/features/admision/acciones'
import { mandarLlave } from '@/features/admision/llave'
import { misClientes } from './servicio'
import type { Cliente } from './tipos'

type Campos = Partial<Omit<Cliente, 'id' | 'created_at' | 'usuario_id'>>

export async function guardarCliente(id: string | null, campos: Campos) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Sin sesión' }

  const limpio: Record<string, unknown> = { ...campos }
  if (typeof limpio.email === 'string') limpio.email = limpio.email.trim().toLowerCase()
  for (const k of Object.keys(limpio)) {
    if (limpio[k] === '') limpio[k] = null
  }

  if (id) {
    const { error } = await supabase
      .from('clientes')
      .update({ ...limpio, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('owner_id', user.id)
    if (error) return { ok: false, error: error.message }
  } else {
    if (!limpio.nombre || !limpio.email) {
      return { ok: false, error: 'Hace falta el nombre y el correo' }
    }
    const { error } = await supabase
      .from('clientes')
      .insert({ ...limpio, owner_id: user.id })
    if (error) {
      const repetido = /duplicate key|unique/i.test(error.message)
      return {
        ok: false,
        error: repetido ? 'Ya tienes a alguien con ese correo' : error.message,
      }
    }
  }

  revalidatePath('/clientes')
  return { ok: true }
}

export async function borrarCliente(id: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Sin sesión' }

  const { error } = await supabase
    .from('clientes')
    .delete()
    .eq('id', id)
    .eq('owner_id', user.id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/clientes')
  return { ok: true }
}

/**
 * DARLE LA LLAVE, CUANDO TÚ DECIDAS.
 *
 * Le crea la cuenta, le prepara su camino y le manda su correo de
 * admisión. Es exactamente lo que hace el panel de Admisión, pero
 * disparado desde su ficha, para que el pago y el acceso vivan en el
 * mismo sitio y no en dos pantallas distintas.
 *
 * Al volver guarda su identificador en la ficha: eso es lo que ata
 * lo que has escrito tú con lo que hace él dentro.
 */
/**
 * LA LLAVE, OTRA VEZ, A TODOS LOS QUE NO HAN ENTRADO.
 *
 * Diecisiete personas admitidas y trece que nunca llegaron a entrar,
 * porque el enlace de aquellos correos apuntaba a un dominio que no era
 * el nuestro. Reenviar una por una son trece clics y acordarse de
 * quiénes eran; esto lo hace de una vez y dice a cuántas ha llegado.
 *
 * Solo a quien TIENE cuenta y NO ha entrado nunca. A quien ya entró no
 * se le molesta, y a quien no tiene cuenta hay que admitirlo, que no es
 * lo mismo.
 */
export async function reenviarALosQueFaltan(): Promise<{
  ok: boolean
  enviadas?: number
  fallos?: string[]
  error?: string
}> {
  const lista = await misClientes()
  const faltan = lista.filter((c) => c.usuario_id && c.diasSinEntrar === null)
  if (!faltan.length) return { ok: true, enviadas: 0, fallos: [] }

  let enviadas = 0
  const fallos: string[] = []
  for (const c of faltan) {
    const intensivo = /intensivo/i.test(c.producto ?? '')
    const r = await mandarLlave(
      'recovery',
      c.email,
      c.nombre,
      intensivo ? 'Tu acceso al Intensivo Salvaje' : 'Tu acceso a WildMap',
      { programa: intensivo ? 'intensivo' : undefined },
    )
    if (r.ok) enviadas++
    else fallos.push(c.nombre)
  }

  revalidatePath('/clientes')
  return { ok: true, enviadas, fallos }
}

export async function enviarAdmision(id: string, programa?: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Sin sesión' }

  const { data: cliente } = await supabase
    .from('clientes')
    .select('nombre, email, usuario_id, producto')
    .eq('id', id)
    .eq('owner_id', user.id)
    .maybeSingle()
  if (!cliente) return { ok: false, error: 'No encuentro esa ficha' }
  if (cliente.usuario_id) return { ok: false, error: 'Ya tiene acceso' }

  const r = await admitir(cliente.nombre, cliente.email, programa)
  if (!r.ok) return r

  // Su cuenta ya existe: la buscamos por correo para dejarla atada.
  const cuenta = await buscarCuenta(cliente.email)
  await supabase
    .from('clientes')
    .update({
      estado: 'admitido',
      usuario_id: cuenta,
      // El programa elegido queda también en la ficha: de ahí lo deduce la
      // puerta si el perfil aún no lo tiene (migración sin aplicar).
      // (sin pisar un 11.100K: ese dato es de lo que compró)
      ...(programa === 'intensivo' && cliente.producto !== '11.100K'
        ? { producto: 'Intensivo Salvaje' }
        : {}),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('owner_id', user.id)

  revalidatePath('/clientes')
  return { ok: true }
}

async function buscarCuenta(email: string): Promise<string | null> {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return null
  try {
    const r = await fetch(
      `${base}/auth/v1/admin/users?per_page=200`,
      { headers: { apikey: clave, Authorization: `Bearer ${clave}` }, cache: 'no-store' },
    )
    if (!r.ok) return null
    const datos = (await r.json()) as { users?: { id: string; email?: string }[] }
    const buscado = email.trim().toLowerCase()
    return datos.users?.find((u) => u.email?.toLowerCase() === buscado)?.id ?? null
  } catch {
    return null
  }
}

/** Ata una ficha con una cuenta que ya existía, para los de antes. */
export async function atarCuenta(id: string, email: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Sin sesión' }

  const cuenta = await buscarCuenta(email)
  if (!cuenta) return { ok: false, error: 'No hay ninguna cuenta con ese correo' }

  const { error } = await supabase
    .from('clientes')
    .update({ usuario_id: cuenta, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('owner_id', user.id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/clientes')
  return { ok: true }
}

/**
 * VOLVER A MANDARLE SU LLAVE.
 *
 * Para quien no encuentra el correo, lo dejó caducar o simplemente
 * quiere entrar otra vez desde cero. No crea nada nuevo: es la misma
 * cuenta y el mismo sitio donde elige contraseña.
 */
export async function reenviarLlaveCliente(id: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Sin sesión' }

  const { data: cliente } = await supabase
    .from('clientes')
    .select('nombre, email, usuario_id, producto')
    .eq('id', id)
    .eq('owner_id', user.id)
    .maybeSingle()
  if (!cliente) return { ok: false, error: 'No encuentro esa ficha' }
  if (!cliente.usuario_id) {
    return { ok: false, error: 'Todavía no tiene cuenta. Usa "Enviar admisión".' }
  }

  return reenviarLlave(cliente.nombre, cliente.email, cliente.producto)
}
