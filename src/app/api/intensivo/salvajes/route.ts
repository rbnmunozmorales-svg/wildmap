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

type Perfil = { id: string; email: string; full_name: string | null; created_at: string }
type Fila = { usuario_id: string; clave: string; valor: string }

/**
 * Las respuestas guardadas antes de que existieran las preguntas del nombre
 * y del Instagram van corridas. Se colocan como lo hace la academia al
 * abrirse (wildmap-fin.js), solo para enseñarlas: aquí no se escribe nada.
 */
function alinear(valor: unknown): unknown {
  if (!valor || typeof valor !== 'object') return valor
  const c = { ...(valor as Record<string, unknown>) }
  if (!Array.isArray(c.resp)) return c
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

  const p = await fetch(
    `${base}/rest/v1/profiles?select=id,email,full_name,created_at&programa=eq.intensivo&order=created_at.desc`,
    { headers: cab, cache: 'no-store' },
  )
  if (!p.ok) {
    console.error(`[intensivo/salvajes] no se pudieron leer los perfiles: ${p.status}`)
    return NextResponse.json({ error: 'no_disponible' }, { status: 503, headers: SIN_CACHE })
  }
  const perfiles = (await p.json()) as Perfil[]
  if (!perfiles.length) return NextResponse.json([], { headers: SIN_CACHE })

  const ids = perfiles.map((x) => x.id).join(',')
  const e = await fetch(
    `${base}/rest/v1/intensivo_estado?select=usuario_id,clave,valor&usuario_id=in.(${ids})&clave=in.(${CLAVES.join(',')})`,
    { headers: cab, cache: 'no-store' },
  )
  if (!e.ok) {
    console.error(`[intensivo/salvajes] no se pudo leer el progreso: ${e.status}`)
    return NextResponse.json({ error: 'no_disponible' }, { status: 503, headers: SIN_CACHE })
  }
  const filas = (await e.json()) as Fila[]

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
      estado: estados.get(x.id) ?? {},
    })),
    { headers: SIN_CACHE },
  )
}
