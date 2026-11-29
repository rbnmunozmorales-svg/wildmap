import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Presentador } from '@/features/presentacion/components/Presentador'
import { MARCA_POR_DEFECTO } from '@/features/presentacion/components/Lamina'
import type { Diapositiva } from '@/features/presentacion/tipos'

/**
 * LA PRESENTACIÓN, FUERA DE WILDMAP.
 *
 * El enlace que se comparte para presentar desde cualquier ordenador,
 * sin cuenta y sin instalar nada. Se lee con una función de la base de
 * datos que solo devuelve la presentación si el token es exacto y está
 * publicada: la tabla no está abierta a nadie sin sesión.
 */
export default async function PresentacionPublica({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('presentacion_publica', { p_token: token })

  const fila = Array.isArray(data) ? data[0] : null
  if (error || !fila) notFound()

  const diapositivas = (fila.diapositivas ?? []) as Diapositiva[]
  if (diapositivas.length === 0) notFound()

  // SU MARCA TAMBIÉN AQUÍ.
  //
  // Esto se abre el día del directo, desde otro ordenador y sin
  // sesión. Antes salía con los colores de la casa: elegías tu paleta
  // en Branding, la veías dentro de WildMap y la perdías justo en el
  // único momento en que la mira una sala entera.
  const colores = (fila.colores ?? {}) as Record<string, string>
  const fuentes = (fila.fuentes ?? {}) as Record<string, string>

  return (
    <Presentador
      diapositivas={diapositivas}
      marca={{
        principal: colores.primary || MARCA_POR_DEFECTO.principal,
        fondo: colores.secondary || MARCA_POR_DEFECTO.fondo,
        fuente: fuentes.primary || MARCA_POR_DEFECTO.fuente,
        fuenteTexto: fuentes.secondary || fuentes.primary || MARCA_POR_DEFECTO.fuente,
      }}
    />
  )
}
