import { NextResponse } from 'next/server'
import { soyAdmin } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/**
 * GET /api/intensivo/salvajes · la pestaña «Salvajes» de la academia.
 *
 * SOLO admin, comprobado aquí con `es_admin()` en la base de datos (el
 * botón escondido del navegador no protege nada). A cualquier otro, 403.
 *
 * Devuelve a cada persona del Intensivo (profiles.programa = 'intensivo')
 * con lo que ha guardado en la academia: la compra (formulario de
 * entrada), las estrellas y si vio la bienvenida. Con la clave de servicio,
 * que nunca sale del servidor.
 */
const CLAVES = ['is-compra-v1', 'is-estrellas', 'is-bienvenida']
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

/** solo direcciones web de verdad (nada de javascript: ni data:) */
const fotoSegura = (u: string | null | undefined) => (u && /^https:\/\//i.test(u) ? u : null)
type Fila = { usuario_id: string; clave: string; valor: string }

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

export async function GET() {
  if (!(await soyAdmin())) {
    return NextResponse.json({ error: 'solo_admin' }, { status: 403, headers: SIN_CACHE })
  }

  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) {
    return NextResponse.json({ error: 'sin_configurar' }, { status: 500, headers: SIN_CACHE })
  }
  const cab = { apikey: clave, Authorization: `Bearer ${clave}` }

  const perfiles = await todas<Perfil>(
    base,
    cab,
    'profiles?select=id,email,full_name,created_at,avatar_url&programa=eq.intensivo&order=created_at.desc,id',
  )
  if (!perfiles) return NextResponse.json({ error: 'no_disponible' }, { status: 503, headers: SIN_CACHE })
  if (!perfiles.length) return NextResponse.json([], { headers: SIN_CACHE })

  // por tandas de personas: una lista de ids enorme no cabe en la dirección
  const filas: Fila[] = []
  const fotos = new Map<string, string>()
  for (let i = 0; i < perfiles.length; i += TANDA) {
    const ids = perfiles.slice(i, i + TANDA).map((x) => x.id).join(',')
    // la foto de su ficha de Los Salvajes, si la tiene (la misma que en 11.10K)
    const fichas = await todas<Ficha>(base, cab, `fichas_salvajes?select=id,foto_url&id=in.(${ids})&order=id`)
    for (const f of fichas ?? []) {
      const u = fotoSegura(f.foto_url)
      if (u) fotos.set(f.id, u)
    }
    const parte = await todas<Fila>(
      base,
      cab,
      `intensivo_estado?select=usuario_id,clave,valor&usuario_id=in.(${ids})&clave=in.(${CLAVES.join(',')})&order=usuario_id,clave`,
    )
    if (!parte) return NextResponse.json({ error: 'no_disponible' }, { status: 503, headers: SIN_CACHE })
    filas.push(...parte)
  }

  const estados = new Map<string, Record<string, unknown>>()
  for (const f of filas) {
    let valor: unknown = f.valor
    try {
      valor = JSON.parse(f.valor)
    } catch {
      // se deja tal cual: mejor ver el texto que perderlo
    }
    if (f.clave === 'is-compra-v1') valor = alinear(valor)
    const st = estados.get(f.usuario_id) ?? {}
    st[f.clave] = valor
    estados.set(f.usuario_id, st)
  }

  return NextResponse.json(
    perfiles.map((x) => ({
      nombre: x.full_name ?? '',
      email: x.email,
      alta: x.created_at,
      // la de su ficha; si no, la de Google; si no, sus iniciales
      foto: fotos.get(x.id) ?? fotoSegura(x.avatar_url),
      estado: estados.get(x.id) ?? {},
    })),
    { headers: SIN_CACHE },
  )
}
