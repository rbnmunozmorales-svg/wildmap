'use client'

import { useState, useTransition } from 'react'
import { guardarElecciones } from '../actions'
import { completarElecciones, type Brandbook, type EleccionesMarca } from '../esquema'
import { PESTANAS, type IdPestana } from '../pestanas'
import { Caja, Campo, Propuesta, Sugerido } from './piezas'

/** Lo que aparecera aqui cuando el alumno genere su marca. */
function PorGenerar({ que }: { que: string }) {
  return (
    <p className="text-[13px] leading-[1.6] text-neutral-500">
      {que} sale de la IA. Contesta las cuatro preguntas de arriba y
      genera tu marca, y aparecerá aquí.
    </p>
  )
}

/**
 * EL BLOQUE DE MARCA, en seis pestañas.
 *
 * La IA propone; aquí se decide. Esa frontera es el punto entero: sin
 * ella el alumno se queda con quince colores y cinco Factores X, que
 * es justo la falta de claridad que veníamos a resolver.
 *
 * Se guarda todo junto, no pestaña a pestaña, porque las decisiones se
 * sostienen entre sí: el enemigo depende del propósito y las tres
 * palabras dependen de los dos.
 */
export function Marca({
  launchId,
  brandbook: b,
  inicial,
  clienteIdeal,
  promesa,
}: {
  /**
   * Puede no haberlo todavia. Las pestañas se ven IGUAL sin el: la
   * estructura de la marca es la misma la haya generado o no, y
   * esconderla hasta despues de generar dejaba al alumno delante de un
   * formulario sin saber a donde llevaba.
   */
  launchId: string
  brandbook: Brandbook | null
  inicial: EleccionesMarca | null
  clienteIdeal: Record<string, unknown> | null
  promesa: string | null
}) {
  const [e, setE] = useState(() => completarElecciones(inicial))
  const [pestana, setPestana] = useState<IdPestana>('proposito')
  const [pendiente, empezar] = useTransition()
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)

  const set = <K extends keyof EleccionesMarca>(k: K, v: EleccionesMarca[K]) => {
    setE((p) => ({ ...p, [k]: v }))
    setAviso(null)
  }

  const enLista = (k: 'tresPalabras' | 'bau', i: number, v: string) =>
    setE((p) => {
      const copia = [...p[k]]
      copia[i] = v
      return { ...p, [k]: copia }
    })

  const guardar = () =>
    empezar(async () => {
      const r = await guardarElecciones(launchId, e)
      setAviso(
        r.ok
          ? { ok: true, texto: 'Guardado. Esta es tu marca.' }
          : { ok: false, texto: r.error ?? 'No se ha podido guardar' },
      )
    })

  const actual = PESTANAS.find((p) => p.id === pestana)!

  return (
    <div>
      {/* ── LAS PESTAÑAS ── */}
      <nav className="flex flex-wrap gap-1.5 border-b border-neutral-200 pb-4">
        {PESTANAS.map((p) => {
          const viva = p.id === pestana
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPestana(p.id)}
              className={`rounded-lg px-3.5 py-2 text-[12.5px] transition-all ${
                viva
                  ? 'bg-salvaje-deep font-bold text-white'
                  : 'text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              {p.nombre}
            </button>
          )
        })}
      </nav>

      <header className="mt-7">
        <h2 className="text-[21px] font-bold tracking-[-0.015em] text-neutral-900">
          {actual.titulo}
        </h2>
        <p className="mt-1.5 text-[13px] text-neutral-500">{actual.apoyo}</p>
      </header>

      <div className="mt-6 space-y-5">
        {/* ═══ 1 · PROPÓSITO ═══ */}
        {pestana === 'proposito' && (
          <Caja
            titulo="Tu ADN"
            apoyo="Una frase cada uno, sin pulir. Si no pudieras cobrar por esto, ¿lo harías igual?"
          >
            <div className="space-y-7">
              <div>
                <Campo
                  etiqueta="Propósito"
                  ayuda="Tu razón profunda"
                  valor={e.proposito}
                  alCambiar={(v) => set('proposito', v)}
                  filas={2}
                />
                {b && (
                  <Sugerido
                    texto={b.adn.proposito}
                    alUsar={() => set('proposito', b.adn.proposito)}
                  />
                )}
              </div>
              <div>
                <Campo
                  etiqueta="Misión"
                  ayuda="Lo que haces cada día"
                  valor={e.mision}
                  alCambiar={(v) => set('mision', v)}
                  filas={2}
                />
                {b && (
                  <Sugerido texto={b.adn.mision} alUsar={() => set('mision', b.adn.mision)} />
                )}
              </div>
              <div>
                <Campo
                  etiqueta="Visión"
                  ayuda="El mundo que dejas detrás"
                  valor={e.vision}
                  alCambiar={(v) => set('vision', v)}
                  filas={2}
                />
                {b && (
                  <Sugerido texto={b.adn.vision} alUsar={() => set('vision', b.adn.vision)} />
                )}
              </div>
            </div>
          </Caja>
        )}

        {/* ═══ 2 · MARCA INTERNA ═══ */}
        {pestana === 'interna' && (
          <>
            <Caja
              titulo="Tu cliente ideal"
              apoyo="Viene de Fundamentos. No se toca aquí: si cambia, cambia allí."
            >
              {clienteIdeal && Object.keys(clienteIdeal).length > 0 ? (
                <dl className="grid gap-4 sm:grid-cols-2">
                  {Object.entries(clienteIdeal).map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                        {k.replace(/_/g, ' ')}
                      </dt>
                      <dd className="mt-1 text-[12.5px] leading-[1.6] text-neutral-700">
                        {/* El avatar guarda listas. Volcarlas con
                            JSON.stringify sacaba corchetes y comillas
                            en pantalla, que es basura de programador
                            delante de un coach. */}
                        {Array.isArray(v) ? (
                          <ul className="space-y-1">
                            {v.map((x, i) => (
                              <li key={i}>· {String(x)}</li>
                            ))}
                          </ul>
                        ) : typeof v === 'object' && v !== null ? (
                          <ul className="space-y-1">
                            {Object.entries(v as Record<string, unknown>).map(
                              ([sk, sv]) => (
                                <li key={sk}>
                                  <span className="text-neutral-500">
                                    {sk.replace(/_/g, ' ')}:
                                  </span>{' '}
                                  {String(sv)}
                                </li>
                              ),
                            )}
                          </ul>
                        ) : (
                          String(v)
                        )}
                      </dd>
                    </div>
                  ))}
                  {promesa && (
                    <div className="sm:col-span-2">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                        tu promesa
                      </dt>
                      <dd className="mt-1 text-[12.5px] leading-[1.6] text-neutral-700">
                        {promesa}
                      </dd>
                    </div>
                  )}
                </dl>
              ) : (
                <p className="text-[13px] text-neutral-500">
                  Todavía no has cerrado tu avatar en Fundamentos. Hazlo allí y
                  aparecerá aquí.
                </p>
              )}
            </Caja>

            <Caja
              titulo="Tu Factor X"
              apoyo="¿Qué es lo que solo tú puedes decir? Elige el que más verdad tenga, o escribe el tuyo. Solo uno."
            >
              {b ? (
                <div className="mb-4 space-y-2">
                  {b.factorX.ejemplos.map((x) => (
                    <Propuesta
                      key={x}
                      texto={x}
                      activa={e.factorX === x}
                      alElegir={() => set('factorX', x)}
                    />
                  ))}
                </div>
              ) : (
                <div className="mb-4">
                  <PorGenerar que="La lista de ejemplos" />
                </div>
              )}
              <div>
                <Campo
                  etiqueta="El tuyo"
                  valor={e.factorX}
                  alCambiar={(v) => set('factorX', v)}
                  marcador="O escríbelo con tus palabras"
                />
              </div>
            </Caja>

            <Caja
              titulo="Tu enemigo común"
              apoyo="¿Contra qué se posiciona tu marca? Contra algo con nombre y apellidos. Agradar a todos te hace invisible."
            >
              {b ? (
                <div className="mb-4 space-y-2">
                  {b.enemigoComun.ejemplos.map((x) => (
                    <Propuesta
                      key={x}
                      texto={x}
                      activa={e.enemigo === x}
                      alElegir={() => set('enemigo', x)}
                    />
                  ))}
                </div>
              ) : (
                <div className="mb-4">
                  <PorGenerar que="La lista de ejemplos" />
                </div>
              )}
              <div>
                <Campo
                  etiqueta="El tuyo"
                  valor={e.enemigo}
                  alCambiar={(v) => set('enemigo', v)}
                  marcador="O escríbelo con tus palabras"
                />
              </div>
            </Caja>

            <Caja
              titulo="Tus tres palabras"
              apoyo="El filtro maestro. Todo tu contenido pasará por aquí."
            >
              <div className="grid gap-4 sm:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <Campo
                    key={i}
                    etiqueta={`Palabra ${i + 1}`}
                    ayuda={b?.tresPalabras[i]?.significado}
                    valor={e.tresPalabras[i]}
                    alCambiar={(v) => enLista('tresPalabras', i, v)}
                    marcador={b?.tresPalabras[i]?.palabra}
                  />
                ))}
              </div>
              {b && (
                <button
                  type="button"
                  onClick={() =>
                    set(
                      'tresPalabras',
                      [0, 1, 2].map((i) => b.tresPalabras[i]?.palabra ?? ''),
                    )
                  }
                  className="mt-4 text-[12px] font-semibold text-nivel-marca-deep underline underline-offset-2"
                >
                  Usar las tres que propone la IA
                </button>
              )}
            </Caja>

            <Caja
              titulo="Tu mensaje"
              apoyo="La idea que repites siempre. «Yo creo que ___. Por eso ayudo a ___ a ___.»"
            >
              <Campo
                etiqueta="Tu frase"
                valor={e.mensaje}
                alCambiar={(v) => set('mensaje', v)}
                filas={3}
                marcador="Yo creo que…"
              />
            </Caja>
          </>
        )}

        {/* ═══ 3 · HISTORIA ═══ */}
        {pestana === 'historia' && (
          <>
            <Caja
              titulo="Tu historia en tres actos"
              apoyo="En primera persona, para leerla en voz alta. Escenas, no resúmenes."
            >
              <div className="space-y-7">
                {(
                  [
                    ['historiaDeDonde', 'De dónde', 'El punto de partida', b?.historia3Actos.deDonde],
                    ['historiaQueCambio', 'Qué cambió', 'La decisión, el giro', b?.historia3Actos.queCambio],
                    ['historiaDondeEstas', 'Dónde estás', 'Lo que ahora puedes dar', b?.historia3Actos.dondeEstas],
                  ] as const
                ).map(([clave, etiqueta, ayuda, sugerencia]) => (
                  <div key={clave}>
                    <Campo
                      etiqueta={etiqueta}
                      ayuda={ayuda}
                      valor={e[clave]}
                      alCambiar={(v) => set(clave, v)}
                      filas={3}
                    />
                    {sugerencia && (
                      <Sugerido texto={sugerencia} alUsar={() => set(clave, sugerencia)} />
                    )}
                  </div>
                ))}
              </div>
            </Caja>

            <Caja
              titulo="Tu baúl"
              apoyo="Cinco anécdotas que te marcaron. Son la materia prima de todo tu contenido, y solo las tienes tú."
            >
              <div className="space-y-4">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Campo
                    key={i}
                    etiqueta={`Anécdota ${i + 1}`}
                    valor={e.bau[i]}
                    alCambiar={(v) => enLista('bau', i, v)}
                    filas={2}
                    marcador="Un momento concreto, con lugar y fecha si la recuerdas"
                  />
                ))}
              </div>
            </Caja>
          </>
        )}

        {/* ═══ 4 · MARCA EXTERNA ═══ */}
        {pestana === 'externa' && !b && (
          <Caja titulo="Tus colores" apoyo="Un color por papel. Cinco decisiones.">
            <PorGenerar que="Tu paleta, tu tipografía y tu foto de perfil" />
          </Caja>
        )}
        {pestana === 'externa' && b && (
          <>
            <Caja
              titulo="Tus colores"
              apoyo="Un color por papel. Cinco decisiones. Quince colores no son una paleta."
            >
              <div className="space-y-6">
                {b.paleta.map((rol) => (
                  <div key={rol.rol}>
                    <div className="flex flex-wrap items-baseline gap-x-2.5">
                      <span className="text-[13px] font-bold text-neutral-900">
                        {rol.rol}
                      </span>
                      <span className="text-[11.5px] text-neutral-500">{rol.uso}</span>
                    </div>
                    <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                      {rol.opciones.map((op) => {
                        const activa = e.paleta[rol.rol] === op.hex
                        return (
                          <button
                            key={op.hex}
                            type="button"
                            onClick={() =>
                              set('paleta', { ...e.paleta, [rol.rol]: op.hex })
                            }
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
            </Caja>

            <Caja titulo="Tu tipografía" apoyo="Fuentes reales de Google Fonts">
              <div className="grid gap-4 sm:grid-cols-3">
                {(
                  [
                    ['Titulares', b.tipografia.display],
                    ['Cuerpo', b.tipografia.cuerpo],
                    ['Firma', b.tipografia.firma],
                  ] as const
                ).map(([papel, f]) => (
                  <div key={papel} className="rounded-xl border border-neutral-200 bg-off-white p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                      {papel}
                    </p>
                    <p className="mt-2 text-[16px] font-bold text-neutral-900">{f.nombre}</p>
                    <p className="mt-1.5 text-[11.5px] leading-[1.55] text-neutral-500">
                      {f.razon}
                    </p>
                  </div>
                ))}
              </div>
            </Caja>

            <Caja titulo="Tu foto de perfil" apoyo={b.fotoPerfil.tipClave}>
              <dl className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ['Tipo', b.fotoPerfil.tipo],
                    ['Fondo', b.fotoPerfil.fondo],
                    ['Actitud', b.fotoPerfil.actitud],
                    ['Luz', b.fotoPerfil.iluminacion],
                    ['Encuadre', b.fotoPerfil.encuadre],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                      {k}
                    </dt>
                    <dd className="mt-1 text-[12.5px] leading-[1.6] text-neutral-700">{v}</dd>
                  </div>
                ))}
              </dl>
            </Caja>
          </>
        )}

        {/* ═══ 5 · SISTEMA DE CONTENIDO ═══ */}
        {pestana === 'contenido' && !b && (
          <Caja titulo="Tus tres pilares" apoyo="Tus tres conversaciones.">
            <PorGenerar que="Tus pilares, tu formato y tu cadencia" />
          </Caja>
        )}
        {pestana === 'contenido' && b && (
          <>
            <Caja titulo="Tus tres pilares" apoyo={b.pilaresMarca.principio}>
              <div className="grid gap-4 sm:grid-cols-3">
                {b.pilaresMarca.pilares.map((p) => (
                  <div key={p.nombre} className="rounded-xl border border-neutral-200 bg-off-white p-5">
                    <h3 className="text-[14px] font-bold text-neutral-900">{p.nombre}</h3>
                    <p className="mt-1.5 text-[12px] leading-[1.6] text-neutral-500">
                      {p.descripcion}
                    </p>
                    <ul className="mt-4 space-y-1.5">
                      {p.temas.map((t) => (
                        <li key={t} className="text-[12.5px] leading-[1.5] text-neutral-700">
                          · {t}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 border-t border-neutral-200 pt-3 text-[11.5px] leading-[1.5] text-neutral-500">
                      {p.porQueTeReconocen}
                    </p>
                  </div>
                ))}
              </div>
            </Caja>

            <Caja
              titulo="Tu ritmo"
              apoyo="El formato que dominas y una cadencia que puedas sostener meses, no dos semanas."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Campo
                    etiqueta="Tu formato principal"
                    valor={e.formato}
                    alCambiar={(v) => set('formato', v)}
                    marcador={b.sistemaContenido.formato}
                  />
                  <Sugerido
                    texto={`${b.sistemaContenido.formato}. ${b.sistemaContenido.porQueEseFormato}`}
                    alUsar={() => set('formato', b.sistemaContenido.formato)}
                  />
                </div>
                <div>
                  <Campo
                    etiqueta="Tu cadencia"
                    valor={e.cadencia}
                    alCambiar={(v) => set('cadencia', v)}
                    marcador={b.sistemaContenido.cadencia}
                  />
                  <Sugerido
                    texto={b.sistemaContenido.cadencia}
                    alUsar={() => set('cadencia', b.sistemaContenido.cadencia)}
                  />
                </div>
              </div>
              <p className="mt-6 border-t border-neutral-200 pt-5 text-[13px] leading-[1.6] text-neutral-700">
                <span className="font-semibold">Esta semana: </span>
                {b.sistemaContenido.primerPaso}
              </p>
            </Caja>
          </>
        )}

        {/* ═══ 6 · PERFIL ═══ */}
        {pestana === 'perfil' && !b && (
          <Caja titulo="Tu perfil" apoyo="Donde todo se vuelve visible.">
            <PorGenerar que="Tu bio, tus posts fijados y tus destacadas" />
          </Caja>
        )}
        {pestana === 'perfil' && b && (
          <>
            <Caja titulo="Tu bio" apoyo="Cuatro líneas, listas para pegar">
              <div className="rounded-xl border border-neutral-200 bg-off-white p-5">
                {[b.bio.linea1, b.bio.linea2, b.bio.linea3, b.bio.linea4].map((l) => (
                  <p key={l} className="text-[13.5px] leading-[1.7] text-neutral-900">
                    {l}
                  </p>
                ))}
              </div>
              <p className="mt-3 text-[12px] text-neutral-500">
                En el enlace: {b.bio.linkBio}
              </p>
            </Caja>

            <Caja titulo="Tus tres posts fijados" apoyo="Tu portada de venta">
              <div className="space-y-4">
                {b.postsFijados.map((p) => (
                  <div key={p.tipo} className="rounded-xl border border-neutral-200 bg-off-white p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                      {p.tipo}
                    </p>
                    <p className="mt-2.5 text-[14px] font-bold leading-[1.4] text-neutral-900">
                      {p.hook}
                    </p>
                    <p className="mt-1.5 text-[11.5px] text-neutral-500">{p.objetivo}</p>
                    <ul className="mt-4 space-y-1.5">
                      {p.estructura.map((x) => (
                        <li key={x} className="text-[12.5px] leading-[1.5] text-neutral-700">
                          · {x}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 border-t border-neutral-200 pt-3 text-[12.5px] leading-[1.6] text-neutral-700">
                      {p.cierre}
                    </p>
                  </div>
                ))}
              </div>
            </Caja>

            <Caja titulo="Tus seis destacadas" apoyo="Una por cada nivel de relación">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {b.destacadas.map((d) => (
                  <div key={d.nombre} className="rounded-xl border border-neutral-200 bg-off-white p-4">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[18px] leading-none">{d.emoji}</span>
                      <span className="text-[12.5px] font-bold uppercase tracking-[0.1em] text-neutral-900">
                        {d.nombre}
                      </span>
                    </div>
                    <p className="mt-2.5 text-[11.5px] leading-[1.5] text-neutral-500">
                      {d.concepto}
                    </p>
                    <p className="mt-2 text-[12.5px] leading-[1.55] text-neutral-700">
                      {d.contenido}
                    </p>
                  </div>
                ))}
              </div>
            </Caja>
          </>
        )}
      </div>

      {/* ── GUARDAR, siempre a mano ── */}
      <div className="sticky bottom-0 mt-8 flex flex-wrap items-center gap-4 border-t border-neutral-200 bg-off-white/95 py-5 backdrop-blur">
        <button
          type="button"
          onClick={guardar}
          disabled={pendiente}
          className="rounded-lg bg-salvaje-deep px-6 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-salvaje disabled:opacity-50"
        >
          {pendiente ? 'Guardando…' : 'Guardar mi marca'}
        </button>
        {aviso && (
          <span className={`text-[12.5px] ${aviso.ok ? 'text-salvaje' : 'text-status-red'}`}>
            {aviso.texto}
          </span>
        )}
      </div>
    </div>
  )
}
