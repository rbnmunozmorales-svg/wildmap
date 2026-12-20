/**
 * EL SELLO DE ACCESO · una cookie firmada.
 *
 * Comprobar si alguien puede entrar (¿es admin? ¿tiene ficha?) cuesta
 * viajes a la base de datos. El proxy corre en cada clic y no puede
 * permitírselo: lo ha hecho rápido a propósito (ver lib/supabase/proxy).
 *
 * Así que se comprueba UNA vez y se deja un sello en una cookie,
 * firmado con una clave que solo tiene el servidor. El proxy solo
 * verifica la firma, sin red. Dentro va de quién es (para que no sirva
 * en otra cuenta), su programa y hasta cuándo vale. Caduca a las 12 h:
 * si Rubén cambia algo en una ficha, como mucho tarda eso en notarse.
 */
export const COOKIE_SELLO = 'wm-acceso'
export const DURACION_SELLO_S = 12 * 60 * 60

export interface Sello {
  /** id de la cuenta */
  u: string
  /** programa: 'intensivo' | '11.10k' | '11.100k' | null */
  p: string | null
  /** es administrador */
  a: boolean
  /** caduca (segundos desde 1970) */
  e: number
}

// Web Crypto y no `node:crypto`: el sello se lee en el middleware, que
// corre en Edge, y también en las rutas de servidor (Node). Sirve en los dos.
const enc = new TextEncoder()

function aB64url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function deB64url(txt: string): string {
  const b64 = txt.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

async function hmac(clave: Uint8Array<ArrayBuffer>, txt: string): Promise<Uint8Array<ArrayBuffer>> {
  const k = await crypto.subtle.importKey('raw', clave, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(txt)))
}

let claveCache: Promise<Uint8Array<ArrayBuffer> | null> | null = null
function clave(): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!claveCache) {
    const base = process.env.WILDMAP_SELLO_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
    claveCache = base ? hmac(enc.encode(base), 'wildmap-sello-acceso-v1') : Promise.resolve(null)
  }
  return claveCache
}

/** ¿Se pueden firmar sellos? Sin clave, la puerta no puede pedir uno (daría vueltas sin fin). */
export async function selloPosible() {
  return (await clave()) !== null
}

const firmar = async (k: Uint8Array<ArrayBuffer>, txt: string) => aB64url(await hmac(k, txt))

/** Compara sin delatar por el tiempo cuánto coincide. */
function iguales(a: string, b: string) {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

export async function crearSello(
  s: Omit<Sello, 'e'>,
  duracion = DURACION_SELLO_S,
): Promise<string | null> {
  const k = await clave()
  if (!k) return null
  const txt = aB64url(enc.encode(JSON.stringify({ ...s, e: Math.floor(Date.now() / 1000) + duracion })))
  return `${txt}.${await firmar(k, txt)}`
}

/** El sello, si es auténtico, de esta cuenta y no ha caducado. Si no, null. */
export async function leerSello(valor: string | undefined, uid: string | null): Promise<Sello | null> {
  try {
    if (!valor || !uid) return null
    const k = await clave()
    if (!k) return null
    const [txt, firma] = valor.split('.')
    if (!txt || !firma) return null
    if (!iguales(await firmar(k, txt), firma)) return null
    const s = JSON.parse(deB64url(txt)) as Sello
    if (s.u !== uid || typeof s.e !== 'number' || s.e < Date.now() / 1000) return null
    return s
  } catch {
    return null
  }
}

export const opcionesSello = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: DURACION_SELLO_S,
}
