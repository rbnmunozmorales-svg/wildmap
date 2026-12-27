import { normalizarPrograma } from '@/features/intensivo/programa'
import { generarLlave } from '@/features/admision/llave'
import { sendViaResend } from '@/features/email/services/emailSender'
import { ASUNTO_BIENVENIDA, correoBienvenidaCompra } from './correo'
import { patronCorreo } from '@/features/acceso/patron-correo'
import { etiquetarClienteIntensivo } from '@/features/systeme/etiqueta'

/**
 * ALTA AUTOMÁTICA DE QUIEN COMPRA EL INTENSIVO EN WHOP.
 *
 * Con el correo del comprador deja hecho, sin que Rubén toque nada:
 *   1. su cuenta (se crea con la clave de servicio: no depende de que
 *      las altas públicas estén abiertas), o la que ya tenía;
 *   2. su perfil con programa 'intensivo' (a quien ya es 11.10K o
 *      11.100K NO se le baja: sigue viendo lo suyo y también el Intensivo);
 *   3. su ficha en «Tus clientes», atada a su cuenta;
 *   4. su correo de bienvenida con un enlace que entra sin contraseña,
 *      uno por compra (queda anotado en las notas de su ficha);
 *   5. con la bienvenida ya enviada, su etiqueta «cliente intensivo» en
 *      Systeme, que la saca de los correos de venta (si Systeme falla, el
 *      alta sigue: se apunta en el registro).
 *
 * Todo es repetible: si Whop manda el mismo aviso dos veces (lo hace,
 * «al menos una vez»), el segundo encuentra todo hecho y no duplica nada.
 */
export interface Compra {
  pago: string
  email: string
  nombre: string
  importe: number | null
  moneda: string | null
  fecha: string
  /** Por dónde pagó. Sin decirlo, Whop. 'transferencia' = alta manual desde /admision. */
  origen?: 'whop' | 'transferencia'
}

export type ResultadoAlta =
  | { ok: true; usuario: string; cuentaNueva: boolean; fichaNueva: boolean; correo: boolean; etiqueta: boolean }
  | { ok: false; error: string; revisar?: boolean }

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

/** Un caso que no se arregla reintentando: lo tiene que mirar Rubén. */
class Revisar extends Error {}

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
  const p = await c.pedir(`/rest/v1/profiles?select=id&email=ilike.${patronCorreo(compra.email)}&limit=1`)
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

interface Ficha {
  id: string
  usuario_id: string | null
  notas: string | null
}

async function fichasDe(c: Conexion, email: string): Promise<Ficha[]> {
  const g = await c.pedir(`/rest/v1/clientes?select=id,usuario_id,notas&email=ilike.${patronCorreo(email)}`)
  if (!g.ok) throw new Error(`fichas: ${g.status} ${await g.text()}`)
  return (await g.json()) as Ficha[]
}

/** Lo que queda escrito en sus notas de esta compra. «pago pay_…» al final: /acceso lo busca. */
function notaDeCompra(compra: Compra, nueva: boolean) {
  const moneda = compra.moneda ? ` ${compra.moneda.toUpperCase()}` : ''
  const importe = compra.importe !== null ? ` (${compra.importe}${moneda})` : ''
  if (compra.origen === 'transferencia') {
    return `${nueva ? 'Alta manual por transferencia' : 'Compra del Intensivo por transferencia'}${importe} · pago ${compra.pago}`
  }
  return `${nueva ? 'Alta automática por compra' : 'Compra del Intensivo'} en Whop${importe} · pago ${compra.pago}`
}

/** Añade una línea a sus notas, releyéndolas antes para no pisar nada. */
async function anotar(c: Conexion, id: string, linea: string) {
  const g = await c.pedir(`/rest/v1/clientes?select=notas&id=eq.${id}`)
  if (!g.ok) throw new Error(`leer notas: ${g.status}`)
  const notas = ((await g.json()) as { notas: string | null }[])[0]?.notas ?? ''
  if (notas.includes(linea)) return notas
  const nuevas = notas ? `${notas}\n${linea}` : linea
  const u = await c.pedir(`/rest/v1/clientes?id=eq.${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ notas: nuevas, updated_at: new Date().toISOString() }),
  })
  if (!u.ok) throw new Error(`anotar: ${u.status} ${await u.text()}`)
  return nuevas
}

/**
 * Su ficha en «Tus clientes». Si ya tenía una (p. ej. es de 11.10K), se
 * ata a su cuenta si estaba suelta y se le anota esta compra; no se
 * cambia lo que compró antes.
 */
async function fichaDe(c: Conexion, usuario: string, compra: Compra): Promise<{ ficha: Ficha; nueva: boolean }> {
  const fichas = await fichasDe(c, compra.email)
  let suya = fichas.find((f) => f.usuario_id === usuario)
  const suelta = fichas.find((f) => !f.usuario_id)
  if (!suya && suelta) {
    const a = await c.pedir(`/rest/v1/clientes?id=eq.${suelta.id}&usuario_id=is.null`, {
      method: 'PATCH',
      body: JSON.stringify({ usuario_id: usuario, updated_at: new Date().toISOString() }),
    })
    if (!a.ok) throw new Error(`atar ficha: ${a.status} ${await a.text()}`)
    suya = { ...suelta, usuario_id: usuario }
  }
  if (suya) {
    if (!(suya.notas ?? '').includes(`pago ${compra.pago}`)) {
      suya = { ...suya, notas: await anotar(c, suya.id, notaDeCompra(compra, false)) }
    }
    return { ficha: suya, nueva: false }
  }
  // Su correo está en una ficha atada a OTRA cuenta. No se toca, no se
  // duplica y no se le da la bienvenida (entraría y no podría pasar).
  if (fichas[0]) throw new Revisar('su correo está en una ficha atada a otra cuenta')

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
      notas: notaDeCompra(compra, true),
    }),
  })
  // 409: otra entrega del mismo aviso la acaba de crear. Se relee.
  if (r.status !== 409 && !r.ok) throw new Error(`ficha: ${r.status} ${await r.text()}`)
  const creada = (await fichasDe(c, compra.email)).find((f) => f.usuario_id === usuario)
  if (!creada) throw new Error('ficha creada pero no aparece')
  return { ficha: creada, nueva: r.status !== 409 }
}

/** La marca, en sus notas, de que ya recibió la bienvenida. */
const MARCA_BIENVENIDA = '[bienvenida del Intensivo enviada]'

/**
 * Su correo de bienvenida, UNO POR COMPRA (Rubén, 26 dic 2026: quien
 * vuelve a comprar con el mismo correo también tiene que recibirlo; antes
 * salía una vez por persona y la segunda compra de Anha se quedó sin él).
 *   · la marca con el pago en sus notas evita reenviarlo si Whop repite
 *     el mismo aviso;
 *   · la clave de idempotencia de Resend evita el doble envío si dos
 *     entregas del mismo aviso llegan a la vez (24 h).
 * Si falla, el alta devuelve error y Whop reintenta: entonces sale.
 */
async function bienvenida(c: Conexion, usuario: string, ficha: Ficha, compra: Compra): Promise<boolean> {
  const marca = `${MARCA_BIENVENIDA} pago ${compra.pago}`
  if ((ficha.notas ?? '').includes(marca)) return false
  const llave = await generarLlave('magiclink', compra.email, undefined, { next: '/intensivo?desde=acceso' })
  if (!llave.ok || !llave.enlace) throw new Error(`enlace de bienvenida: ${llave.error}`)
  const envio = await sendViaResend({
    to: compra.email,
    subject: ASUNTO_BIENVENIDA,
    html: correoBienvenidaCompra(llave.enlace),
    idempotencyKey: `bienvenida-intensivo/${usuario}/${compra.pago}`,
  })
  if (!envio.success) throw new Error(`correo de bienvenida: ${envio.error}`)
  const fecha = new Date().toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' })
  await anotar(c, ficha.id, `${marca} · ${fecha}`)
  return true
}

export async function darAltaIntensivo(compra: Compra): Promise<ResultadoAlta> {
  const c = conexion()
  if (!c) return { ok: false, error: 'faltan las claves del servidor' }
  try {
    const cuenta = await cuentaDe(c, compra)
    if (!cuenta) return { ok: false, error: 'la cuenta existe pero no la encuentro' }
    await perfilDe(c, cuenta.id, compra)
    const { ficha, nueva } = await fichaDe(c, cuenta.id, compra)
    const correo = await bienvenida(c, cuenta.id, ficha, compra)
    // Solo aquí, con la bienvenida enviada (ahora o en un aviso anterior):
    // nunca antes de pagar. Repetible y sin romper el alta si falla.
    const etiqueta = (await etiquetarClienteIntensivo(compra.email)).ok
    return { ok: true, usuario: cuenta.id, cuentaNueva: cuenta.nueva, fichaNueva: nueva, correo, etiqueta }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e), revisar: e instanceof Revisar }
  }
}
