'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Panel } from '@/shared/components/ui/Panel'
import { cerrarCiclo } from '../cerrarCiclo'

/**
 * EL CIERRE DEL LANZAMIENTO.
 *
 * Solo aparece cuando el evento ya pasó. Antes de eso, cerrar no
 * significa nada, y un botón que no significa nada acaba pulsándose.
 *
 * Pide confirmación en dos tiempos, no porque se pueda perder algo,
 * sino porque cerrar un lanzamiento es un momento del programa y no un
 * clic más. Que se lea lo que se conserva antes de pulsar.
 */
export function CierreCiclo({ launchId }: { launchId: string }) {
  const [seguro, setSeguro] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cerrando, empezar] = useTransition()
  const router = useRouter()

  const cerrar = () =>
    empezar(async () => {
      const r = await cerrarCiclo(launchId)
      if (!r.ok) setError(r.error ?? 'No se pudo cerrar')
      else router.refresh()
    })

  return (
    <Panel borde="oro" className="mt-5" interior="px-9 py-7">
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-400">
        Tu evento ya pasó
      </p>
      <h2 className="mt-3 max-w-xl text-[21px] font-bold leading-[1.25] tracking-[-0.015em] text-neutral-900">
        Cierra este lanzamiento y pon la siguiente fecha
      </h2>

      {!seguro ? (
        <>
          <p className="mt-3 max-w-lg text-[13.5px] leading-[1.7] text-neutral-500">
            Antes de cerrar,{' '}
            <Link
              href="/post-lanzamiento"
              prefetch
              className="font-semibold text-salvaje underline decoration-salvaje/30 underline-offset-2"
            >
              mete tus números
            </Link>
            . Si no los tienes a mano, se cierra igual y los completas después.
          </p>
          <button
            type="button"
            onClick={() => setSeguro(true)}
            className="bg-metal-oro mt-6 rounded-lg px-6 py-3 text-[13px] font-bold"
          >
            Cerrar mi lanzamiento
          </button>
        </>
      ) : (
        <>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-nivel-marca-deep">
                Se queda contigo
              </p>
              <ul className="mt-2.5 space-y-1 text-[13px] text-neutral-600">
                <li>Tu avatar y tu oferta</li>
                <li>Tu marca y tu presentación</li>
                <li>Tu ficha y tu sitio entre Los Salvajes</li>
                <li>Los números de este lanzamiento, en resultados</li>
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                Empieza de cero
              </p>
              <ul className="mt-2.5 space-y-1 text-[13px] text-neutral-600">
                <li>La fecha de tu evento</li>
                <li>Tu plan de acción</li>
                <li>La cuenta de leads del ciclo</li>
              </ul>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={cerrar}
              disabled={cerrando}
              className="bg-metal-oro rounded-lg px-6 py-3 text-[13px] font-bold disabled:opacity-45"
            >
              {cerrando ? 'Cerrando…' : 'Cerrar y empezar el siguiente'}
            </button>
            <button
              type="button"
              onClick={() => setSeguro(false)}
              className="text-[12.5px] font-semibold text-neutral-500 hover:text-neutral-900"
            >
              Ahora no
            </button>
            {error && <span className="text-[12px] text-status-red">{error}</span>}
          </div>
        </>
      )}
    </Panel>
  )
}
