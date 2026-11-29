'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { marcarTarea, moverTarea } from '../actions'
import type { Checklist as Datos, TareaConFecha } from '../services/checklistService'

const DIA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })

/**
 * EL CHECKLIST DEL LANZAMIENTO.
 *
 * El alumno pone una fecha y le sale el calendario entero. No decide
 * cuándo hacer cada cosa: eso ya lo decidió el método. Lo único que
 * hace aquí es tachar.
 *
 * Las tareas que el método fija no se pueden mover. El resto sí, y se
 * ve cuáles son: si todo se pudiera mover, nada tendría autoridad.
 */
export function Checklist({ launchId, datos }: { launchId: string; datos: Datos }) {
  const [pendiente, empezar] = useTransition()
  const [error, setError] = useState<string | null>(null)
  // Solo se abre la fase por la que va. Treinta y ocho tareas de golpe
  // son un muro, y ninguna de las de dentro de tres semanas ayuda hoy.
  const [abierta, setAbierta] = useState<string | null>(datos.faseActual)

  const alternar = (t: TareaConFecha) =>
    empezar(async () => {
      setError(null)
      const r = await marcarTarea(launchId, t.id, !t.hecha)
      if (!r.ok) setError(r.error ?? 'No se ha podido guardar')
    })

  const mover = (t: TareaConFecha, dias: number) =>
    empezar(async () => {
      setError(null)
      const r = await moverTarea(launchId, t.id, dias)
      if (!r.ok) setError(r.error ?? 'No se ha podido mover')
    })

  return (
    <div className="space-y-5">
      {error && (
        <p className="rounded-lg bg-status-red-bg px-4 py-3 text-[12.5px] text-status-red">
          {error}
        </p>
      )}

      {datos.fases.map((fase) => {
        const viva = abierta === fase.id
        const hechas = fase.tareas.filter((t) => t.hecha).length
        const cerrada = hechas === fase.tareas.length

        return (
        <section
          key={fase.id}
          className="overflow-hidden rounded-2xl border border-neutral-200 bg-cream"
        >
          <button
            type="button"
            onClick={() => setAbierta(viva ? null : fase.id)}
            aria-expanded={viva}
            className="flex w-full items-start gap-4 px-8 py-6 text-left transition-colors hover:bg-neutral-50"
          >
            <span
              className={`mt-px text-[11px] leading-none transition-transform ${
                viva ? 'rotate-90' : ''
              } ${cerrada ? 'text-salvaje' : 'text-neutral-400'}`}
              aria-hidden
            >
              ▶
            </span>
            <span
              aria-hidden
              className="mt-[3px] h-[11px] w-[11px] flex-shrink-0 rounded-[3px]"
              style={{ background: fase.color }}
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
                {fase.nombre}
              </span>
              {viva && (
                <span className="mt-2 block max-w-2xl text-[12.5px] leading-[1.6] text-neutral-500">
                  {fase.proposito}
                </span>
              )}
            </span>
            <span
              className={`flex-shrink-0 text-[12px] font-semibold ${
                cerrada ? 'text-salvaje' : 'text-neutral-400'
              }`}
            >
              {cerrada ? '✓ hecha' : `${hechas} de ${fase.tareas.length}`}
            </span>
          </button>

          {viva && (
          <ul className="divide-y divide-neutral-200 px-8 pb-7">
            {fase.tareas.map((t) => (
              <li key={t.id} className="flex items-start gap-4 py-4 first:pt-0">
                <button
                  type="button"
                  onClick={() => alternar(t)}
                  disabled={pendiente}
                  aria-pressed={t.hecha}
                  className={`mt-px flex h-[22px] w-[22px] flex-shrink-0 items-center justify-center rounded-md border text-[12px] transition-colors ${
                    t.hecha
                      ? 'border-salvaje bg-salvaje text-white'
                      : 'border-neutral-300 bg-off-white hover:border-salvaje'
                  }`}
                >
                  {t.hecha ? '✓' : ''}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span
                      className={`text-[14px] font-semibold ${
                        t.hecha ? 'text-neutral-400 line-through' : 'text-neutral-900'
                      }`}
                    >
                      {t.titulo}
                    </span>
                    {!t.propuesto && (
                      <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-nivel-marca-deep">
                        fecha del método
                      </span>
                    )}
                  </div>

                  {t.porQue && (
                    <p className="mt-1 text-[12px] leading-[1.55] text-neutral-500">
                      {t.porQue}
                    </p>
                  )}

                  {/* Una tarea puede llevar a una pantalla de dentro o
                      a una herramienta de fuera, como una plantilla de
                      Canva. Lo de fuera se abre en otra pestaña, para
                      que no pierda el plan de vista, y sin prefetch,
                      que no es nuestro. */}
                  {t.ruta && !t.hecha && (
                    t.ruta.startsWith('http') ? (
                      <a
                        href={t.ruta}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-[12px] font-semibold text-salvaje underline underline-offset-2 hover:text-salvaje-deep"
                      >
                        {t.textoRuta ?? 'Hacerlo ahora'} ↗
                      </a>
                    ) : (
                      <Link
                        href={t.ruta}
                        prefetch
                        className="mt-2 inline-block text-[12px] font-semibold text-salvaje underline underline-offset-2 hover:text-salvaje-deep"
                      >
                        {t.textoRuta ?? 'Hacerlo ahora'} →
                      </Link>
                    )
                  )}
                </div>

                <div className="flex-shrink-0 text-right">
                  <Cuando t={t} hayFecha={datos.hayFecha} />
                  {t.propuesto && datos.hayFecha && (
                    <div className="mt-1.5 flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => mover(t, t.diasReales - 1)}
                        disabled={pendiente}
                        title="Un día antes"
                        className="text-[13px] leading-none text-neutral-400 transition-colors hover:text-salvaje"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        onClick={() => mover(t, t.diasReales + 1)}
                        disabled={pendiente}
                        title="Un día después"
                        className="text-[13px] leading-none text-neutral-400 transition-colors hover:text-salvaje"
                      >
                        ›
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
          )}
        </section>
        )
      })}
    </div>
  )
}

/** La fecha, y cuánto falta, en dos líneas cortas. */
function Cuando({ t, hayFecha }: { t: TareaConFecha; hayFecha: boolean }) {
  if (!hayFecha) {
    return (
      <span className="text-[11.5px] text-neutral-400">
        {t.diasReales < 0 ? `${-t.diasReales} días antes` : `día ${t.diasReales + 1}`}
      </span>
    )
  }

  const vencida = t.faltan != null && t.faltan < 0 && !t.hecha
  const hoy = t.faltan === 0

  return (
    <span className="block">
      <span
        className={`block text-[13px] font-semibold ${
          t.hecha
            ? 'text-neutral-400'
            : vencida
              ? 'text-status-red'
              : hoy
                ? 'text-nivel-marca-deep'
                : 'text-neutral-900'
        }`}
      >
        {t.fecha ? DIA.format(t.fecha) : '—'}
      </span>
      <span className="block text-[10.5px] text-neutral-500">
        {t.hecha
          ? 'hecho'
          : hoy
            ? 'hoy'
            : t.faltan != null && t.faltan > 0
              ? `en ${t.faltan} d`
              : t.faltan != null
                ? `hace ${-t.faltan} d`
                : ''}
        {t.movida && ' · movida'}
      </span>
    </span>
  )
}
