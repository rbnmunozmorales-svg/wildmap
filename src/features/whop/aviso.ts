import { nombrePropio } from '@/shared/lib/nombre-propio'
/**
 * LEER UN AVISO DE PAGO DE WHOP, SEA CUAL SEA SU VERSIÓN.
 *
 * Whop versiona sus avisos por fecha (p. ej. 2026-12-16-2) y la forma
 * exacta del pago puede cambiar entre versiones. En vez de exigir una
 * forma rígida (y perder una compra por un campo movido), aquí se busca
 * cada dato en los sitios donde puede estar.
 */
export interface PagoLeido {
  tipo: string
  pago: string
  estado: string | null
  /** Ids de producto y plan que trae (prod_…, plan_…). */
  ids: string[]
  email: string
  nombre: string
  importe: number | null
  moneda: string | null
  fecha: string
  miembro: string | null
}

type Obj = Record<string, unknown>
const esObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x)
const texto = (x: unknown) => (typeof x === 'string' ? x.trim() : '')
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** El primer correo que aparezca bajo una clave que diga «email», a cualquier profundidad. */
export function buscarCorreo(x: unknown, hondo = 0): string {
  if (hondo > 5) return ''
  if (Array.isArray(x)) {
    for (const v of x) {
      const e = buscarCorreo(v, hondo + 1)
      if (e) return e
    }
    return ''
  }
  if (!esObj(x)) return ''
  for (const [k, v] of Object.entries(x)) {
    if (/e-?mail/i.test(k) && EMAIL.test(texto(v))) return texto(v).toLowerCase()
  }
  for (const v of Object.values(x)) {
    const e = buscarCorreo(v, hondo + 1)
    if (e) return e
  }
  return ''
}

function numero(x: unknown): number | null {
  const v = esObj(x) ? x.amount : x
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN
  return Number.isFinite(n) ? n : null
}

export function leerPago(cuerpo: unknown): PagoLeido | null {
  if (!esObj(cuerpo)) return null
  const d = cuerpo.data
  if (!esObj(d)) return null
  const pago = texto(d.id)
  if (!pago) return null

  const ids = new Set<string>()
  const anadir = (v: unknown) => texto(v) && ids.add(texto(v))
  anadir(d.product_id)
  anadir(d.variant_id)
  anadir(d.plan_id)
  if (esObj(d.product)) anadir(d.product.id)
  if (esObj(d.plan)) anadir(d.plan.id)
  if (Array.isArray(d.line_items)) {
    for (const li of d.line_items) {
      if (!esObj(li)) continue
      anadir(li.product_id)
      anadir(li.plan_id)
      anadir(li.variant_id)
    }
  }

  const usuario = esObj(d.user) ? d.user : esObj(d.member) ? d.member : {}
  const total = d.total ?? d.final_amount ?? d.amount_charged ?? d.amount
  const fecha = texto(d.paid_at) || texto(d.created_at)

  return {
    tipo: texto(cuerpo.type) || texto(cuerpo.action),
    pago,
    estado: texto(d.status) || null,
    ids: [...ids],
    email: buscarCorreo(d),
    nombre: nombrePropio(texto(usuario.name) || texto(d.customer_name)).slice(0, 120),
    importe: numero(total),
    moneda: (texto(d.currency) || (esObj(total) ? texto(total.currency) : '')).toLowerCase() || null,
    fecha: fecha && !Number.isNaN(Date.parse(fecha)) ? fecha : new Date().toISOString(),
    miembro: texto(d.member_id) || (esObj(d.member) ? texto(d.member.id) : '') || null,
  }
}

/**
 * La forma del aviso, sin datos personales: solo claves y tipos. Para el
 * registro cuando algo no cuadra (p. ej. llega sin correo).
 */
export function forma(x: unknown, hondo = 0): unknown {
  if (hondo > 3) return '…'
  if (Array.isArray(x)) return x.length ? [forma(x[0], hondo + 1)] : []
  if (esObj(x)) return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, forma(v, hondo + 1)]))
  return x === null ? 'null' : typeof x
}

/**
 * Su correo, preguntando a la API de Whop (solo si existe WHOP_API_KEY):
 * primero el pago, luego el miembro. Cada consulta con 2 s de límite,
 * para responder a Whop dentro de sus 5 s.
 */
export async function correoPorApi(pago: string, miembro: string | null): Promise<string> {
  const clave = process.env.WHOP_API_KEY?.trim()
  if (!clave) return ''
  const pedir = async (ruta: string) => {
    try {
      const r = await fetch(`https://api.whop.com/api/v1/${ruta}`, {
        headers: { Authorization: `Bearer ${clave}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(2000),
      })
      return r.ok ? buscarCorreo(await r.json()) : ''
    } catch {
      return ''
    }
  }
  return (
    (await pedir(`payments/${encodeURIComponent(pago)}`)) ||
    (miembro ? await pedir(`members/${encodeURIComponent(miembro)}`) : '')
  )
}
