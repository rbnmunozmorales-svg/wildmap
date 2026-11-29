'use client'

import { useState, useTransition } from 'react'
import { saveEvento } from '../services/eventoService'

const LARGA = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/**
 * CUÁNDO ES SU EVENTO.
 *
 * Esto era un formulario de doce campos con takeaways, temario,
 * plazas, días de carrito, precio y early bird. Se fue quedando en
 * dos, y por un motivo: esta pantalla solo lleva lo que necesitan su
 * página de captación y su página de gracias. Ni el precio ni el
 * aforo salen en ninguna de las dos.
 *
 * Lo que ya no se manda NO se borra: el servicio conserva en la base
 * lo que no viene en el envío, así que los datos de lanzamientos
 * anteriores siguen ahí.
 *
 * Y la fecha no es un campo más: de ella salen la cuenta atrás de su
 * página, sus quince piezas de contenido y sus veintiocho tareas.
 */
export function EventoForm({
  launchId,
  initial,
}: {
  launchId: string
  initial: { event_date: string | null; event_time: string | null }
}) {
  const [fecha, setFecha] = useState(initial.event_date?.slice(0, 10) ?? '')
  const [hora, setHora] = useState(initial.event_time ?? '')
  const [estado, setEstado] = useState<'quieto' | 'guardado' | 'error'>('quieto')
  const [error, setError] = useState<string | null>(null)
  const [guardando, empezar] = useTransition()

  const enLetra = fecha ? LARGA.format(new Date(fecha + 'T00:00:00')) : null

  const guardar = () =>
    empezar(async () => {
      setError(null)
      const r = await saveEvento(launchId, {
        event_date: fecha || null,
        event_duration_days: 1,
        event_format: null,
        event_transformation: undefined,
        event_why_attend: undefined,
        event_modules: [],
        event_time: hora || null,
        event_modality: 'online',
      })
      if (r.success) {
        setEstado('guardado')
        setTimeout(() => setEstado('quieto'), 2200)
      } else {
        setEstado('error')
        setError(r.error ?? 'No se pudo guardar')
      }
    })

  const campo =
    'mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream'

  return (
    <section className="rounded-2xl border border-neutral-200 bg-cream p-7">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
        Cuándo es
      </p>
      <p className="mt-2 max-w-xl text-[13px] leading-[1.7] text-neutral-500">
        De esta fecha salen la cuenta atrás de tu página, tus quince piezas de
        contenido y tus veintiocho tareas. Es la única fecha que decides tú.
      </p>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="text-[12.5px] font-bold text-neutral-900">
            Fecha del evento
          </span>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            onBlur={guardar}
            className={campo}
          />
          {enLetra && (
            <p className="mt-1.5 text-[12px] font-bold text-salvaje-deep">{enLetra}</p>
          )}
        </label>

        <label className="block">
          <span className="text-[12.5px] font-bold text-neutral-900">Hora</span>
          <span className="ml-2 text-[11.5px] text-neutral-400">En tu zona horaria</span>
          <input
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            onBlur={guardar}
            className={campo}
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={guardar}
          disabled={guardando}
          className="bg-metal-verde rounded-lg px-6 py-3 text-[13px] font-bold text-white disabled:opacity-50"
        >
          {guardando ? 'Guardando…' : 'Guardar la fecha'}
        </button>
        {estado === 'guardado' && (
          <span className="text-[12.5px] text-neutral-500">Guardado</span>
        )}
        {error && <span className="text-[12.5px] text-[#8c2b1f]">{error}</span>}
      </div>
    </section>
  )
}
