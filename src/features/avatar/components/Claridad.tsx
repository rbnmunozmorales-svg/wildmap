'use client'

import { useState, useTransition } from 'react'
import { guardarRespuesta, generarFicha } from '../acciones'
import { PASOS, faltan, type FichaAvatar, type Respuestas } from '../claridad'

/**
 * CLARIDAD DE AVATAR.
 *
 * Antes esta pantalla tenía dos botones de "Regenerar con IA" y nada
 * más: le pedía a una máquina que se inventara a su cliente ideal.
 * Lo que salía era una ficha bonita que no describía a nadie.
 *
 * Ahora responde él las 6 preguntas de la hoja de Rubén, y la IA
 * entra al final para ordenar lo suyo, no para sustituirlo.
 */
export function Claridad({
  inicial,
  ficha,
}: {
  inicial: Respuestas
  ficha: FichaAvatar | null
}) {
  const [r, setR] = useState<Respuestas>(inicial)
  const [estado, setEstado] = useState<string | null>(null)
  const [generando, setGenerando] = useState(false)
  const [, empezar] = useTransition()

  const pendientes = faltan(r)
  const respondidas = Object.values(r).filter((v) => (v ?? '').trim()).length

  const guardar = (id: string, valor: string) =>
    empezar(async () => {
      const res = await guardarRespuesta(id, valor)
      if (!res.ok) setEstado(res.error ?? 'No se pudo guardar')
    })

  const marcar = (id: string, opcion: string) => {
    const actuales = (r[id] ?? '').split(', ').filter(Boolean)
    const nuevas = actuales.includes(opcion)
      ? actuales.filter((x) => x !== opcion)
      : [...actuales, opcion]
    const valor = nuevas.join(', ')
    setR({ ...r, [id]: valor })
    guardar(id, valor)
  }

  const generar = () =>
    empezar(async () => {
      setGenerando(true)
      setEstado(null)
      const res = await generarFicha()
      setGenerando(false)
      if (!res.ok) return setEstado(res.error ?? 'No se pudo')
      location.reload()
    })

  return (
    <div className="mx-auto max-w-[820px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-8">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 3 · Fundamentos
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Claridad de avatar
        </h1>
        <p className="mt-2.5 max-w-[52ch] text-[14px] leading-[1.7] text-neutral-500">
          No estás rellenando un formulario. Estás definiendo a la persona a la
          que vas a ayudar, que es el pilar de todo lo demás. Responde con
          calma y con una persona concreta en la cabeza, no con un grupo.
        </p>
      </header>

      {PASOS.map((paso) => (
        <section key={paso.numero} className="mb-7">
          <div className="mb-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">
              Paso {paso.numero} de 6 · {paso.nombre}
            </p>
            <h2 className="mt-1.5 text-[18px] font-bold tracking-[-0.015em] text-neutral-900">
              {paso.titulo}
            </h2>
            <p className="mt-1 text-[13px] leading-[1.6] text-neutral-500">
              {paso.entradilla}
            </p>
          </div>

          <div className="grid gap-4 rounded-2xl border border-neutral-200 bg-white p-6">
            {paso.preguntas.map((q) => (
              <div key={q.id}>
                <label className="block">
                  <span className="text-[13px] font-semibold text-neutral-900">
                    {q.texto}
                  </span>
                  <span className="ml-2 text-[11.5px] text-neutral-400">{q.ayuda}</span>

                  {q.opciones ? (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {q.opciones.map((o) => {
                        const puesta = (r[q.id] ?? '').split(', ').includes(o)
                        return (
                          <button
                            key={o}
                            type="button"
                            onClick={() => marcar(q.id, o)}
                            className={`rounded-full border px-3.5 py-1.5 text-[12.5px] transition-colors ${
                              puesta
                                ? 'border-salvaje bg-salvaje-faint font-semibold text-salvaje-deep'
                                : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
                            }`}
                          >
                            {o}
                          </button>
                        )
                      })}
                    </div>
                  ) : q.largo ? (
                    <textarea
                      rows={2}
                      value={r[q.id] ?? ''}
                      onChange={(e) => setR({ ...r, [q.id]: e.target.value })}
                      onBlur={(e) => guardar(q.id, e.target.value)}
                      className="mt-2 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] leading-[1.6] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
                    />
                  ) : (
                    <input
                      value={r[q.id] ?? ''}
                      onChange={(e) => setR({ ...r, [q.id]: e.target.value })}
                      onBlur={(e) => guardar(q.id, e.target.value)}
                      className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
                    />
                  )}
                </label>
              </div>
            ))}
          </div>
        </section>
      ))}

      {/* ── GENERAR SU FICHA ── */}
      <div className="rounded-2xl border border-neutral-200 bg-cream p-7">
        <h2 className="text-[18px] font-bold tracking-[-0.015em] text-neutral-900">
          {ficha ? 'Tu ficha de avatar' : 'Cuando termines'}
        </h2>
        <p className="mt-2 max-w-[54ch] text-[13.5px] leading-[1.65] text-neutral-600">
          Con tus respuestas se arma tu ficha: su retrato, su mundo interno, la
          creencia que la mantiene atascada, sus cuatro objeciones con lo que
          hay detrás de cada una, seis frases con sus palabras exactas y cinco
          ganchos listos para grabar esta semana.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={generar}
            disabled={pendientes.length > 0 || generando}
            className="bg-metal-verde rounded-lg px-6 py-3 text-[13px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {generando ? 'Armando tu ficha…' : ficha ? 'Rehacerla con lo de ahora' : 'Crear mi ficha'}
          </button>
          <span className="text-[12.5px] text-neutral-500">
            {pendientes.length > 0
              ? `Te faltan ${pendientes.length} de las importantes`
              : `${respondidas} respuestas puestas`}
          </span>
          {estado && <span className="text-[12.5px] text-[#8c2b1f]">{estado}</span>}
        </div>
      </div>

      {ficha && <Ficha f={ficha} />}
    </div>
  )
}

function Ficha({ f }: { f: FichaAvatar }) {
  return (
    <div className="mt-6 grid gap-4">
      <Bloque titulo="Su retrato">
        <p className="text-[14.5px] leading-[1.7] text-neutral-700">{f.retrato}</p>
      </Bloque>

      <Bloque titulo="Su mundo interno">
        <p className="text-[14.5px] leading-[1.7] text-neutral-700">{f.mundo_interno}</p>
      </Bloque>

      <Bloque titulo="La creencia que hay que romper">
        <p className="font-display text-[19px] font-bold leading-[1.35] text-salvaje-deep">
          {f.creencia_clave}
        </p>
      </Bloque>

      <Bloque titulo="Sus objeciones, y lo que hay detrás">
        <div className="grid gap-4">
          {f.objeciones.map((o) => (
            <div key={o.objecion} className="border-l-2 border-neutral-200 pl-4">
              <p className="text-[14px] font-bold text-neutral-900">“{o.objecion}”</p>
              <p className="mt-1 text-[13px] text-neutral-500">
                En realidad quiere decir: {o.detras}
              </p>
              <p className="mt-1.5 text-[13.5px] leading-[1.6] text-neutral-700">
                {o.respuesta}
              </p>
            </div>
          ))}
        </div>
      </Bloque>

      <Bloque titulo="Habla así, con sus palabras">
        <ul className="grid gap-2">
          {f.voz_textual.map((v) => (
            <li key={v} className="text-[14px] italic leading-[1.6] text-neutral-700">
              “{v}”
            </li>
          ))}
        </ul>
      </Bloque>

      <Bloque titulo="Cinco ganchos para esta semana">
        <ol className="grid gap-2.5">
          {f.ganchos.map((g, i) => (
            <li key={g} className="flex gap-3 text-[14px] leading-[1.5] text-neutral-800">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-[11.5px] font-bold text-neutral-500">
                {i + 1}
              </span>
              {g}
            </li>
          ))}
        </ol>
      </Bloque>
    </div>
  )
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-7">
      <p className="mb-3.5 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
        {titulo}
      </p>
      {children}
    </section>
  )
}
