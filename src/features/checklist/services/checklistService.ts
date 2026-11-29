import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { TAREAS, FASES, DIA_CAPTACION, type Tarea } from '../plan'

export interface TareaConFecha extends Tarea {
  /** El día que toca, ya calculado. Null si aún no hay fecha de evento. */
  fecha: Date | null
  /** Días que faltan desde hoy. Negativo es que ya pasó. */
  faltan: number | null
  hecha: boolean
  /** true si el alumno movió esta tarea de su día por defecto. */
  movida: boolean
  diasReales: number
}

export interface Checklist {
  /** La fase por la que va, que es la única que se abre sola. */
  faseActual: string | null
  /** La primera tarea sin hacer. La que toca ahora. */
  siguiente: TareaConFecha | null
  fases: Array<{
    id: string
    nombre: string
    color: string
    proposito: string
    tareas: TareaConFecha[]
  }>
  hechas: number
  total: number
  /**
   * Las que ya deberían estar hechas y no lo están.
   *
   * Es el dato que mueve. "0 de 34 hechas" no dice nada si el
   * lanzamiento es dentro de dos meses; "3 atrasadas" sí.
   */
  atrasadas: number
  /** El día que arranca la captación, ya con fecha. */
  arranqueCaptacion: Date | null
  hayFecha: boolean
}

/**
 * El calendario del lanzamiento, contado hacia atrás desde el evento.
 *
 * Las fechas se calculan, no se guardan. Si el alumno mueve el evento
 * un día, todo el calendario se mueve con él. Guardarlas significaría
 * que el plan se queda mintiendo en cuanto cambia una fecha.
 */
export const getChecklist = cache(
  async (launchId: string, eventDate: string | null): Promise<Checklist> => {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('tareas_lanzamiento')
      .select('tarea, hecha, dias_ajustados')
      .eq('launch_id', launchId)

    if (error) {
      console.error(`[checklist] no se pudo leer el progreso: ${error.message}`)
    }

    const guardadas = new Map(
      (data ?? []).map((t) => [
        t.tarea as string,
        { hecha: t.hecha as boolean, dias: t.dias_ajustados as number | null },
      ]),
    )

    // Medianoche del día del evento. Se compara día contra día, nunca
    // instante contra instante: si no, a las 20:00 "mañana" saldría hoy.
    const dia0 = eventDate ? new Date(new Date(eventDate).setHours(0, 0, 0, 0)) : null
    const hoy = new Date(new Date().setHours(0, 0, 0, 0))

    const conFecha = (dias: number): { fecha: Date | null; faltan: number | null } => {
      if (!dia0) return { fecha: null, faltan: null }
      const f = new Date(dia0)
      f.setDate(f.getDate() + dias)
      return {
        fecha: f,
        faltan: Math.round((f.getTime() - hoy.getTime()) / 86_400_000),
      }
    }

    const tareas: TareaConFecha[] = TAREAS.map((t) => {
      const g = guardadas.get(t.id)
      const diasReales = g?.dias ?? t.dias
      return {
        ...t,
        diasReales,
        movida: g?.dias != null && g.dias !== t.dias,
        hecha: g?.hecha ?? false,
        ...conFecha(diasReales),
      }
    })

    // La fase que se abre sola es la de LO SIGUIENTE, no la que toca
    // por calendario. Si el titular dice "ten claro tu avatar" y lo
    // abierto es la semana post evento, el alumno tiene que buscar.
    const conTareas = FASES.map((f) => ({
      ...f,
      tareas: tareas
        .filter((t) => t.fase === f.id)
        .sort((a, b) => a.diasReales - b.diasReales),
    })).filter((f) => f.tareas.length > 0)

    const siguiente =
      tareas
        .filter((t) => !t.hecha)
        .sort((a, b) => a.diasReales - b.diasReales)[0] ?? null

    const actual = siguiente?.fase ?? conTareas[conTareas.length - 1]?.id ?? null

    return {
      faseActual: actual,
      siguiente,
      fases: FASES.map((f) => ({
        ...f,
        tareas: tareas
          .filter((t) => t.fase === f.id)
          .sort((a, b) => a.diasReales - b.diasReales),
      })).filter((f) => f.tareas.length > 0),
      hechas: tareas.filter((t) => t.hecha).length,
      total: tareas.length,
      atrasadas: tareas.filter((t) => !t.hecha && (t.faltan ?? 1) < 0).length,
      arranqueCaptacion: conFecha(DIA_CAPTACION).fecha,
      hayFecha: dia0 != null,
    }
  },
)
