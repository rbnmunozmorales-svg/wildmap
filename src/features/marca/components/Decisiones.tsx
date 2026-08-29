'use client'

import { useState, useTransition } from 'react'
import { guardarElecciones } from '../actions'
import { ELECCIONES_VACIAS, type Brandbook, type EleccionesMarca } from '../esquema'

/**
 * DONDE EL ALUMNO DECIDE.
 *
 * La IA propone. Aquí se elige. Esa frontera es el punto entero de la
 * pantalla: sin ella el alumno se queda con quince colores y cinco
 * Factores X, que es exactamente la falta de claridad que veníamos a
 * resolver.
 *
 * Por eso solo hay cuatro decisiones, y todas caben en una tarjeta:
 * qué solo tú puedes decir, contra qué vas, qué repites siempre y de
 * qué color eres.
 */
export function Decisiones({
  launchId,
  brandbook,
  inicial,
}: {
  launchId: string
  brandbook: Brandbook
  inicial: EleccionesMarca | null
}) {
  const [e, setE] = useState<EleccionesMarca>(inicial ?? ELECCIONES_VACIAS)
  const [pendiente, empezar] = useTransition()
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)

  const set = (k: keyof EleccionesMarca, v: string | Record<string, string>) => {
    setE((prev) => ({ ...prev, [k]: v }))
    setAviso(null)
  }

  const elegirColor = (rol: string, hex: string) => {
    setE((prev) => ({ ...prev, paleta: { ...prev.paleta, [rol]: hex } }))
    setAviso(null)
  }

  const guardar = () =>
    empezar(async () => {
      const r = await guardarElecciones(launchId, e)
      setAviso(
        r.ok
          ? { ok: true, texto: 'Guardado. Esta es tu marca.' }
          : { ok: false, texto: r.error ?? 'No se ha podido guardar' },
      )
    })

  const decidido =
    e.factorX.trim() !== '' &&
    e.enemigo.trim() !== '' &&
    Object.keys(e.paleta).length === brandbook.paleta.length

  return (
    <div className="space-y-5">
      {/* ── 1 · EL FACTOR X ── */}
      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          01 · Tu Factor X
        </h2>
        <p className="mt-2 text-[15px] font-bold text-neutral-900">
          {brandbook.factorX.pregunta}
        </p>
        <p className="mt-1.5 text-[12px] text-neutral-500">
          Elige el que más verdad tenga, o escribe el tuyo. Solo uno.
        </p>

        <div className="mt-5 space-y-2">
          {brandbook.factorX.ejemplos.map((x) => (
            <Opcion
              key={x}
              texto={x}
              activa={e.factorX === x}
              alElegir={() => set('factorX', x)}
            />
          ))}
        </div>

        <input
          type="text"
          value={e.factorX}
          onChange={(ev) => set('factorX', ev.target.value)}
          placeholder="O escríbelo con tus palabras"
          className="mt-4 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
        />
      </section>

      {/* ── 2 · EL ENEMIGO ── */}
      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          02 · Tu enemigo común
        </h2>
        <p className="mt-2 text-[15px] font-bold text-neutral-900">
          {brandbook.enemigoComun.pregunta}
        </p>
        <p className="mt-1.5 text-[12px] text-neutral-500">
          Contra algo con nombre y apellidos. Agradar a todos te hace invisible.
        </p>

        <div className="mt-5 space-y-2">
          {brandbook.enemigoComun.ejemplos.map((x) => (
            <Opcion
              key={x}
              texto={x}
              activa={e.enemigo === x}
              alElegir={() => set('enemigo', x)}
            />
          ))}
        </div>

        <input
          type="text"
          value={e.enemigo}
          onChange={(ev) => set('enemigo', ev.target.value)}
          placeholder="O escríbelo con tus palabras"
          className="mt-4 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
        />
      </section>

      {/* ── 3 · EL MENSAJE ── */}
      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          03 · Tu mensaje
        </h2>
        <p className="mt-2 text-[15px] font-bold text-neutral-900">
          La idea que repites siempre
        </p>
        <p className="mt-1.5 text-[12px] text-neutral-500">
          &laquo;Yo creo que ___. Por eso ayudo a ___ a ___.&raquo;
        </p>
        <textarea
          value={e.mensaje}
          onChange={(ev) => set('mensaje', ev.target.value)}
          rows={3}
          placeholder="Yo creo que…"
          className="mt-4 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] leading-[1.6] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
        />
      </section>

      {/* ── 4 · LA PALETA ── */}
      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          04 · Tus colores
        </h2>
        <p className="mt-2 text-[15px] font-bold text-neutral-900">
          Un color por papel. Cinco decisiones.
        </p>
        <p className="mt-1.5 text-[12px] text-neutral-500">
          Quince colores no son una paleta. Cinco sí.
        </p>

        <div className="mt-6 space-y-6">
          {brandbook.paleta.map((rol) => (
            <div key={rol.rol}>
              <div className="flex flex-wrap items-baseline gap-x-2.5">
                <span className="text-[13px] font-bold text-neutral-900">{rol.rol}</span>
                <span className="text-[11.5px] text-neutral-500">{rol.uso}</span>
              </div>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                {rol.opciones.map((op) => {
                  const activa = e.paleta[rol.rol] === op.hex
                  return (
                    <button
                      key={op.hex}
                      type="button"
                      onClick={() => elegirColor(rol.rol, op.hex)}
                      className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-all ${
                        activa
                          ? 'border-salvaje bg-salvaje-faint'
                          : 'border-neutral-200 bg-off-white hover:border-salvaje-pale'
                      }`}
                    >
                      <span
                        className="h-8 w-8 flex-shrink-0 rounded-md border border-black/10"
                        style={{ backgroundColor: op.hex }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-semibold text-neutral-900">
                          {op.nombre}
                        </span>
                        <span className="block text-[11px] uppercase text-neutral-500">
                          {op.hex}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={guardar}
          disabled={pendiente}
          className="rounded-lg bg-salvaje-deep px-6 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-salvaje disabled:opacity-50"
        >
          {pendiente ? 'Guardando…' : 'Guardar mis decisiones'}
        </button>
        {!decidido && (
          <span className="text-[12px] text-neutral-500">
            Te falta elegir Factor X, enemigo y los cinco colores.
          </span>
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

function Opcion({
  texto,
  activa,
  alElegir,
}: {
  texto: string
  activa: boolean
  alElegir: () => void
}) {
  return (
    <button
      type="button"
      onClick={alElegir}
      className={`block w-full rounded-lg border px-4 py-3 text-left text-[13.5px] leading-[1.5] transition-all ${
        activa
          ? 'border-salvaje bg-salvaje-faint font-semibold text-neutral-900'
          : 'border-neutral-200 bg-off-white text-neutral-700 hover:border-salvaje-pale'
      }`}
    >
      {texto}
    </button>
  )
}
