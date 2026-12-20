import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/**
 * POST /api/intensivo/estado · guarda el progreso de la academia.
 *
 * Lo llama el puente (public/intensivo-app/wildmap.js) cada vez que el
 * simulador guarda una clave `is-…`. Una fila por clave y persona; las
 * políticas de la base de datos impiden tocar las de otro.
 *
 * Si algo falla responde con error y el puente lo reintenta: lo escrito
 * sigue guardado en el navegador mientras tanto.
 */
const esquema = z.object({
  cambios: z
    .array(
      z.object({
        clave: z.string().regex(/^is-[a-z0-9-]{1,60}$/),
        valor: z.string().max(400000),
      }),
    )
    .min(1)
    .max(100),
})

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
  if (!datos.success) return NextResponse.json({ error: 'datos_invalidos' }, { status: 400 })

  const ahora = new Date().toISOString()
  const { error } = await supabase.from('intensivo_estado').upsert(
    datos.data.cambios.map((c) => ({
      usuario_id: user.id,
      clave: c.clave,
      valor: c.valor,
      actualizado_en: ahora,
    })),
    { onConflict: 'usuario_id,clave' },
  )
  if (error) {
    console.error(`[intensivo/estado] no se pudo guardar: ${error.message}`)
    return NextResponse.json({ error: 'no_guardado' }, { status: 503 })
  }
  return NextResponse.json({ ok: true })
}
