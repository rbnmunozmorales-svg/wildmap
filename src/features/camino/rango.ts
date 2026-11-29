/**
 * EL RANGO DE FECHAS del panel.
 *
 * Vive en la dirección (`?rango=30d`) y no en el estado del navegador.
 * Así la pantalla se pinta ya con los números buenos en el servidor, se
 * puede compartir un enlace con el periodo puesto, y al volver atrás
 * sigue donde estabas. Guardarlo en el navegador obligaría a pintar
 * primero vacío y rellenar después, que es el parpadeo que hace que un
 * panel parezca lento.
 */
export type Rango = '30d' | 'mes' | 'mes-pasado' | 'personalizado' | 'todo'

export const RANGOS: { id: Rango; nombre: string }[] = [
  { id: '30d', nombre: 'Últimos 30 días' },
  { id: 'mes', nombre: 'Este mes' },
  { id: 'mes-pasado', nombre: 'El mes pasado' },
  { id: 'personalizado', nombre: 'Personalizado' },
  { id: 'todo', nombre: 'Desde siempre' },
]

export const esRango = (v: unknown): v is Rango =>
  typeof v === 'string' && RANGOS.some((r) => r.id === v)

/** Una fecha del tipo 2026-09-03, o null si no lo es. */
export function fechaValida(v: string | undefined): string | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null
  const d = new Date(`${v}T12:00:00`)
  return Number.isNaN(d.getTime()) ? null : v
}

/**
 * Devuelve el arranque y el fin, o null si es desde siempre.
 *
 * En el rango personalizado mandan las fechas que vienen en la
 * dirección. Si falta alguna, se cae al de treinta días en vez de
 * enseñar un panel vacío sin explicar por qué.
 */
export function limites(
  r: Rango,
  desdeCrudo?: string,
  hastaCrudo?: string,
): { desde: Date; hasta: Date } | null {
  if (r === 'personalizado') {
    const d = fechaValida(desdeCrudo)
    const h = fechaValida(hastaCrudo)
    if (d && h) {
      const desde = new Date(`${d}T00:00:00`)
      const hasta = new Date(`${h}T23:59:59`)
      return desde <= hasta ? { desde, hasta } : { desde: hasta, hasta: desde }
    }
    r = '30d'
  }

  const hoy = new Date()
  hoy.setHours(23, 59, 59, 999)

  if (r === 'todo') return null

  if (r === 'mes') {
    const desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
    return { desde, hasta: hoy }
  }

  if (r === 'mes-pasado') {
    const desde = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)
    const hasta = new Date(hoy.getFullYear(), hoy.getMonth(), 0, 23, 59, 59, 999)
    return { desde, hasta }
  }

  const desde = new Date(hoy)
  desde.setDate(desde.getDate() - 30)
  desde.setHours(0, 0, 0, 0)
  return { desde, hasta: hoy }
}
