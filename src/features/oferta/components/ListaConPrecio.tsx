'use client'

import { useState, useTransition } from 'react'
import { guardarPartidasOferta } from '../services/ofertaService'
import { euros, sumar, type Partida } from '../precios'

/**
 * UNA LISTA DE COSAS CON SU PRECIO.
 *
 * La usan el paso 5 (los entregables) y el paso 6 (los bonus). Antes
 * los dos eran una caja de texto suelta, y por eso el desglose de
 * precios no se podía montar: no había forma de saber dónde acababa un
 * entregable y empezaba el siguiente, ni cuánto valía cada uno.
 *
 * El precio de cada línea no es un adorno contable. Es lo que la sala
 * ve sumarse delante de sus ojos antes de oír lo que cuesta, y es la
 * diferencia entre un precio que parece caro y uno que parece poco.
 */
export function ListaConPrecio({
  launchId,
  ancla,
  campo,
  numero,
  titulo,
  ayuda,
  iniciales,
}: {
  launchId: string
  /** El ancla a la que salta el aviso del final de la página. */
  ancla: string
  campo: 'entregables' | 'bonus'
  numero: number
  titulo: string
  ayuda: string
  iniciales: Partida[]
}) {
  const [filas, setFilas] = useState<Partida[]>(
    iniciales.length ? iniciales : [{ titulo: '', descripcion: '', precio: null }],
  )
  const [guardado, setGuardado] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pendiente, empezar] = useTransition()

  const cambiar = (i: number, c: Partial<Partida>) => {
    setFilas((f) => f.map((x, n) => (n === i ? { ...x, ...c } : x)))
    setGuardado(false)
  }
  const quitar = (i: number) => {
    setFilas((f) => f.filter((_, n) => n !== i))
    setGuardado(false)
  }
  const anadir = () => {
    setFilas((f) => [...f, { titulo: '', descripcion: '', precio: null }])
    setGuardado(false)
  }

  function guardar() {
    setError(null)
    empezar(async () => {
      const limpias = filas.filter((f) => f.titulo.trim())
      const res = await guardarPartidasOferta(launchId, campo, limpias)
      if (res.success) {
        setFilas(limpias.length ? limpias : [{ titulo: '', descripcion: '', precio: null }])
        setGuardado(true)
      } else {
        setError(res.error ?? 'Error al guardar')
      }
    })
  }

  const conNombre = filas.filter((f) => f.titulo.trim())
  const sinPrecio = conNombre.filter((f) => f.precio == null).length
  const total = sumar(conNombre)

  return (
    <article id={ancla} className="block-card scroll-mt-24">
      <header className="block-head">
        <div className="flex items-start gap-2.5">
          <span className="block-num">{numero}</span>
          <div className="min-w-0">
            <span className="block-name">{titulo}</span>
            <p className="mt-1 text-[12px] font-normal normal-case leading-[1.5] tracking-normal text-nivel-marca-light">
              {ayuda}
            </p>
          </div>
        </div>
      </header>

      <div className="block-body">
        <div className="space-y-2">
          {filas.map((f, i) => (
            <div
              key={i}
              className="grid gap-2 rounded-[10px] border border-neutral-100 bg-off-white p-3 sm:grid-cols-[1fr_9rem_2rem] sm:items-start"
            >
              <div className="space-y-1.5">
                <input
                  value={f.titulo}
                  onChange={(e) => cambiar(i, { titulo: e.target.value })}
                  placeholder={
                    campo === 'bonus'
                      ? 'Nombre del bonus'
                      : 'Nombre del entregable'
                  }
                  className="block w-full rounded-sm border border-neutral-200 bg-white px-2.5 py-1.5 text-[14px] font-semibold text-neutral-900 focus:border-salvaje focus:outline-none"
                />
                <input
                  value={f.descripcion}
                  onChange={(e) => cambiar(i, { descripcion: e.target.value })}
                  placeholder="A dónde le lleva esto (una línea)"
                  className="block w-full rounded-sm border border-neutral-200 bg-white px-2.5 py-1.5 text-[12.5px] text-neutral-700 focus:border-salvaje focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-1.5 rounded-sm border border-neutral-200 bg-white px-2.5 py-1.5 focus-within:border-salvaje">
                <input
                  inputMode="decimal"
                  value={f.precio ?? ''}
                  onChange={(e) => {
                    const v = e.target.value.replace(/[^\d.,]/g, '')
                    cambiar(i, {
                      precio: v === '' ? null : Number(v.replace(/\./g, '').replace(',', '.')),
                    })
                  }}
                  placeholder="Precio"
                  className="w-full bg-transparent text-right text-[14px] tabular-nums text-neutral-900 focus:outline-none"
                />
                <span className="text-[13px] text-neutral-400">€</span>
              </label>

              <button
                type="button"
                onClick={() => quitar(i)}
                aria-label="Quitar esta línea"
                className="h-8 w-8 shrink-0 rounded-md border border-neutral-200 bg-white text-[15px] text-neutral-400 transition-colors hover:border-neutral-300 hover:text-neutral-700"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={anadir}
          className="mt-2.5 rounded-md border border-dashed border-neutral-300 px-3 py-1.5 text-[12.5px] font-semibold text-neutral-500 transition-colors hover:border-neutral-400 hover:text-neutral-800"
        >
          + añadir {campo === 'bonus' ? 'bonus' : 'entregable'}
        </button>

        {conNombre.length > 0 && (
          <div className="mt-3.5 flex flex-wrap items-baseline justify-between gap-2 border-t border-neutral-200 pt-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-400">
              Suma de este bloque
            </span>
            <span className="text-[16px] font-bold tabular-nums text-neutral-900">
              {euros(total)}
            </span>
          </div>
        )}

        {sinPrecio > 0 && (
          <p className="mt-2 text-[12px] text-status-orange">
            {sinPrecio === 1
              ? 'Falta el precio de una línea.'
              : `Faltan los precios de ${sinPrecio} líneas.`}{' '}
            Sin todos los precios no se puede montar el desglose del paso 7.
          </p>
        )}

        {error && <p className="mt-2 text-[12px] text-status-red">{error}</p>}
      </div>

      <footer className="block-foot">
        <button
          type="button"
          onClick={guardar}
          disabled={pendiente || guardado}
          className="btn-primary btn-sm disabled:opacity-50"
        >
          {pendiente ? 'Guardando…' : guardado ? 'Guardado' : 'Guardar'}
        </button>
      </footer>
    </article>
  )
}
