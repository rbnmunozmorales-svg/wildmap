'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { marcarCierre, mandarDuda } from '../actions'
import { Panel } from '@/shared/components/ui/Panel'

export interface Cierre {
  visto: boolean
  hecho: boolean
  /** La segunda acción, solo en los módulos que tienen dos. */
  hecho_2: boolean
  sin_dudas: boolean
}

type Campo = keyof Cierre

/** El mismo verde metalizado de los botones. Se repite aquí porque una
 *  casilla no es un botón y no puede heredar su regla de CSS, pero el
 *  color tiene que ser el mismo o parece un descuido. */
const VERDE_METAL =
  'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)'

/**
 * LAS ACCIONES PARA SUPERAR EL MÓDULO.
 *
 * Tres casillas y, si queda una duda, una caja para escribirla.
 *
 * La acción del módulo vive DENTRO de esta lista, no en un panel
 * aparte encima. Tenerla dos veces obligaba a leer lo mismo dos veces
 * y dejaba en duda cuál de las dos mandaba.
 *
 * Antes el módulo se cerraba solo cuando ciertos campos de la base de
 * datos estaban llenos. Era listo y era invisible: se podía terminar un
 * módulo, no avanzar en el camino, y no tener forma de saber por qué.
 * Un sistema que bloquea sin decir la razón no es exigente, es opaco.
 *
 * Sí, se puede marcar sin haberlo hecho. También se puede mentir en un
 * diario. El que se engaña aquí no se queda sin una casilla, se queda
 * sin sus diez mil euros.
 */
/** Una duda suya ya contestada por Rubén, en este módulo. */
const FECHA_CORTA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' })

export interface DudaContestada {
  id: string
  texto: string
  respuesta: string
  cuando: string
}

export function CierreModulo({
  launchId,
  bloque,
  inicial,
  accion,
  hecho,
  hecho2,
  ruta,
  siguiente,
  abiertoYa = false,
  contestadas = [],
}: {
  launchId: string
  bloque: number
  inicial: Cierre
  /** Lo que Rubén ya le ha contestado en este módulo. */
  contestadas?: DudaContestada[]
  /** La acción concreta de este módulo. Es la segunda casilla. */
  accion: string
  /** La acción en primera persona, para la casilla. */
  hecho: string
  /** La segunda acción, si este módulo tiene dos. */
  hecho2?: string
  /** A dónde se va a hacerla, si ya existe esa pantalla. */
  ruta?: string
  /**
   * EL SIGUIENTE MÓDULO.
   *
   * El botón de pasar se pinta aquí dentro, y no en la página, por una
   * razón de segundos: aquí sabemos si las tres casillas están puestas
   * en el mismo instante en que se pulsa la tercera. La página es de
   * servidor, y para enterarse tiene que volver a montarse entera.
   * Antes eso eran varios segundos mirando un botón apagado.
   */
  siguiente?: { nombre: string; ruta: string } | null
  /** Ya estaba abierto antes de entrar (o es el administrador). */
  abiertoYa?: boolean
}) {
  const [c, setC] = useState(inicial)
  const [, empezar] = useTransition()
  const [duda, setDuda] = useState('')
  const [enviada, setEnviada] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // El orden manda: primero se ve, después se hace, y lo de las dudas
  // va al final porque solo se puede responder cuando ya has hecho.
  const casillas: { campo: Campo; texto: string }[] = [
    { campo: 'visto', texto: 'He visto todo el contenido del módulo' },
    { campo: 'hecho', texto: hecho },
    ...(hecho2 ? [{ campo: 'hecho_2' as const, texto: hecho2 }] : []),
    { campo: 'sin_dudas', texto: 'No me queda ninguna duda' },
  ]

  const marcar = (campo: Campo) => {
    const valor = !c[campo]
    setC((p) => ({ ...p, [campo]: valor }))
    empezar(async () => {
      const r = await marcarCierre(launchId, bloque, campo, valor)
      // Si la escritura falla se devuelve la casilla a su sitio. Dejarla
      // marcada mentiría sobre lo que hay guardado.
      if (!r.ok) {
        setC((p) => ({ ...p, [campo]: !valor }))
        setError(r.error ?? 'No se ha podido guardar')
      }
    })
  }

  const enviar = () =>
    empezar(async () => {
      const r = await mandarDuda(launchId, bloque, duda)
      if (!r.ok) return setError(r.error ?? 'No se ha podido enviar')
      setDuda('')
      setEnviada(true)
      setError(null)
    })

  // Se cierra con TODAS las suyas, que son tres o cuatro según el
  // módulo. Sin esto, el de Captación se daba por superado con la
  // campaña sin lanzar.
  const cerrado = casillas.every((x) => c[x.campo])
  const puedePasar = abiertoYa || cerrado

  return (
    <>
    <Panel borde={cerrado ? 'oro' : 'verde'} className="mt-9">
      <h2 className="max-w-xl text-[19px] font-bold leading-[1.3] tracking-[-0.015em] text-neutral-900">
        {cerrado
          ? 'Módulo superado'
          : 'Acciones a Implementar para superar este módulo'}
      </h2>

      <div className="mt-6 space-y-3">
        {casillas.map((x) => (
          <button
            key={x.campo}
            type="button"
            onClick={() => marcar(x.campo)}
            className="flex w-full items-center gap-3.5 rounded-lg border border-neutral-200 bg-off-white px-4 py-3 text-left transition-colors hover:border-salvaje-pale"
          >
            <span
              className={`flex h-[19px] w-[19px] flex-shrink-0 items-center justify-center rounded-[6px] text-[11px] font-bold transition-all ${
                c[x.campo] ? 'text-white' : 'border border-neutral-300 text-transparent'
              }`}
              style={
                c[x.campo]
                  ? {
                      backgroundImage: VERDE_METAL,
                      boxShadow:
                        'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -1px 3px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22)',
                    }
                  : undefined
              }
            >
              ✓
            </span>
            <span
              className={`text-[13.5px] ${
                c[x.campo] ? 'text-neutral-900' : 'text-neutral-600'
              }`}
            >
              {x.texto}
            </span>
          </button>
        ))}
      </div>

      {/* La puerta a la pantalla donde se hace la acción. Va debajo de
          la lista y no dentro de la casilla: un enlace dentro de un
          botón no es HTML válido, y aquí además marcar y hacer son dos
          gestos distintos que no pueden compartir sitio. */}
      {ruta && (
        <Link
          href={ruta}
          prefetch
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-salvaje-deep px-5 py-2.5 text-[12.5px] font-bold text-white"
        >
          Hacerlo ahora
          <span aria-hidden className="text-[11px] opacity-60">
            →
          </span>
        </Link>
      )}

      {/* LO QUE RUBÉN YA TE HA CONTESTADO.
          Va pegado al módulo donde preguntaste, no en un chat. Aquí lo
          vuelves a encontrar justo cuando te hace falta, que es la
          siguiente vez que estás en esta pantalla. */}
      {contestadas.length > 0 && (
        <div className="mt-6 border-t border-neutral-200 pt-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
            {contestadas.length === 1
              ? 'Tu duda, contestada'
              : 'Tus dudas, contestadas'}
          </p>
          <div className="mt-3 space-y-4">
            {contestadas.map((d) => (
              <div key={d.id} className="rounded-xl border border-neutral-200 bg-off-white px-5 py-4">
                <p className="text-[12.5px] italic leading-[1.6] text-neutral-500">
                  “{d.texto}”
                </p>
                <p className="mt-3 whitespace-pre-line text-[13.5px] leading-[1.7] text-neutral-900">
                  {d.respuesta}
                </p>
                <p className="mt-2.5 text-[11px] text-neutral-400">
                  Rubén, el {FECHA_CORTA.format(new Date(d.cuando))}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* La caja de dudas solo aparece si NO ha marcado la tercera.
          Enseñarla siempre invitaría a preguntar por preguntar; así
          aparece justo cuando alguien reconoce que le falta algo. */}
      {!c.sin_dudas && (
        <div className="mt-6 border-t border-neutral-200 pt-6">
          {enviada ? (
            <p className="text-[13px] leading-[1.7] text-salvaje">
              Enviada. Le llega a Rubén y te contesta.
            </p>
          ) : (
            <>
              <p className="max-w-xl text-[12.5px] font-semibold leading-[1.6] text-neutral-900">
                Si te queda alguna duda pendiente escríbelo aquí abajo y le
                llegará directamente a Rubén
              </p>
              <textarea
                value={duda}
                onChange={(e) => {
                  setDuda(e.target.value)
                  setError(null)
                }}
                rows={3}
                placeholder="Cuéntame dónde te has quedado…"
                className="mt-3 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] leading-[1.6] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
              />
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={enviar}
                  className="bg-salvaje-deep rounded-lg px-5 py-2.5 text-[12.5px] font-bold text-white"
                >
                  Enviar mi duda
                </button>
                {error ? (
                  <span className="text-[12px] text-status-red">{error}</span>
                ) : (
                  duda.trim().length > 0 &&
                  duda.trim().length < 10 && (
                    <span className="text-[12px] text-neutral-400">
                      Escribe un poco más
                    </span>
                  )
                )}
              </div>
            </>
          )}
        </div>
      )}
    </Panel>

    {/* ── LA SALIDA DEL MÓDULO ──
        Volver al camino, y pasar al siguiente.

        El de pasar sale SIEMPRE, también cuando todavía no se puede, y
        entonces apagado y con el motivo al lado. Un botón que
        desaparece se lee como un fallo; uno apagado que dice por qué se
        lee como lo que es: te falta cerrar esto. */}
    <div className="mt-8 flex flex-wrap items-center gap-4">
      <Link
        href="/camino"
        prefetch
        className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
      >
        ← Volver a tu camino
      </Link>

      {siguiente && (
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {puedePasar ? (
            <Link
              href={siguiente.ruta}
              prefetch
              className="bg-salvaje-deep inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-[13px] font-bold text-white"
            >
              Pasar a {siguiente.nombre}
              <span aria-hidden className="text-[11px] opacity-60">
                →
              </span>
            </Link>
          ) : (
            <>
              <span className="text-[12px] text-neutral-400">
                Cierra las tres casillas y se abre
              </span>
              <span className="inline-flex cursor-not-allowed items-center gap-2.5 rounded-lg border border-neutral-200 bg-neutral-50 px-6 py-3 text-[13px] font-bold text-neutral-300">
                Pasar a {siguiente.nombre}
                <span aria-hidden className="text-[11px]">
                  →
                </span>
              </span>
            </>
          )}
        </div>
      )}
    </div>
    </>
  )
}
