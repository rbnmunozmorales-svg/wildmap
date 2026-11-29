'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { guardarMensaje, type MensajeListo } from '../servicio'
import { FASES, PALANCAS, REGLA_MADRE } from '../plan'

/**
 * EL CALENTAMIENTO, MENSAJE A MENSAJE.
 *
 * Veintiún mensajes con su día, su hora y su texto ya relleno con los
 * datos de su evento. No se envían desde aquí: se copian y se pegan en
 * su grupo.
 *
 * Y no se envían desde aquí a propósito. Automatizar envíos de
 * WhatsApp con un número personal es la forma más rápida de que se lo
 * cierren, y el peor momento para que eso pase es la semana de su
 * lanzamiento. Un botón de copiar no le cierra la cuenta a nadie.
 */
export function Calentamiento({
  inicial,
  falta,
}: {
  inicial: MensajeListo[]
  falta: string[]
}) {
  const [m, setM] = useState(inicial)
  const [abierto, setAbierto] = useState<string | null>(null)
  const [copiado, setCopiado] = useState<string | null>(null)
  const [estado, setEstado] = useState<string | null>(null)
  const [, empezar] = useTransition()

  const cambiar = (id: string, texto: string) =>
    setM(m.map((x) => (x.id === id ? { ...x, texto } : x)))

  const guardar = (id: string, texto: string) =>
    empezar(async () => {
      const r = await guardarMensaje(id, texto)
      setEstado(r.ok ? 'Guardado' : (r.error ?? 'No se pudo guardar'))
      setTimeout(() => setEstado(null), 1800)
    })

  /**
   * Copiar sin enseñar.
   *
   * El encargo de la imagen son veinte líneas de instrucciones que
   * nadie tiene que leer: se copian y se pegan en ChatGPT junto a una
   * foto suya. Enseñarlo en pantalla solo daría la sensación de que
   * hay algo más que hacer.
   */
  const copiar = (clave: string, texto: string) => {
    navigator.clipboard.writeText(texto)
    setCopiado(clave)
    setTimeout(() => setCopiado(null), 1600)
  }

  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 8 · Calentamiento
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Qué escribir en tu grupo
        </h1>
        <p className="mt-2.5 text-[14px] leading-[1.7] text-neutral-500">
          Todo lo que necesitas para aumentar la asistencia a tu evento y
          aumentar tus ventas una vez finalice.
        </p>
        <p className="mt-3 text-[14px] leading-[1.7] text-neutral-500">
          Cada mensaje lleva su día y su hora y ya viene con los datos de tu
          evento dentro, pero revisa cada texto, modifícalo para adaptar el
          tono a tu comunicación y déjalo listo para copiar y pegar.
        </p>

        {/* LA REGLA MADRE.
            Va destacada porque es lo único que sigue sirviendo cuando
            cambie de evento o de nicho. Las plantillas se gastan, esto
            no. */}
        <p className="mt-5 border-l-2 border-neutral-900 pl-4 text-[14px] font-semibold leading-[1.6] text-neutral-900">
          {REGLA_MADRE}
        </p>
        <p className="mt-2 pl-4 text-[12.5px] leading-[1.6] text-neutral-500">
          Cada mensaje de abajo lleva escrita la palanca psicológica que mueve
          para que entiendas el porqué, y así puedas escribir los tuyos propios
          aunque cambies de evento.
        </p>
      </header>

      {falta.length > 0 && (
        <div className="mb-6 rounded-xl border border-neutral-200 bg-white px-6 py-5">
          <p className="text-[12.5px] font-bold text-neutral-900">
            Los mensajes salen a medias porque te falta
          </p>
          <ul className="mt-2.5 grid gap-1.5">
            {falta.map((f) => (
              <li key={f} className="flex items-start gap-2 text-[13px] text-neutral-600">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-300" />
                {f}
              </li>
            ))}
          </ul>
          <Link
            href="/mi-lanzamiento/evento"
            prefetch
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-salvaje-deep px-5 py-2.5 text-[12.5px] font-bold text-white"
          >
            Completar mi evento
            <span aria-hidden className="text-[11px] opacity-60">→</span>
          </Link>
        </div>
      )}

      <div className="grid gap-8">
        {FASES.map((f) => {
          const suyos = m.filter((x) => x.fase === f.id)
          return (
            <section key={f.id}>
              <div className="mb-3 flex items-baseline gap-3">
                <h2 className="text-[17px] font-bold tracking-[-0.015em] text-neutral-900">
                  {f.nombre}
                </h2>
                <p className="text-[12px] text-neutral-400">{f.cuando}</p>
              </div>

              <div className="grid gap-2.5">
                {suyos.map((x) => {
                  const abre = abierto === x.id
                  return (
                    <article
                      key={x.id}
                      className="overflow-hidden rounded-xl border border-neutral-200 bg-white"
                    >
                      <div className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setAbierto(abre ? null : x.id)}
                          className="flex min-w-0 flex-1 items-baseline gap-3 text-left"
                        >
                          <span className="text-[12.5px] font-bold text-neutral-900">
                            {x.titulo}
                          </span>
                          <span className="truncate text-[11.5px] text-neutral-400">
                            {x.fecha ?? 'sin fecha'}
                            {x.hora ? ` · ${x.hora}` : ''}
                          </span>
                          <span className="shrink-0 rounded-full border border-neutral-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
                            {PALANCAS[x.palanca].nombre}
                          </span>
                          {x.propio && (
                            <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-500">
                              tuyo
                            </span>
                          )}
                        </button>

                        {x.encargo && (
                          <button
                            type="button"
                            title="Copia el encargo y pégalo en ChatGPT junto a una foto tuya"
                            onClick={() => copiar(`${x.id}-img`, x.encargo!)}
                            className="shrink-0 rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2 text-[12px] font-semibold text-neutral-600 transition-colors hover:border-neutral-300"
                          >
                            {copiado === `${x.id}-img` ? 'Copiado' : 'Prompt de imagen'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => copiar(x.id, x.texto)}
                          className="bg-metal-verde shrink-0 rounded-lg px-4 py-2 text-[12px] font-bold text-white"
                        >
                          {copiado === x.id ? 'Copiado' : 'Copiar'}
                        </button>
                      </div>

                      {abre && (
                        <div className="border-t border-neutral-200 bg-cream px-5 py-5">
                          <p className="text-[12px] leading-[1.6] text-neutral-500">
                            {x.proposito}
                          </p>

                          {/* LO QUE SE APRENDE, no lo que se copia.
                              La plantilla sirve para este evento. La
                              palanca y la fórmula sirven para todos los
                              que haga en su vida. */}
                          <div className="mt-3.5 grid gap-2.5 rounded-lg border border-neutral-200 bg-white px-4 py-3.5 sm:grid-cols-2">
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                                Qué palanca mueve
                              </p>
                              <p className="mt-1 text-[12.5px] font-bold text-neutral-900">
                                {PALANCAS[x.palanca].nombre}
                              </p>
                              <p className="mt-0.5 text-[12px] leading-[1.55] text-neutral-500">
                                {PALANCAS[x.palanca].que}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                                La fórmula
                              </p>
                              <p className="mt-1 text-[12.5px] leading-[1.6] text-neutral-700">
                                {x.formula}
                              </p>
                            </div>
                          </div>

                          {x.encuesta && (
                            <div className="mt-3.5 rounded-lg border border-neutral-900 bg-neutral-900 px-4 py-4 text-white">
                              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">
                                Encuesta de WhatsApp
                              </p>
                              <p className="mt-2 text-[13.5px] font-bold leading-[1.45]">
                                {x.encuesta.pregunta}
                              </p>
                              <ul className="mt-2.5 space-y-1">
                                {x.encuesta.opciones.map((o, i) => (
                                  <li
                                    key={i}
                                    className="text-[13px] leading-[1.6] text-white/80"
                                  >
                                    {String.fromCharCode(65 + i)} · {o}
                                  </li>
                                ))}
                              </ul>
                              <button
                                type="button"
                                onClick={() =>
                                  copiar(
                                    `${x.id}-enc`,
                                    [x.encuesta!.pregunta, ...x.encuesta!.opciones].join('\n'),
                                  )
                                }
                                className="mt-3.5 rounded-lg bg-white px-4 py-2 text-[12px] font-bold text-neutral-900"
                              >
                                {copiado === `${x.id}-enc`
                                  ? 'Copiada'
                                  : 'Copiar pregunta y opciones'}
                              </button>
                              <p className="mt-2.5 text-[11.5px] leading-[1.55] text-white/50">
                                En WhatsApp: el clip 📎 de la caja de escribir,
                                Encuesta. Pega la pregunta y cada opción en su
                                línea. El mensaje de arriba va aparte, justo
                                antes.
                              </p>
                            </div>
                          )}

                          <textarea
                            rows={Math.min(16, x.texto.split('\n').length + 2)}
                            value={x.texto}
                            onChange={(e) => cambiar(x.id, e.target.value)}
                            onBlur={() => guardar(x.id, x.texto)}
                            className="mt-3 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-4 py-3 text-[13.5px] leading-[1.7] text-neutral-900 outline-none focus:border-salvaje focus:bg-white"
                          />
                          <p className="mt-2 text-[11.5px] text-neutral-400">
                            Lo que hay entre corchetes lo escribes tú. Si borras
                            todo y lo dejas vacío, vuelve el texto de fábrica.
                          </p>
                          {x.encargo && (
                            <p className="mt-2 text-[11.5px] leading-[1.55] text-neutral-400">
                              Este lleva imagen. Pulsa «Prompt de imagen», abre
                              ChatGPT, pega y adjunta una foto tuya. Sale con
                              los colores de tu marca.
                            </p>
                          )}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>

      <div className="mt-9 flex flex-wrap items-center gap-4 border-t border-neutral-200 pt-7">
        <Link
          href="/camino"
          prefetch
          className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
        >
          ← Volver a tu camino
        </Link>
        <span className="text-[12px] text-neutral-400">{estado ?? 'Se guarda solo'}</span>
      </div>
    </div>
  )
}
