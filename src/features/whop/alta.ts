import { normalizarPrograma } from '@/features/intensivo/programa'

/**
 * ALTA AUTOMÁTICA DE QUIEN COMPRA EL INTENSIVO EN WHOP.
 *
 * Con el correo del comprador deja hecho, sin que Rubén toque nada:
 *   1. su cuenta (se crea con la clave de servicio: no depende de que
 *      las altas públicas estén abiertas), o la que ya tenía;
 *   2. su perfil con programa 'intensivo' (a quien ya es 11.10K o
 *      11.100K NO se le baja: sigue viendo lo suyo y también el Intensivo);
 *   3. su ficha en «Tus clientes», atada a su cuenta.
 *
 * Todo es repetible: si Whop manda el mismo aviso dos veces (lo hace,
 * «al menos una vez»), el segundo encuentra todo hecho y no duplica nada.
 * No manda ningún correo al cliente.
 */
export interface Compra {
  pago: string
  email: string
  nombre: string
  importe: number | null
  moneda: string | null
  fecha: string
}

export type ResultadoAlta =
  | { ok: true; usuario: string; cuentaNueva: boolean; fichaNueva: boolean }
  | { ok: false; error: string }

function conexion() {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return null
  const cab = { apikey: clave, Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' }
  const pedir = (ruta: string, init: RequestInit = {}) =>
    fetch(`${base}${ruta}`, { ...init, headers: { ...cab, ...(init.headers ?? {}) }, cache: 'no-store' })
  return { pedir }
}
type Conexion = NonNullable<ReturnType<typeof conexion>>

const sinComodines = (s: string) => encodeURIComponent(s.replace(/[%_*,()"]/g, ''))

/** Su cuenta: la crea, o encuentra la que ya existe con ese correo. */
async function cuentaDe(c: Conexion, compra: Compra): Promise<{ id: string; nueva: boolean } | null> {
  const r = await c.pedir('/auth/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify({
      email: compra.email,
      email_confirm: true,
      user_metadata: { full_name: compra.nombre || undefined, programa: 'intensivo' },
    }),
  })
  if (r.ok) return { id: ((await r.json()) as { id: string }).id, nueva: true }
  const texto = await r.text()
  if (!/already|registered|exists/i.test(texto)) throw new Error(`crear cuenta: ${r.status} ${texto}`)

  // Ya existe. Primero por su perfil (rápido); si no lo tiene, por la lista de cuentas.
  const p = await c.pedir(`/rest/v1/profiles?select=id&email=ilike.${sinComodines(compra.email)}&limit=1`)
  if (p.ok) {
    const filas = (await p.json()) as { id: string }[]
    if (filas[0]) return { id: filas[0].id, nueva: false }
  }
  for (let pagina = 1; pagina <= 20; pagina++) {
    const l = await c.pedir(`/auth/v1/admin/users?page=${pagina}&per_page=200`)
    if (!l.ok) throw new Error(`buscar cuenta: ${l.status}`)
    const { users } = (await l.json()) as { users: { id: string; email?: string }[] }
    const suya = users.find((u) => (u.email ?? '').toLowerCase() === compra.email)
    if (suya) return { id: suya.id, nueva: false }
    if (users.length < 200) break
  }
  return null
}

/** Su perfil: se crea si falta; el programa solo se pone si no tenía. */
async function perfilDe(c: Conexion, usuario: string, compra: Compra) {
  const r = await c.pedir('/rest/v1/profiles', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify({
      id: usuario,
      email: compra.email,
      full_name: compra.nombre || null,
      programa: 'intensivo',
    }),
  })
  if (!r.ok) throw new Error(`perfil: ${r.status} ${await r.text()}`)

  const g = await c.pedir(`/rest/v1/profiles?select=programa,full_name&id=eq.${usuario}`)
  const [perfil] = g.ok ? ((await g.json()) as { programa: string | null; full_name: string | null }[]) : []
  const cambios: Record<string, string> = {}
  // Nunca bajar a quien ya es 11.10K o 11.100K.
  if (perfil && !normalizarPrograma(perfil.programa)) cambios.programa = 'intensivo'
  if (perfil && !perfil.full_name?.trim() && compra.nombre) cambios.full_name = compra.nombre
  if (Object.keys(cambios).length) {
    const u = await c.pedir(`/rest/v1/profiles?id=eq.${usuario}`, {
      method: 'PATCH',
      body: JSON.stringify(cambios),
    })
    if (!u.ok) throw new Error(`perfil: ${u.status} ${await u.text()}`)
  }
}

/** De quién es la lista de «Tus clientes»: la de Rubén. */
async function dueno(c: Conexion): Promise<string | null> {
  const fijo = process.env.WILDMAP_DUENO_ID?.trim()
  if (fijo) return fijo
  const r = await c.pedir('/rest/v1/clientes?select=owner_id&order=created_at.asc&limit=1')
  if (!r.ok) return null
  return ((await r.json()) as { owner_id: string }[])[0]?.owner_id ?? null
}

/** Su ficha en «Tus clientes». Si ya tenía (p. ej. es de 11.10K), solo se ata. */
async function fichaDe(c: Conexion, usuario: string, compra: Compra): Promise<boolean> {
  const g = await c.pedir(
    `/rest/v1/clientes?select=id,usuario_id&email=ilike.${sinComodines(compra.email)}`,
  )
  if (!g.ok) throw new Error(`fichas: ${g.status} ${await g.text()}`)
  const fichas = (await g.json()) as { id: string; usuario_id: string | null }[]
  if (fichas.length) {
    const suelta = fichas.find((f) => !f.usuario_id)
    if (suelta && !fichas.some((f) => f.usuario_id === usuario)) {
      await c.pedir(`/rest/v1/clientes?id=eq.${suelta.id}&usuario_id=is.null`, {
        method: 'PATCH',
        body: JSON.stringify({ usuario_id: usuario, updated_at: new Date().toISOString() }),
      })
    }
    return false
  }

  const owner = await dueno(c)
  if (!owner) throw new Error('no sé de quién es la lista de clientes')
  const euros = compra.moneda === 'eur' && compra.importe !== null
  const r = await c.pedir('/rest/v1/clientes', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({
      owner_id: owner,
      nombre: compra.nombre || compra.email.split('@')[0],
      email: compra.email,
      producto: 'Intensivo Salvaje',
      estado: 'admitido',
      usuario_id: usuario,
      importe_1: euros ? compra.importe : null,
      fecha_pago_1: compra.fecha.slice(0, 10),
      notas: `Alta automática por compra en Whop (${compra.pago}${
        compra.importe !== null ? `, ${compra.importe} ${(compra.moneda ?? '').toUpperCase()}` : ''
      }).`,
    }),
  })
  // 409: otra entrega del mismo aviso la acaba de crear. Ya está.
  if (r.status === 409) return false
  if (!r.ok) throw new Error(`ficha: ${r.status} ${await r.text()}`)
  return true
}

export async function darAltaIntensivo(compra: Compra): Promise<ResultadoAlta> {
  const c = conexion()
  if (!c) return { ok: false, error: 'faltan las claves del servidor' }
  try {
    const cuenta = await cuentaDe(c, compra)
    if (!cuenta) return { ok: false, error: 'la cuenta existe pero no la encuentro' }
    await perfilDe(c, cuenta.id, compra)
    const fichaNueva = await fichaDe(c, cuenta.id, compra)
    return { ok: true, usuario: cuenta.id, cuentaNueva: cuenta.nueva, fichaNueva }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}
