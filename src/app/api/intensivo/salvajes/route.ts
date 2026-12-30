import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { soyAdmin } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/**
 * GET /api/intensivo/salvajes · la pestaña «Salvajes» de la academia.
 *
 * Dos respuestas distintas, decididas AQUÍ (el navegador no decide nada):
 *
 *  · Admin (comprobado con `es_admin()` en la base de datos): todo de cada
 *    persona del Intensivo. Correo, teléfono, redes, fecha de entrada,
 *    progreso, última actividad y las respuestas del formulario.
 *
 *  · Cualquier otra persona con acceso a la academia (Intensivo, 11.10K u
 *    11.100K): SOLO la tarjeta pública de cada salvaje del Intensivo. Foto,
 *    nombre, frase y redes, tal como los puso en «Mi ficha», y cuántos
 *    logros ha compartido (solo el número).
 *    Nada más sale del servidor: ni correo, ni teléfono, ni respuestas, ni
 *    fechas, ni ids (Rubén, 26 dic 2026).
 *
 *  · Sin sesión, 401. Con sesión pero sin programa, 403.
 *
 * Los datos se leen con la clave de servicio, que nunca sale del servidor.
 */
const CLAVES_ADMIN = [
  'is-compra-v1',
  'is-estrellas',
  'is-bienvenida',
  'is-ficha-v1',
  'is-retos',
  'is-vistas',
  'is-terminados',
  'is-wins-v1',
]
const PROGRAMAS_ACADEMIA = ['intensivo', '11.10k', '11.100k']
const SIN_CACHE = { 'Cache-Control': 'no-store' }

const TANDA = 100
const PAGINA = 1000

/**
 * Lee TODAS las filas, de mil en mil: la base corta cada respuesta en
 * 1.000 filas sin avisar, y con muchos alumnos faltarían.
 * Devuelve null si falla alguna página (mejor un error que una lista a medias).
 */
async function todas<T>(base: string, cab: Record<string, string>, ruta: string): Promise<T[] | null> {
  const out: T[] = []
  for (let desde = 0; ; desde += PAGINA) {
    const r = await fetch(`${base}/rest/v1/${ruta}`, {
      headers: { ...cab, Range: `${desde}-${desde + PAGINA - 1}`, 'Range-Unit': 'items' },
      cache: 'no-store',
    })
    if (!r.ok) {
      console.error(`[intensivo/salvajes] no se pudo leer ${ruta.split('?')[0]}: ${r.status}`)
      return null
    }
    const parte = (await r.json()) as T[]
    out.push(...parte)
    if (parte.length < PAGINA) return out
  }
}

type Perfil = { id: string; email: string; full_name: string | null; created_at: string; avatar_url: string | null }
type Ficha = { id: string; foto_url: string | null }
type Fila = { usuario_id: string; clave: string; valor: string; actualizado_en: string }

/** solo direcciones web de verdad (nada de javascript: ni data:) */
const fotoSegura = (u: unknown) => (typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : null)
/** un texto corto y limpio, o vacío */
const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/**
 * Un perfil de red como enlace seguro del sitio que toca (o vacío). Acepta
 * el enlace entero, «@usuario» o «usuario».
 */
function red(v: unknown, sitio: 'instagram' | 'youtube'): string {
  const t = texto(v, 300)
  if (!t) return ''
  const dominio = sitio === 'instagram' ? /^(www\.)?instagram\.com$/i : /^(www\.|m\.)?(youtube\.com|youtu\.be)$/i
  if (/^https?:\/\//i.test(t)) {
    try {
      const u = new URL(t)
      return dominio.test(u.hostname) ? `https://${u.hostname}${u.pathname}`.replace(/\/+$/, '') : ''
    } catch {
      return ''
    }
  }
  const usuario = t.replace(/^@+/, '').replace(/^(www\.)?(instagram|youtube)\.com\//i, '').split(/[/?#\s]/)[0]
  if (!/^[\w.-]{1,60}$/.test(usuario)) return ''
  return sitio === 'instagram' ? `https://instagram.com/${usuario}` : `https://youtube.com/@${usuario}`
}

/**
 * Las respuestas guardadas antes de que existieran las preguntas del nombre
 * y del Instagram van corridas. Se colocan como lo hace la academia al
 * abrirse (wildmap-fin.js), solo para enseñarlas: aquí no se escribe nada.
 */
function alinear(valor: unknown): unknown {
  if (!valor || typeof valor !== 'object') return valor
  const c = { ...(valor as Record<string, unknown>) }
  // con las preguntas guardadas al lado (antes.js v13) ya viene emparejado
  if (Array.isArray(c.preg) || !Array.isArray(c.resp)) return c
  const resp = [...(c.resp as unknown[])]
  if (!c.conNombre) resp.unshift('')
  if (!c.conIg && resp.length > 1) resp.splice(1, 0, '')
  return { ...c, resp, conNombre: true, conIg: true }
}

function leerValor(f: Fila): unknown {
  try {
    return JSON.parse(f.valor)
  } catch {
    return f.valor // mejor ver el texto que perderlo
  }
}

/**
 * LOS DE 11.10K / 11.100K QUE HAN ENTRADO AL INTENSIVO (Rubén, 30 dic 2026):
 * «no quiero ponerlos a todos, únicamente a los que entren». Ha entrado
 * quien tiene algo guardado en la academia (al abrirla ya se guarda su
 * avance). Fuera los admin y las cuentas de prueba (@example.com).
 * Su «alta» es la primera vez que guardó algo aquí, no la de su cuenta.
 * Devuelve null si falla algo (mejor un error que una lista a medias).
 */
async function onceDiezDentro(base: string, cab: Record<string, string>): Promise<Perfil[] | null> {
  const [candidatos, admins] = await Promise.all([
    todas<Perfil>(
      base,
      cab,
      'profiles?select=id,email,full_name,created_at,avatar_url&programa=in.(11.10k,11.100k)&order=id',
    ),
    todas<{ id: string }>(base, cab, 'admins?select=id&order=id'),
  ])
  if (!candidatos || !admins) return null
  const fuera = new Set(admins.map((a) => a.id))
  const lista = candidatos.filter((p) => !fuera.has(p.id) && !/@example\.com$/i.test(p.email ?? ''))
  const primera = new Map<string, string>()
  for (let i = 0; i < lista.length; i += TANDA) {
    const ids = lista.slice(i, i + TANDA).map((x) => x.id).join(',')
    const filas = await todas<{ usuario_id: string; actualizado_en: string }>(
      base,
      cab,
      `intensivo_estado?select=usuario_id,actualizado_en&usuario_id=in.(${ids})&order=usuario_id`,
    )
    if (!filas) return null
    for (const f of filas) {
      const antes = primera.get(f.usuario_id)
      if (!antes || f.actualizado_en < antes) primera.set(f.usuario_id, f.actualizado_en)
    }
  }
  return lista.filter((p) => primera.has(p.id)).map((p) => ({ ...p, created_at: primera.get(p.id)! }))
}

/** Con sesión, ¿puede ver la pestaña? Admin, o alguien con programa de la academia. */
async function quienPide(
  base: string,
  cab: Record<string, string>,
): Promise<'admin' | 'alumno' | 'sin_sesion' | 'sin_programa' | 'error'> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'sin_sesion'
  if (await soyAdmin()) return 'admin'
  const r = await fetch(`${base}/rest/v1/profiles?select=programa&id=eq.${encodeURIComponent(user.id)}`, {
    headers: cab,
    cache: 'no-store',
  })
  if (!r.ok) return 'error'
  const [p] = (await r.json()) as { programa: string | null }[]
  return p && PROGRAMAS_ACADEMIA.includes(String(p.programa)) ? 'alumno' : 'sin_programa'
}

export async function GET() {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) {
    return NextResponse.json({ error: 'sin_configurar' }, { status: 500, headers: SIN_CACHE })
  }
  const cab = { apikey: clave, Authorization: `Bearer ${clave}` }

  const quien = await quienPide(base, cab)
  if (quien === 'sin_sesion') return NextResponse.json({ error: 'sin_sesion' }, { status: 401, headers: SIN_CACHE })
  if (quien === 'sin_programa') return NextResponse.json({ error: 'sin_acceso' }, { status: 403, headers: SIN_CACHE })
  if (quien === 'error') return NextResponse.json({ error: 'no_disponible' }, { status: 503, headers: SIN_CACHE })
  const admin = quien === 'admin'

  const [delIntensivo, deOnceDiez] = await Promise.all([
    todas<Perfil>(
      base,
      cab,
      'profiles?select=id,email,full_name,created_at,avatar_url&programa=eq.intensivo&order=created_at.desc,id',
    ),
    onceDiezDentro(base, cab),
  ])
  // los de 11.10K que han entrado, mezclados por fecha con el resto
  const perfiles =
    delIntensivo && deOnceDiez
      ? [...delIntensivo, ...deOnceDiez].sort((a, b) => b.created_at.localeCompare(a.created_at))
      : null
  if (!perfiles) return NextResponse.json({ error: 'no_disponible' }, { status: 503, headers: SIN_CACHE })
  if (!perfiles.length) return NextResponse.json({ modo: admin ? 'admin' : 'publico', salvajes: [] }, { headers: SIN_CACHE })

  // por tandas de personas: una lista de ids enorme no cabe en la dirección
  const filas: Fila[] = []
  const actividad = new Map<string, string>()
  const fotosOnceDiez = new Map<string, string>()
  for (let i = 0; i < perfiles.length; i += TANDA) {
    const ids = perfiles.slice(i, i + TANDA).map((x) => x.id).join(',')
    // al público solo le hace falta la ficha; al admin, todo lo de la lista
    const claves = admin ? CLAVES_ADMIN : ['is-ficha-v1', 'is-wins-v1']
    const parte = await todas<Fila>(
      base,
      cab,
      `intensivo_estado?select=usuario_id,clave,valor,actualizado_en&usuario_id=in.(${ids})&clave=in.(${claves.join(',')})&order=usuario_id,clave`,
    )
    if (!parte) return NextResponse.json({ error: 'no_disponible' }, { status: 503, headers: SIN_CACHE })
    filas.push(...parte)
    if (admin) {
      // la última vez que guardó algo, en cualquier parte de la academia
      const act = await todas<{ usuario_id: string; actualizado_en: string }>(
        base,
        cab,
        `intensivo_estado?select=usuario_id,actualizado_en&usuario_id=in.(${ids})&order=usuario_id`,
      )
      for (const a of act ?? []) {
        if (!actividad.has(a.usuario_id) || a.actualizado_en > actividad.get(a.usuario_id)!) {
          actividad.set(a.usuario_id, a.actualizado_en)
        }
      }
      // la foto de su ficha de Los Salvajes de 11.10K, si la tiene
      const fichas = await todas<Ficha>(base, cab, `fichas_salvajes?select=id,foto_url&id=in.(${ids})&order=id`)
      for (const f of fichas ?? []) {
        const u = fotoSegura(f.foto_url)
        if (u) fotosOnceDiez.set(f.id, u)
      }
    }
  }

  const estados = new Map<string, Record<string, unknown>>()
  for (const f of filas) {
    let valor = leerValor(f)
    if (f.clave === 'is-compra-v1') valor = alinear(valor)
    const st = estados.get(f.usuario_id) ?? {}
    st[f.clave] = valor
    estados.set(f.usuario_id, st)
  }
  // logros: cuántas victorias ha compartido en «Comparte tus logros» (solo
  // el número; el texto de cada una no sale de aquí)
  const logrosDe = (id: string) => {
    const w = (estados.get(id) ?? {})['is-wins-v1'] as { lista?: unknown } | undefined
    return w && Array.isArray(w.lista) ? w.lista.length : 0
  }
  const fichaDe = (id: string) => {
    const f = (estados.get(id) ?? {})['is-ficha-v1']
    return f && typeof f === 'object' ? (f as Record<string, unknown>) : {}
  }

  if (!admin) {
    // LA TARJETA PÚBLICA: estos seis campos y ninguno más. La foto, solo
    // si está en nuestro almacén: que nadie haga cargar a los demás una
    // imagen de un sitio suyo.
    const almacen = `${base}/storage/v1/object/public/`
    const fotoPublica = (u: unknown) => {
      const f = fotoSegura(u)
      return f && f.startsWith(almacen) ? f : null
    }
    const salvajes = perfiles.map((x) => {
      const f = fichaDe(x.id)
      return {
        nombre: texto(f.nombre, 80) || texto(x.full_name, 80),
        foto: fotoPublica(f.foto_url ?? f.foto),
        frase: texto(f.frase_favorita ?? f.frase, 300),
        instagram: red(f.instagram, 'instagram'),
        youtube: red(f.youtube, 'youtube'),
        logros: logrosDe(x.id),
      }
    })
    return NextResponse.json({ modo: 'publico', salvajes }, { headers: SIN_CACHE })
  }

  const salvajes = perfiles.map((x) => {
    const f = fichaDe(x.id)
    return {
      nombre: texto(f.nombre, 80) || x.full_name || '',
      email: x.email,
      alta: x.created_at,
      ultimaActividad: actividad.get(x.id) ?? null,
      logros: logrosDe(x.id),
      // la de su ficha del Intensivo; si no, la de 11.10K; si no, la de Google
      foto: fotoSegura(f.foto_url ?? f.foto) ?? fotosOnceDiez.get(x.id) ?? fotoSegura(x.avatar_url),
      ficha: {
        telefono: texto(f.telefono, 40),
        ciudad: texto(f.ciudad, 120),
        cumple_dia: texto(String(f.cumple_dia ?? ''), 2),
        cumple_mes: texto(String(f.cumple_mes ?? ''), 2),
        instagram: red(f.instagram, 'instagram'),
        youtube: red(f.youtube, 'youtube'),
        frase: texto(f.frase_favorita ?? f.frase, 300),
        aporta: texto(f.aporta, 1500),
      },
      estado: estados.get(x.id) ?? {},
    }
  })
  return NextResponse.json({ modo: 'admin', salvajes }, { headers: SIN_CACHE })
}
