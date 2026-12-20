import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { nombrePropio } from '@/shared/lib/nombre-propio'

export const dynamic = 'force-dynamic'

/**
 * POST /api/intensivo/nombre · el nombre que escribe en el formulario.
 *
 * Va a su perfil (lo que ve en la academia) y a su ficha de «Tus
 * clientes» (lo que ve Rubén). La ficha es de Rubén, así que se escribe
 * con la clave de servicio, pero solo la atada a quien tiene la sesión.
 */
const esquema = z.object({ nombre: z.string().trim().min(1).max(120) })

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'sin_sesion' }, { status: 401 })

  let cuerpo: unknown
  try {
    cuerpo = await request.json()
  } catch {
    return NextResponse.json({ error: 'json_invalido' }, { status: 400 })
  }
  const datos = esquema.safeParse(cuerpo)
  if (!datos.success) return NextResponse.json({ error: 'nombre_invalido' }, { status: 400 })
  const nombre = nombrePropio(datos.data.nombre)

  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return NextResponse.json({ error: 'sin_configurar' }, { status: 500 })
  const cab = { apikey: clave, Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' }
  const ahora = new Date().toISOString()

  const [perfil, ficha] = await Promise.all([
    fetch(`${base}/rest/v1/profiles?id=eq.${user.id}`, {
      method: 'PATCH',
      headers: cab,
      body: JSON.stringify({ full_name: nombre }),
    }),
    fetch(`${base}/rest/v1/clientes?usuario_id=eq.${user.id}`, {
      method: 'PATCH',
      headers: cab,
      body: JSON.stringify({ nombre, updated_at: ahora }),
    }),
  ])
  if (!perfil.ok || !ficha.ok) {
    console.error(`[intensivo] nombre sin guardar: perfil ${perfil.status}, ficha ${ficha.status}`)
    return NextResponse.json({ error: 'no_guardado' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
