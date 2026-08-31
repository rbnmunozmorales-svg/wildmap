import type { Checklist } from '../services/checklistService'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/**
 * EL CALENDARIO DEL LANZAMIENTO.
 *
 * Enseña lo que una lista no puede: cuánto se te junta un día. Cada
 * tarea es una barra del color de su bloque, sin texto. El texto vive
 * en el checklist de abajo, que es donde se lee sin recortes.
 *
 * Se pintan SOLO las semanas que van de la primera tarea a la última.
 * Un mes natural llenaría media pantalla de días vacíos.
 */
export function Calendario({ datos }: { datos: Checklist }) {
  const conFecha = datos.fases
    .flatMap((f) => f.tareas.map((t) => ({ ...t, color: f.color })))
    .filter((t) => t.fecha)

  if (!datos.hayFecha || conFecha.length === 0) return null

  const tiempos = conFecha.map((t) => t.fecha!.getTime())
  const primero = new Date(Math.min(...tiempos))
  const ultimo = new Date(Math.max(...tiempos))

  // De lunes a domingo, cubriendo el rango entero.
  const ini = new Date(primero)
  ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7))
  const fin = new Date(ultimo)
  fin.setDate(fin.getDate() + (6 - ((fin.getDay() + 6) % 7)))

  const porDia = new Map<string, typeof conFecha>()
  for (const t of conFecha) {
    const k = t.fecha!.toDateString()
    porDia.set(k, [...(porDia.get(k) ?? []), t])
  }

  const hoy = new Date(new Date().setHours(0, 0, 0, 0)).toDateString()
  const diaEvento = conFecha.find((t) => t.diasReales === 0)?.fecha?.toDateString()

  const celdas: Array<{ fecha: Date; tareas: typeof conFecha }> = []
  for (const d = new Date(ini); d <= fin; d.setDate(d.getDate() + 1)) {
    const f = new Date(d)
    celdas.push({ fecha: f, tareas: porDia.get(f.toDateString()) ?? [] })
  }

  return (
    <section className="rounded-2xl border border-neutral-200 bg-cream px-7 py-6">
      <div className="grid grid-cols-7 gap-1.5">
        {DIAS.map((d) => (
          <span
            key={d}
            className="text-center text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-400"
          >
            {d}
          </span>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-7 gap-1.5">
        {celdas.map(({ fecha, tareas }) => {
          const clave = fecha.toDateString()
          const esEvento = clave === diaEvento
          const esHoy = clave === hoy
          return (
            <div
              key={clave}
              className={`flex min-h-[58px] flex-col gap-[3px] overflow-hidden rounded-lg border p-[5px] ${
                esEvento
                  ? 'border-nivel-marca bg-nivel-marca-faint'
                  : esHoy
                    ? 'border-salvaje bg-off-white'
                    : tareas.length
                      ? 'border-neutral-200 bg-off-white'
                      : 'border-neutral-100 bg-transparent'
              }`}
            >
              <span
                className={`text-[10.5px] font-bold leading-none ${
                  esEvento ? 'text-nivel-marca-deep' : 'text-neutral-400'
                }`}
              >
                {fecha.getDate()}
              </span>
              {tareas.map((t) => (
                <span
                  key={t.id}
                  title={t.titulo}
                  className="block h-[7px] rounded"
                  style={{ background: t.color }}
                />
              ))}
            </div>
          )
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2.5 border-t border-neutral-200 pt-4">
        {datos.fases.map((f) => (
          <span key={f.id} className="flex items-center gap-2">
            <i
              className="h-[9px] w-[9px] flex-shrink-0 rounded-[3px]"
              style={{ background: f.color }}
            />
            <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-500">
              {f.nombre}
            </span>
          </span>
        ))}
      </div>
    </section>
  )
}
