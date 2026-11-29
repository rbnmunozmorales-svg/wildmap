'use client'

import { useRef, useState, useTransition } from 'react'
import { guardarMision, guardarRespuestas, proponerMisiones, type Mision } from '../acciones'
import { EJEMPLO, ESTRUCTURA, MINIMO, PREGUNTAS, contestadas, type Respuestas } from '../preguntas'

/**
 * MI MISIÓN.
 *
 * Seis preguntas, dos propuestas y una frase. Y en ningún sitio pone
 * que esto sea un ejercicio del programa, porque no lo es: es la frase
 * con la que va a decidir el resto.
 *
 * Las respuestas se guardan solas al salir de cada casilla. Un botón de
 * guardar en una pantalla de seis preguntas largas es una forma elegante
 * de perder lo escrito.
 */
export function MiMision({ inicial }: { inicial: Mision }) {
  const [r, setR] = useState<Respuestas>(inicial.respuestas)
  const [mision, setMision] = useState(inicial.mision)
  const [versiones, setVersiones] = useState<string[]>([])
  const [estado, setEstado] = useState<string | null>(null)
  const [pensando, empezar] = useTransition()
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null)

  const decir = (t: string) => {
    setEstado(t)
    setTimeout(() => setEstado(null), 2600)
  }

  const escribir = (id: string, v: string) => {
    const nuevo = { ...r, [id]: v }
    setR(nuevo)
    if (reloj.current) clearTimeout(reloj.current)
    reloj.current = setTimeout(() => void guardarRespuestas(nuevo), 900)
  }

  const proponer = () =>
    empezar(async () => {
      setVersiones([])
      const res = await proponerMisiones()
      if (!res.ok) return decir(res.error ?? 'No se pudo')
      setVersiones(res.versiones ?? [])
    })

  const guardar = (texto: string) =>
    empezar(async () => {
      setMision(texto)
      const res = await guardarMision(texto)
      decir(res.ok ? 'Guardada. Ya sale en tu ficha.' : (res.error ?? 'No se pudo guardar'))
    })

  const hechas = contestadas(r)

  return (
    <div className="mx-auto max-w-[760px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-8">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Brújula
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Mi misión
        </h1>
        <p className="mt-4 max-w-[58ch] text-[14px] leading-[1.75] text-neutral-500">
          Esto va mucho más allá de tu negocio. Va del legado que dejarás cuando
          todo funcione.
        </p>
      </header>

      {/* LA MISIÓN, CUANDO YA LA TIENE. Arriba y en grande, porque es a
          lo que se vuelve, no algo que se rellena una vez. */}
      {mision && (
        <section className="mb-9 rounded-2xl border border-neutral-200 bg-cream px-7 py-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
            La tuya
          </p>
          <p className="mt-3 text-[17px] leading-[1.65] text-neutral-900">{mision}</p>
        </section>
      )}

      <section>
        <div className="space-y-7">
          {PREGUNTAS.map((p, i) => (
            <label key={p.id} className="block">
              <span className="flex gap-3">
                <span className="mt-[3px] text-[12px] font-bold tabular-nums text-salvaje">
                  {i + 1}
                </span>
                <span>
                  <span className="block text-[15px] font-bold leading-[1.45] text-neutral-900">
                    {p.texto}
                  </span>
                  <span className="mt-1 block text-[12.5px] leading-[1.6] text-neutral-400">
                    {p.ayuda}
                  </span>
                </span>
              </span>
              <textarea
                rows={3}
                value={r[p.id] ?? ''}
                onChange={(e) => escribir(p.id, e.target.value)}
                onBlur={() => void guardarRespuestas(r)}
                className="mt-3 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-3 text-[14px] leading-[1.6] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
              />
            </label>
          ))}
        </div>
      </section>

      <section className="mt-10 border-t border-neutral-200 pt-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
          Tu frase
        </p>
        <p className="mt-2 text-[13px] leading-[1.7] text-neutral-500">
          Empieza siempre por <strong className="text-neutral-700">Mi misión es ayudar a…</strong>{' '}
          y suele tener esta forma, aunque manda lo que hayas contestado:
        </p>
        <p className="mt-3 rounded-lg bg-cream px-4 py-3 text-[13px] leading-[1.7] text-neutral-600">
          {ESTRUCTURA}
        </p>

        <details className="mt-3">
          <summary className="cursor-pointer list-none text-[12.5px] font-bold text-salvaje-deep">
            <span className="mr-1.5">›</span>Ver la de Rubén, para coger el tamaño
          </summary>
          <p className="mt-3 border-l-2 border-neutral-200 pl-4 text-[13.5px] italic leading-[1.7] text-neutral-600">
            {EJEMPLO}
          </p>
        </details>

        <button
          type="button"
          onClick={proponer}
          disabled={pensando || hechas < MINIMO}
          className="bg-salvaje-deep mt-6 rounded-lg px-6 py-3 text-[13.5px] font-bold text-white disabled:opacity-40"
        >
          {pensando
            ? 'Escribiendo…'
            : versiones.length
              ? 'Proponme otras dos'
              : 'Escríbeme dos versiones'}
        </button>
        <p className="mt-2.5 text-[12px] leading-[1.6] text-neutral-400">
          {hechas < MINIMO && `Te faltan ${MINIMO - hechas} preguntas por contestar. `}
          O escríbela tú directamente aquí abajo, sin pasar por esto.
        </p>

        {versiones.length > 0 && (
          <div className="mt-7 space-y-4">
            {versiones.map((v, i) => (
              <div key={i} className="rounded-xl border border-neutral-200 bg-off-white px-5 py-5">
                <p className="text-[15px] leading-[1.7] text-neutral-900">{v}</p>
                <button
                  type="button"
                  onClick={() => guardar(v)}
                  className="mt-4 rounded-lg border border-nivel-marca-light bg-nivel-marca-faint px-4 py-2 text-[12.5px] font-bold text-nivel-marca-deep"
                >
                  Me quedo con esta
                </button>
              </div>
            ))}
            <p className="text-[12.5px] leading-[1.7] text-neutral-400">
              Elige la que más se te parezca y después retócala abajo.
            </p>
          </div>
        )}

        <div className="mt-8">
          {/* AQUÍ SE ESCRIBE O SE RETOCA, Y LAS DOS COSAS VALEN IGUAL.
              Quien ya la tiene clara no debería tener que pasar por las
              seis preguntas ni por la IA para poder escribirla. */}
          <label className="block">
            <span className="text-[13px] font-bold text-neutral-900">
              Mi misión
            </span>
            <span className="mt-1 block text-[12.5px] leading-[1.6] text-neutral-400">
              Escríbela tú, o retoca la que hayas elegido arriba. Ninguna es
              tuya hasta que le cambias algo.
            </span>
            <textarea
              rows={4}
              value={mision}
              onChange={(e) => setMision(e.target.value)}
              placeholder="Mi misión es ayudar a…"
              className="mt-2 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-3 text-[15px] leading-[1.7] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
            />
          </label>
          <button
            type="button"
            onClick={() => guardar(mision)}
            disabled={pensando}
            className="bg-metal-verde mt-4 rounded-lg px-6 py-3 text-[13.5px] font-bold text-white disabled:opacity-50"
          >
            Guardar mi misión
          </button>
          <p className="mt-3 text-[12px] leading-[1.6] text-neutral-400">
            Sale en tu ficha, para que los demás salvajes sepan a qué has venido.
          </p>
        </div>
      </section>

      {estado && (
        <p className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-neutral-900 px-5 py-2.5 text-[12.5px] font-semibold text-white shadow-lg">
          {estado}
        </p>
      )}
    </div>
  )
}
