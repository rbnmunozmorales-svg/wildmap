/**
 * EL VIGÍA.
 *
 * El 29 de noviembre de 2026 WildMap estuvo horas caído y Rubén se
 * enteró porque una clienta se lo dijo por WhatsApp. Supabase había
 * cortado el servicio por pasarse de cuota y nadie lo supo.
 *
 * Esto llama a las tres puertas de las que depende la plataforma y
 * avisa por correo en cuanto una no abre. El correo sale por Resend,
 * que es un camino distinto al de la base de datos, así que el aviso
 * llega incluso cuando lo caído es la base de datos.
 *
 * Es el sereno que da la vuelta a la manzana y prueba las cerraduras.
 */
import { getSupabaseUrl, getSupabaseAnonKey } from '@/lib/supabase/env'

export interface Puerta {
  nombre: string
  ok: boolean
  estado: number | null
  detalle?: string
}

async function llamar(nombre: string, url: string, cabeceras: Record<string, string>): Promise<Puerta> {
  try {
    const r = await fetch(url, { headers: cabeceras, cache: 'no-store', signal: AbortSignal.timeout(12_000) })
    // 400 y 404 significan "el servicio contesta", que es lo que miramos.
    // Lo grave es 402 (cortado por cuota), 5xx y no contestar.
    const ok = r.status < 500 && r.status !== 402 && r.status !== 403
    return { nombre, ok, estado: r.status, detalle: ok ? undefined : (await r.text()).slice(0, 200) }
  } catch (e) {
    return { nombre, ok: false, estado: null, detalle: String(e).slice(0, 200) }
  }
}

export async function comprobarTodo(): Promise<Puerta[]> {
  const base = getSupabaseUrl()
  const clave = getSupabaseAnonKey()
  const h = { apikey: clave, Authorization: `Bearer ${clave}` }
  return Promise.all([
    llamar('Base de datos', `${base}/rest/v1/profiles?select=id&limit=1`, h),
    llamar('Acceso de clientes', `${base}/auth/v1/health`, h),
    llamar('Archivos e imágenes', `${base}/storage/v1/bucket`, h),
    llamar('La propia web', 'https://wildmap.es/login', {}),
  ])
}
