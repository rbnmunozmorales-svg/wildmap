'use client'

import { useState, useTransition } from 'react'
import { guardarElecciones } from '../actions'
import { completarElecciones, type Brandbook, type EleccionesMarca } from '../esquema'
import { SECCIONES, type IdSeccion } from '../pestanas'
import { Caja, Campo, Propuesta, Sugerido } from './piezas'

/** Lo que aparecerá aquí cuando el alumno genere su marca. */
function PorGenerar({ que }: { que: string }) {
  return (
    <p className="text-[13px] leading-[1.6] text-neutral-500">
      {que} sale de la IA. Ve a{' '}
      <a
        href="/marca/quien"
        className="font-semibold text-salvaje underline underline-offset-2"
      >
        Quién eres
      </a>
      , contesta las cuatro preguntas y genera tu marca.
    </p>
  )
}

/**
 * EL BLOQUE DE MARCA, en tres decisiones.
 *
 * Eran seis apartados y cuatro de ellos no se decidían, se leían. Una
 * marca personal se sostiene sobre tres cosas: a quién le hablas (eso
 * ya está en Fundamentos), qué solo tú puedes decir, y contra qué vas.
 * Los pilares, la paleta y la bio son CONSECUENCIA de esas tres, no
 * decisiones a su mismo nivel, y tenerlas juntas era lo que quitaba
 * claridad.
 *
 * La IA propone; aquí se decide. Se guarda todo junto, no sección a
 * sección, porque las decisiones se sostienen entre sí.
 */
export function Marca({
  launchId,
  brandbook: b,
  inicial,
  clienteIdeal,
  promesa,
  seccion,
}: {
  launchId: string
  /** Puede no haberlo todavía. Las secciones se ven igual sin él. */
  brandbook: Brandbook | null
  inicial: EleccionesMarca | null
  clienteIdeal: Record<string, unknown> | null
  promesa: string | null
  seccion: IdSeccion
}) {
  const [e, setE] = useState(() => completarElecciones(inicial))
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

  const actual = SECCIONES.find((x) => x.id === seccion)!

  return (
    <div>
      <header>
        <h2 className="text-[21px] font-bold tracking-[-0.015em] text-neutral-900">
          {actual.titulo}
        </h2>
        <p className="mt-1.5 max-w-xl text-[13px] leading-[1.6] text-neutral-500">
          {actual.apoyo}
        </p>
      </header>

      <div className="mt-6 space-y-5">
        {/* ═══════════ ① QUIÉN ERES ═══════════
            Todo lo que solo puede escribir él, y de donde sale lo
            demás. La historia va aquí y no después porque el Factor X
            se extrae de ella. */}
        {seccion === 'quien' && (
          <>
            <Caja
              titulo="Tu ADN"
              apoyo="Una frase cada uno, sin pulir. Si no pudieras cobrar por esto, ¿lo harías igual?"
            >
              <div className="space-y-7">
                {(
                  [
                    ['proposito', 'Propósito', 'Tu razón profunda', b?.adn.proposito],
                    ['mision', 'Misión', 'Lo que haces cada día', b?.adn.mision],
                    ['vision', 'Visión', 'El mundo que dejas detrás', b?.adn.vision],
                  ] as const
                ).map(([clave, etiqueta, ayuda, sugerencia]) => (
                  <div key={clave}>
                    <Campo
                      etiqueta={etiqueta}
                      ayuda={ayuda}
                      valor={e[clave]}
                      alCambiar={(v) => set(clave, v)}
                      filas={2}
                    />
                    {sugerencia && (
                      <Sugerido texto={sugerencia} alUsar={() => set(clave, sugerencia)} />
                    )}
                  </div>
                ))}
              </div>
            </Caja>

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

        {/* ═══════════ ② QUÉ DEFIENDES ═══════════
            La sección que más pesa. Si sale de aquí con esto claro, el
            resto se escribe solo. */}
        {seccion === 'defiendes' && (
          <>
            <Caja
              titulo="A quién le hablas"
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
              <Campo
                etiqueta="El tuyo"
                valor={e.factorX}
                alCambiar={(v) => set('factorX', v)}
                marcador="O escríbelo con tus palabras"
              />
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
              <Campo
                etiqueta="El tuyo"
                valor={e.enemigo}
                alCambiar={(v) => set('enemigo', v)}
                marcador="O escríbelo con tus palabras"
              />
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

        {/* ═══════════ ③ CÓMO APARECES ═══════════
            Consecuencia, no decisión. Lo único que se elige aquí es un
            color por papel; el resto se copia y se pega. */}
        {seccion === 'apareces' && !b && (
          <Caja titulo="Cómo apareces" apoyo="Consecuencia de lo anterior.">
            <PorGenerar que="Tus colores, tus pilares, tu bio, tus posts y tus destacadas" />
          </Caja>
        )}
        {seccion === 'apareces' && b && (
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

            <Caja titulo="Tus tres pilares" apoyo={b.pilaresMarca.principio}>
              <div className="grid gap-4 sm:grid-cols-3">
                {b.pilaresMarca.pilares.map((pil) => (
                  <div key={pil.nombre} className="rounded-xl border border-neutral-200 bg-off-white p-5">
                    <h3 className="text-[14px] font-bold text-neutral-900">{pil.nombre}</h3>
                    <p className="mt-1.5 text-[12px] leading-[1.6] text-neutral-500">
                      {pil.descripcion}
                    </p>
                    <ul className="mt-4 space-y-1.5">
                      {pil.temas.map((t) => (
                        <li key={t} className="text-[12.5px] leading-[1.5] text-neutral-700">
                          · {t}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 border-t border-neutral-200 pt-3 text-[11.5px] leading-[1.5] text-neutral-500">
                      {pil.porQueTeReconocen}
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
                {b.postsFijados.map((post) => (
                  <div key={post.tipo} className="rounded-xl border border-neutral-200 bg-off-white p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                      {post.tipo}
                    </p>
                    <p className="mt-2.5 text-[14px] font-bold leading-[1.4] text-neutral-900">
                      {post.hook}
                    </p>
                    <p className="mt-1.5 text-[11.5px] text-neutral-500">{post.objetivo}</p>
                    <ul className="mt-4 space-y-1.5">
                      {post.estructura.map((x) => (
                        <li key={x} className="text-[12.5px] leading-[1.5] text-neutral-700">
                          · {x}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 border-t border-neutral-200 pt-3 text-[12.5px] leading-[1.6] text-neutral-700">
                      {post.cierre}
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
