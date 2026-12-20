/**
 * AVISOS PENDIENTES (tabla `whop_avisos`).
 *
 * Una compra del Intensivo que no se pudo completar no se pierde: el
 * aviso entero se guarda aquí y se reintenta después. Si la tabla aún
 * no existe, quien llama responde con error y Whop lo reintenta él
 * (hasta unos 3 días): tampoco se pierde.
 */
function conexion() {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return null
  return {
    base,
    cab: { apikey: clave, Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
  }
}

/** Guarda (o actualiza) el aviso como pendiente. true si quedó guardado. */
export async function guardarPendiente(pago: string, motivo: string, cuerpo: unknown): Promise<boolean> {
  const c = conexion()
  if (!c) return false
  try {
    const r = await fetch(`${c.base}/rest/v1/whop_avisos?on_conflict=pago`, {
      method: 'POST',
      headers: { ...c.cab, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        pago,
        estado: 'pendiente',
        motivo,
        cuerpo,
        actualizado_en: new Date().toISOString(),
      }),
    })
    if (!r.ok) console.error(`[whop] no se pudo guardar el pendiente ${pago}: ${r.status} ${await r.text()}`)
    return r.ok
  } catch (e) {
    console.error(`[whop] no se pudo guardar el pendiente ${pago}`, e)
    return false
  }
}

/** Si ese pago estaba pendiente, queda hecho (o descartado). Sin tabla o sin fila, no pasa nada. */
export async function marcarHecho(pago: string, estado: 'hecho' | 'descartado' = 'hecho', motivo: string | null = null) {
  const c = conexion()
  if (!c) return
  try {
    await fetch(`${c.base}/rest/v1/whop_avisos?pago=eq.${encodeURIComponent(pago)}&estado=eq.pendiente`, {
      method: 'PATCH',
      headers: c.cab,
      body: JSON.stringify({ estado, motivo, actualizado_en: new Date().toISOString() }),
    })
  } catch {}
}

export interface Pendiente {
  pago: string
  motivo: string | null
  cuerpo: unknown
  intentos: number
}

export async function leerPendientes(): Promise<Pendiente[] | null> {
  const c = conexion()
  if (!c) return null
  try {
    const r = await fetch(
      `${c.base}/rest/v1/whop_avisos?select=pago,motivo,cuerpo,intentos&estado=eq.pendiente&order=creado_en.asc&limit=50`,
      { headers: c.cab, cache: 'no-store' },
    )
    return r.ok ? ((await r.json()) as Pendiente[]) : null
  } catch {
    return null
  }
}

export async function anotarIntento(pago: string, intentos: number, motivo: string) {
  const c = conexion()
  if (!c) return
  try {
    await fetch(`${c.base}/rest/v1/whop_avisos?pago=eq.${encodeURIComponent(pago)}`, {
      method: 'PATCH',
      headers: c.cab,
      body: JSON.stringify({ intentos, motivo, actualizado_en: new Date().toISOString() }),
    })
  } catch {}
}
