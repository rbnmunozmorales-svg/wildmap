/**
 * LA ETIQUETA «cliente intensivo» EN SYSTEME.
 *
 * Rubén (27 dic 2026): la etiqueta se pone cuando la persona ha pagado y
 * se le ha enviado la bienvenida, nunca antes. Las newsletters de venta del
 * Intensivo excluyen esa etiqueta: así quien ya compró deja de recibirlas.
 *
 *   · Busca el contacto por su correo; si no existe, lo crea.
 *   · Si ya tiene la etiqueta, no hace nada: el mismo aviso de Whop puede
 *     llegar dos veces y no pasa nada.
 *   · NUNCA lanza un error: si Systeme falla o tarda, se apunta en el
 *     registro y el alta (acceso y bienvenida) sigue igual.
 */
const API = 'https://api.systeme.io/api'
/** «cliente intensivo» en Systeme */
export const ETIQUETA_CLIENTE_INTENSIVO = 2352485
const ESPERA_MS = 8000

type Contacto = { id: number; email?: string; tags?: { id: number }[] }

async function llamar(clave: string, ruta: string, metodo = 'GET', cuerpo?: unknown): Promise<Response> {
  return fetch(`${API}${ruta}`, {
    method: metodo,
    headers: {
      'X-API-Key': clave,
      Accept: 'application/json',
      ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
    },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(ESPERA_MS),
  })
}

async function contactoDe(clave: string, email: string): Promise<Contacto> {
  const r = await llamar(clave, `/contacts?email=${encodeURIComponent(email)}`)
  if (!r.ok) throw new Error(`buscar contacto: ${r.status}`)
  const j = (await r.json()) as { items?: Contacto[] }
  const suyo = (j.items ?? []).find((x) => (x.email ?? '').toLowerCase() === email)
  if (suyo) return suyo
  const n = await llamar(clave, '/contacts', 'POST', { email })
  if (!n.ok) throw new Error(`crear contacto: ${n.status}`)
  return (await n.json()) as Contacto
}

export async function etiquetarClienteIntensivo(
  emailCrudo: string,
): Promise<{ ok: true; yaLaTenia: boolean } | { ok: false; error: string }> {
  const clave = process.env.SYSTEME_API_KEY
  const email = emailCrudo.trim().toLowerCase()
  if (!clave) {
    console.error('[systeme] falta SYSTEME_API_KEY: no se ha puesto la etiqueta de cliente')
    return { ok: false, error: 'sin_clave' }
  }
  try {
    const c = await contactoDe(clave, email)
    if ((c.tags ?? []).some((t) => t.id === ETIQUETA_CLIENTE_INTENSIVO)) return { ok: true, yaLaTenia: true }
    const r = await llamar(clave, `/contacts/${c.id}/tags`, 'POST', { tagId: ETIQUETA_CLIENTE_INTENSIVO })
    // 422: ya la tenía (dos avisos a la vez). Para nosotros, hecho.
    if (r.status === 422) return { ok: true, yaLaTenia: true }
    if (!r.ok) throw new Error(`poner etiqueta: ${r.status}`)
    return { ok: true, yaLaTenia: false }
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e)
    console.error(`[systeme] no se ha podido poner la etiqueta de cliente: ${error}`)
    return { ok: false, error }
  }
}
