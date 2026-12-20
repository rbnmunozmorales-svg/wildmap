import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { decidirGuardado } from '@/features/intensivo/academia/guardar'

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
 *
 * Cada cambio trae la hora en que se hizo (`hora`). Si la cuenta ya tiene
 * algo guardado DESPUÉS (desde otro dispositivo), el cambio viejo no lo
 * pisa: se devuelve en `viejas` y el puente lo aparta en ese navegador.
 */
const esquema = z.object({
  cambios: z
    .array(
      z.object({
        clave: z.string().regex(/^is-[a-z0-9-]{1,60}$/),
        valor: z.string().max(400000),
        hora: z.number().int().positive().optional(),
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

  const conHora = datos.data.cambios.filter((c) => c.hora)
  const guardadas = new Map<string, number>()
  if (conHora.length) {
    const { data: filas, error: errLeer } = await supabase
      .from('intensivo_estado')
      .select('clave, actualizado_en')
      .eq('usuario_id', user.id)
      .in('clave', conHora.map((c) => c.clave))
    if (errLeer) {
      console.error(`[intensivo/estado] no se pudo comprobar: ${errLeer.message}`)
      return NextResponse.json({ error: 'no_guardado' }, { status: 503 })
    }
    for (const f of filas ?? []) guardadas.set(f.clave, new Date(f.actualizado_en).getTime())
  }
  const { aGuardar, viejas } = decidirGuardado(datos.data.cambios, guardadas, Date.now())

  if (aGuardar.length) {
    const { error } = await supabase.from('intensivo_estado').upsert(
      aGuardar.map((c) => ({
        usuario_id: user.id,
        clave: c.clave,
        valor: c.valor,
        actualizado_en: new Date(c.horaFinal).toISOString(),
      })),
      { onConflict: 'usuario_id,clave' },
    )
    if (error) {
      console.error(`[intensivo/estado] no se pudo guardar: ${error.message}`)
      return NextResponse.json({ error: 'no_guardado' }, { status: 503 })
    }
  }
  if (viejas.length) console.warn(`[intensivo/estado] ${viejas.length} cambio(s) viejo(s) sin pisar lo más nuevo`)
  return NextResponse.json({ ok: true, viejas })
}
