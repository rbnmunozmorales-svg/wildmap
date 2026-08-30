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
  fases: Array<{
    id: string
    nombre: string
    proposito: string
    tareas: TareaConFecha[]
  }>
  hechas: number
  total: number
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

    return {
      fases: FASES.map((f) => ({
        ...f,
        tareas: tareas
          .filter((t) => t.fase === f.id)
          .sort((a, b) => a.diasReales - b.diasReales),
      })).filter((f) => f.tareas.length > 0),
      hechas: tareas.filter((t) => t.hecha).length,
      total: tareas.length,
      arranqueCaptacion: conFecha(DIA_CAPTACION).fecha,
      hayFecha: dia0 != null,
    }
  },
)
