import type { SupabaseClient } from '@supabase/supabase-js'
import type { NextResponse } from 'next/server'
import { excepcionDe } from './excepciones'
import { COOKIE_SELLO, crearSello, DURACION_SELLO_S, opcionesSello } from './sello'
import { normalizarPrograma, type Programa } from '@/features/intensivo/programa'
import { patronCorreo } from './patron-correo'

/**
 * ¿PUEDE ENTRAR ESTA CUENTA EN WILDMAP?
 *
 * Hasta el 19 dic 2026 bastaba con tener sesión, y como Google estaba
 * abierto, cualquiera con una cuenta de Google podía crearse una. Desde
 * ahora entra solo quien:
 *   · es administrador (`es_admin()` en la base de datos), o
 *   · tiene una ficha en «Tus clientes» atada a su cuenta, o con su
 *     mismo correo (y entonces se ata sola, para no dejar fuera a quien
 *     se admitió y no quedó atado), o
 *   · está en la lista corta de excepciones.
 *
 * Y de paso dice su programa, que decide qué ve.
 */
export interface Veredicto {
  ok: boolean
  admin: boolean
  programa: Programa | null
  /** La base de datos no respondió: se deja pasar, pero sin sello, para volver a mirar. */
  provisional?: boolean
}

interface FichaMin {
  id: string
  producto: string | null
  usuario_id: string | null
}

function servicio() {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return null
  const cab = { apikey: clave, Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' }
  return {
    async get<T>(ruta: string): Promise<{ datos: T | null; error: string | null }> {
      try {
        const r = await fetch(`${base}/rest/v1/${ruta}`, { headers: cab, cache: 'no-store' })
        if (!r.ok) return { datos: null, error: `${r.status} ${await r.text()}` }
        return { datos: (await r.json()) as T, error: null }
      } catch (e) {
        return { datos: null, error: String(e) }
      }
    },
    async patch(ruta: string, cuerpo: unknown) {
      try {
        await fetch(`${base}/rest/v1/${ruta}`, { method: 'PATCH', headers: cab, body: JSON.stringify(cuerpo) })
      } catch {}
    },
  }
}

/** El programa que se deduce de lo que compró, si su perfil aún no lo dice. */
function programaDeFicha(producto: string | null | undefined): Programa {
  if (producto === '11.100K') return '11.100k'
  if (producto && /intensivo/i.test(producto)) return 'intensivo'
  return '11.10k'
}

export async function comprobarAcceso(
  supabase: SupabaseClient,
  user: { id: string; email?: string | null },
): Promise<Veredicto> {
  const sv = servicio()
  const email = (user.email ?? '').trim().toLowerCase()

  const [adminR, fichasR, perfilR] = await Promise.all([
    supabase.rpc('es_admin'),
    sv
      ? sv.get<FichaMin[]>(
          `clientes?select=id,producto,usuario_id&or=(usuario_id.eq.${user.id}${
            email ? `,email.ilike."${patronCorreo(email)}"` : ''
          })`,
        )
      : Promise.resolve({ datos: null, error: 'sin clave de servicio' }),
    // Si la columna `programa` aún no existe (migración sin aplicar) esto
    // falla y se deduce de la ficha: nadie se queda fuera por eso.
    sv
      ? sv.get<{ programa: string | null }[]>(`profiles?select=programa&id=eq.${user.id}`)
      : Promise.resolve({ datos: null, error: 'sin clave de servicio' }),
  ])

  const admin = adminR.data === true
  if (adminR.error) console.error(`[acceso] es_admin falló: ${adminR.error.message}`)
  if (fichasR.error) console.error(`[acceso] no se pudieron leer las fichas: ${fichasR.error}`)

  const fichas = (fichasR.datos ?? []).filter(
    (f) => f.usuario_id === user.id || f.usuario_id === null,
  )
  const propia = fichas.find((f) => f.usuario_id === user.id) ?? fichas[0] ?? null

  // Admitida y sin atar: se ata ahora, para que la próxima vez sea directa.
  if (propia && !propia.usuario_id && sv) {
    await sv.patch(`clientes?id=eq.${propia.id}&usuario_id=is.null`, {
      usuario_id: user.id,
      updated_at: new Date().toISOString(),
    })
  }

  const excepcion = excepcionDe(email)
  const delPerfil = normalizarPrograma(perfilR.datos?.[0]?.programa)
  const programa =
    delPerfil ?? (propia ? programaDeFicha(propia.producto) : (excepcion?.programa ?? null))

  const ok = admin || !!propia || !!excepcion

  // ⛔ Si la base de datos no responde (fichas o es_admin), NO se echa a
  // nadie: mejor dejar entrar a un cliente que cerrarle la puerta por un
  // fallo nuestro. Solo se cierra con una respuesta clara de que no es
  // cliente. El pase provisional dura poco y luego se vuelve a mirar.
  if (!ok && (fichasR.error || adminR.error)) {
    return { ok: true, admin: false, programa: programa ?? '11.10k', provisional: true }
  }
  return { ok, admin, programa }
}

/** Un pase provisional (la base de datos no respondió) vale 2 minutos. */
export const DURACION_PROVISIONAL_S = 120

/** El valor del sello para este veredicto (corto si es provisional). */
export function valorSello(uid: string, v: Veredicto) {
  return crearSello(
    { u: uid, p: v.programa, a: v.admin },
    v.provisional ? DURACION_PROVISIONAL_S : DURACION_SELLO_S,
  )
}

/**
 * Deja el sello en la respuesta, para que la puerta no vuelva a preguntar
 * en 12 h. También el provisional: sin él, la puerta lo mandaría otra vez
 * aquí y daría vueltas sin fin justo cuando falla la base de datos.
 */
export async function sellar(res: NextResponse, uid: string, v: Veredicto) {
  const valor = await valorSello(uid, v)
  if (valor) {
    res.cookies.set(COOKIE_SELLO, valor, {
      ...opcionesSello,
      maxAge: v.provisional ? DURACION_PROVISIONAL_S : DURACION_SELLO_S,
    })
  }
  // Ya está dentro: la marca de «recién comprado» sobra.
  if (!v.provisional) res.cookies.delete(COOKIE_COMPRA)
  return res
}

export { MENSAJE_SIN_ACCESO } from './mensajes'

/**
 * RECIÉN COMPRADO: ESPERAR, NO ECHAR.
 *
 * Quien acaba de pagar en Whop puede entrar antes de que llegue el aviso
 * de Whop que le da de alta (unos segundos). La página de acceso deja la
 * marca `wm-compra` una hora; con ella, en vez de «no tienes acceso», va
 * a «Estamos preparando tu acceso…», que vuelve a mirar cada 3 s hasta
 * 10 veces (30 s) antes de rendirse.
 */
export const COOKIE_COMPRA = 'wm-compra'
export const INTENTOS_COMPRA = 10

export function esperandoCompra(
  cookies: { get(n: string): { value: string } | undefined },
  intento: number,
) {
  return cookies.get(COOKIE_COMPRA)?.value === '1' && intento >= 0 && intento < INTENTOS_COMPRA
}

export function rutaEspera(next: string, intento: number) {
  return `/acceso/preparando?next=${encodeURIComponent(next)}&n=${intento}`
}

/** Solo rutas nuestras: nada de `//otro-sitio.com` ni direcciones completas. */
export function destinoSeguro(next: string | null | undefined, porDefecto = '/camino') {
  if (!next || !next.startsWith('/') || /[\u0000-\u001f\u007f\\]/.test(next)) return porDefecto
  // Lo que de verdad resuelve el navegador: tiene que quedarse en casa
  // (p. ej. «/%09/otro.com» acaba en otro.com si no se mira así).
  try {
    const u = new URL(next, 'https://wildmap.invalid')
    return u.origin === 'https://wildmap.invalid' ? `${u.pathname}${u.search}${u.hash}` : porDefecto
  } catch {
    return porDefecto
  }
}

/** Fuera: se cierra la sesión que acaba de abrir y se borra el sello. */
export async function echar(supabase: SupabaseClient, res: NextResponse) {
  try {
    // solo este dispositivo: si fuera un error nuestro, no le cerramos los demás
    await supabase.auth.signOut({ scope: 'local' })
  } catch {}
  res.cookies.delete(COOKIE_SELLO)
  return res
}
