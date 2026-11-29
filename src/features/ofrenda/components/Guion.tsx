'use client'

import { useCallback, useRef, useState, useTransition } from 'react'
import { textoDelEstado, useGuardadoSolo } from '@/shared/hooks/useGuardadoSolo'
import { guardarGuion } from '../actions'
import { FASES, cuentaPreguntas, type Guion as TGuion } from '../metodo'

/**
 * EL GUION DE LA LLAMADA.
 *
 * Dos estados, y el que manda es el de LEER. Esta pantalla se abre con
 * el cliente al teléfono, así que lo primero que tiene que aparecer es
 * el guion listo para seguir, no un formulario. Editar es la excepción,
 * no la puerta de entrada.
 *
 * Las preguntas las escribe cada uno. Aquí solo están las fases y para
 * qué sirve cada una.
 */
export function Guion({
  launchId,
  inicial,
}: {
  launchId: string
  inicial: TGuion
}) {
  const vacio = cuentaPreguntas(inicial) === 0
  const [guion, setGuion] = useState<TGuion>(inicial)
  const [editando, setEditando] = useState(vacio)
  const [pendiente, empezar] = useTransition()
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)

  const preguntas = (letra: string) => guion[letra] ?? []

  const cambiar = (letra: string, i: number, texto: string) =>
    setGuion((g) => {
      const lista = [...(g[letra] ?? [])]
      lista[i] = texto
      return { ...g, [letra]: lista }
    })

  const añadir = (letra: string) =>
    setGuion((g) => ({ ...g, [letra]: [...(g[letra] ?? []), ''] }))

  const quitar = (letra: string, i: number) =>
    setGuion((g) => ({
      ...g,
      [letra]: (g[letra] ?? []).filter((_, j) => j !== i),
    }))

  /**
   * SE GUARDA SOLO MIENTRAS ESCRIBE.
   *
   * El guion son veintiuna preguntas. Escribirlas y perderlas por
   * cambiar de módulo sin pulsar el botón no puede pasar. El botón
   * sigue ahí porque además cierra el editor.
   */
  const ultimoGuardado = useRef(JSON.stringify(inicial))
  const escribirEnLaBase = useCallback(
    async (texto: string) => {
      const r = await guardarGuion(launchId, JSON.parse(texto) as TGuion)
      if (r.ok) {
        ultimoGuardado.current = texto
        return { ok: true as const }
      }
      return { ok: false as const, error: r.error ?? 'No se ha podido guardar' }
    },
    [launchId],
  )

  const solo = useGuardadoSolo({
    valor: JSON.stringify(guion),
    guardado: ultimoGuardado.current,
    guardar: escribirEnLaBase,
    activo: editando,
  })

  const guardar = () =>
    empezar(async () => {
      const r = await guardarGuion(launchId, guion)
      if (!r.ok) {
        setAviso({ ok: false, texto: r.error ?? 'No se ha podido guardar' })
        return
      }
      // Se limpia lo vacío también aquí, para que al volver a leer se
      // vea exactamente lo que se ha guardado y no una línea fantasma.
      setGuion((g) =>
        Object.fromEntries(
          Object.entries(g).map(([l, ps]) => [l, ps.filter((p) => p.trim())]),
        ),
      )
      setAviso(null)
      setEditando(false)
    })

  const total = cuentaPreguntas(guion)

  // ─────────────────────────  LEER  ─────────────────────────
  if (!editando) {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-[12px] text-neutral-500">
            {total} {total === 1 ? 'pregunta' : 'preguntas'} · tu guion
          </p>
          <button
            type="button"
            onClick={() => setEditando(true)}
            className="rounded-lg border border-neutral-200 bg-off-white px-4 py-2 text-[12.5px] font-semibold text-neutral-900 transition-colors hover:border-salvaje"
          >
            Editar guion
          </button>
        </div>

        {/* Grande y con aire. Esto se lee de reojo mientras hablas, no
            se estudia. */}
        <div className="mt-7 space-y-3">
          {FASES.map((fase) => {
            const lista = preguntas(fase.letra).filter((p) => p.trim())
            if (!lista.length) return null
            return (
              <section
                key={fase.letra}
                className="rounded-2xl border border-neutral-200 bg-cream px-8 py-6"
              >
                <div className="flex items-baseline gap-3">
                  <span className="bg-oro-tinta bg-clip-text text-[19px] font-black leading-none text-transparent">
                    {fase.letra}
                  </span>
                  <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-neutral-900">
                    {fase.nombre}
                  </h2>
                </div>
                <ol className="mt-4 space-y-3.5">
                  {lista.map((p, i) => (
                    <li key={i} className="flex gap-3.5">
                      <span className="mt-[3px] w-[14px] flex-shrink-0 text-right text-[11.5px] font-bold text-neutral-300">
                        {i + 1}
                      </span>
                      <span className="text-[15.5px] leading-[1.6] text-neutral-900">
                        {p}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )
          })}
        </div>
      </div>
    )
  }

  // ─────────────────────────  ESCRIBIR  ─────────────────────────
  return (
    <div>
      <p className="text-[13px] leading-[1.7] text-neutral-500">
        Las fases son fijas, las preguntas las escribes tú. Una pregunta
        prestada suena a cuestionario; una tuya, con las palabras de tu
        cliente, suena a conversación.
      </p>

      <div className="mt-7 space-y-3">
        {FASES.map((fase) => (
          <section
            key={fase.letra}
            className="rounded-2xl border border-neutral-200 bg-cream px-8 py-6"
          >
            <div className="flex items-baseline gap-3.5">
              <span className="bg-oro-tinta bg-clip-text text-[24px] font-black leading-none text-transparent">
                {fase.letra}
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold tracking-[-0.01em] text-neutral-900">
                  {fase.nombre}
                </h2>
                <p className="mt-0.5 text-[12px] text-neutral-500">
                  {fase.proposito}
                </p>
              </div>
            </div>

            <p className="mt-4 border-l-2 border-nivel-marca-light pl-3.5 text-[12.5px] leading-[1.6] text-neutral-600">
              {fase.ayuda}
            </p>

            <div className="mt-5 space-y-2.5">
              {preguntas(fase.letra).map((p, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <textarea
                    value={p}
                    onChange={(e) => cambiar(fase.letra, i, e.target.value)}
                    onBlur={solo.guardarYa}
                    rows={2}
                    placeholder="Escribe tu pregunta…"
                    className="min-w-0 flex-1 resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] leading-[1.6] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
                  />
                  <button
                    type="button"
                    onClick={() => quitar(fase.letra, i)}
                    aria-label="Quitar esta pregunta"
                    className="mt-2 flex-shrink-0 px-1.5 text-[15px] leading-none text-neutral-300 transition-colors hover:text-status-red"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => añadir(fase.letra)}
              className="mt-3.5 text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
            >
              + Añadir pregunta
            </button>
          </section>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={guardar}
          disabled={pendiente}
          className="rounded-lg bg-salvaje-deep px-6 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-salvaje disabled:opacity-50"
        >
          {pendiente ? 'Guardando…' : 'Guardar y ver mi guion'}
        </button>
        {/* Se guarda solo, y se dice. */}
        <span
          className={`text-[12.5px] ${solo.estado === 'error' ? 'text-[#8c2b1f]' : 'text-neutral-400'}`}
        >
          {solo.error ?? textoDelEstado(solo.estado)}
        </span>
        {!vacio && (
          <button
            type="button"
            onClick={() => {
              // Ahora que se guarda solo, deshacer tiene que ESCRIBIR lo
              // de antes. Si solo lo repusiera en pantalla, la base se
              // quedaría con lo nuevo y el botón mentiría.
              setGuion(inicial)
              void escribirEnLaBase(JSON.stringify(inicial))
              setEditando(false)
              setAviso(null)
            }}
            className="text-[12.5px] font-semibold text-neutral-500 transition-colors hover:text-neutral-900"
          >
            Volver a como estaba
          </button>
        )}
        {aviso && (
          <span
            className={`text-[12.5px] ${aviso.ok ? 'text-salvaje' : 'text-status-red'}`}
          >
            {aviso.texto}
          </span>
        )}
      </div>
    </div>
  )
}
