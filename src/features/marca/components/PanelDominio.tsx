'use client'

import { useState, useTransition } from 'react'
import { guardarDominio } from '../dominio'
import { limpiarDominio } from '../tipos'

/**
 * TU DOMINIO.
 *
 * Una sola casilla. Lo que hace falta para que su página deje de
 * vivir en una dirección nuestra y viva en la suya.
 */
export function PanelDominio({ inicial }: { inicial: string }) {
  const [valor, setValor] = useState(inicial)
  const [estado, setEstado] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [guardando, empezar] = useTransition()

  const guardar = () => {
    empezar(async () => {
      const r = await guardarDominio(valor)
      if (r.ok) {
        setValor(r.dominio ?? '')
        setError(null)
        setEstado('Guardado')
        setTimeout(() => setEstado(null), 1800)
      } else {
        setError(r.error ?? 'No se pudo guardar')
      }
    })
  }

  const limpio = limpiarDominio(valor)

  return (
    <div className="mx-auto max-w-[720px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 4 · Marca
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Tu dominio
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          Tu nombre en internet. Cómpralo antes de tener nada montado: es
          barato, tarda cinco minutos y no se recupera si otro se adelanta.
        </p>
      </header>

      <section className="rounded-2xl border border-neutral-200 bg-cream p-7">
        <label className="block">
          <span className="text-[12.5px] font-bold text-neutral-900">
            El dominio que has comprado
          </span>
          <span className="ml-2 text-[11.5px] text-neutral-400">
            Sin https ni www, lo limpiamos solos
          </span>
          <input
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            onBlur={guardar}
            placeholder="tunombre.com"
            className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-3 text-[15px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
          />
        </label>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={guardar}
            disabled={guardando}
            className="bg-metal-verde rounded-lg px-5 py-2.5 text-[13px] font-bold text-white disabled:opacity-50"
          >
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
          {estado && <span className="text-[12px] text-neutral-500">{estado}</span>}
          {error && <span className="text-[12px] text-red-700">{error}</span>}
        </div>

        {limpio && !error && (
          <p className="mt-5 border-t border-neutral-200 pt-5 text-[13px] leading-[1.7] text-neutral-500">
            Guardado como <b className="text-neutral-900">{limpio}</b>. Todavía no
            apunta a tu página de captación: eso se conecta después, y te
            avisamos cuando esté listo para hacerlo.
          </p>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-7">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
          Antes de comprarlo
        </p>
        <ul className="mt-4 grid gap-3 text-[13.5px] leading-[1.6] text-neutral-600">
          <li>Tu nombre, y solo si está cogido, tu nombre con un apellido.</li>
          <li>Punto com siempre que puedas. Es el que la gente teclea sin pensar.</li>
          <li>Ni guiones, ni números, ni palabras que haya que deletrear por teléfono.</li>
          <li>Que se entienda dicho en voz alta. Ese es el examen de verdad.</li>
        </ul>
      </section>
    </div>
  )
}
