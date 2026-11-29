'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { Editor } from './Editor'
import { MARCA_POR_DEFECTO, type MarcaLamina } from './Lamina'
import { Presentador } from './Presentador'
import { publicar } from '../acciones'
import { rehacerPresentacion } from '../generar'
import { faltanImagenes } from '../imagenes'
import { pintarPendientes } from '../pintar'
import type { Diapositiva, Presentacion as Datos } from '../tipos'

/**
 * TU PRESENTACIÓN.
 *
 * Aquí no se decide qué es el evento, eso se responde en Evento. Aquí
 * se retoca lo que ya está escrito y se presenta.
 */
export function Presentacion({
  datos,
  origen,
  marca = MARCA_POR_DEFECTO,
}: {
  datos: Datos | null
  origen: string
  /** Lo que eligió en Branding. Viste todas sus láminas. */
  marca?: MarcaLamina
}) {
  const [laminas, setLaminas] = useState<Diapositiva[]>(datos?.diapositivas ?? [])
  const [presentando, setPresentando] = useState(false)
  const [publicada, setPublicada] = useState(datos?.publica ?? false)
  const [copiado, setCopiado] = useState(false)
  const [rehaciendo, empezar] = useTransition()
  const [segundos, setSegundos] = useState(0)
  const [fallo, setFallo] = useState<string | null>(null)
  /** Cuántas láminas quedaban a medias en la última vuelta. */
  const [escribiendo, setEscribiendo] = useState(0)

  // El reloj de la espera. Escribir el evento entero es casi un
  // minuto: sin nada en pantalla, ese minuto parece un error.
  useEffect(() => {
    if (!rehaciendo) return setSegundos(0)
    setSegundos(0)
    const id = setInterval(() => setSegundos((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [rehaciendo])

  const rehacer = () => {
    freno.current = true
    if (
      !window.confirm(
        'Se vuelve a montar la parte de la oferta con lo que tienes hoy en Fundamentos: los entregables, los bonus, el desglose y los precios.\n\nEl resto de láminas se quedan como están, con tus textos y tus imágenes dentro.\n\n¿Seguimos?',
      )
    )
      return
    setFallo(null)
    empezar(async () => {
      try {
        /**
         * SE ESCRIBE EN VARIAS VUELTAS, HASTA QUE NO FALTE NINGUNA.
         *
         * El servidor corta al minuto y el evento entero no cabe en un
         * minuto. Cada vuelta escribe lo que le da tiempo y GUARDA; las
         * que no llegan quedan marcadas y se escriben en la siguiente.
         *
         * Así es como se perdían las tres claves del vuelo: eran doce
         * láminas seguidas, la tanda tardaba de más y se caía la
         * generación entera sin guardar nada. Desde fuera, un botón que
         * no hacía nada.
         */
        let r = await rehacerPresentacion()
        for (let vuelta = 0; vuelta < 4 && r.ok && (r.faltan ?? 0) > 0; vuelta++) {
          setEscribiendo(r.faltan ?? 0)
          r = await rehacerPresentacion()
        }
        setEscribiendo(0)
        if (!r.ok) setFallo(r.error ?? 'No se pudo generar')
        else window.location.reload()
      } catch {
        // Si el servidor corta, que se vea aquí y no en una pantalla de
        // error del navegador: desde ahí no se sabe ni qué ha pasado ni
        // si tus láminas siguen enteras. Siguen enteras.
        setFallo(
          'El servidor ha cortado antes de terminar. Tus láminas siguen como estaban. Vuelve a intentarlo.',
        )
      }
    })
  }

  /**
   * LAS IMÁGENES SE PINTAN SOLAS AL ENTRAR.
   *
   * Las de su historia y los iconos del índice, solo esas. El mockup de
   * cada entregable lo crea él en ChatGPT con el prompt de la lámina.
   *
   * Sin botón. Se llaman tandas cortas hasta que no quede ningún hueco,
   * porque el servidor corta al minuto y cada imagen tarda unos diez
   * segundos. Lo que se pinta queda guardado, así que si se corta, la
   * siguiente visita sigue donde se quedó.
   */
  const [pintando, setPintando] = useState<number | null>(null)
  /**
   * EL FRENO DE MANO.
   *
   * Next pone las acciones de servidor EN COLA, una detrás de otra. El
   * pintado dispara tandas de treinta y cinco segundos seguidas, así
   * que un clic en "Actualizar" se quedaba esperando detrás de ellas
   * para siempre: el botón parecía roto y no lo estaba, estaba en la
   * cola. Al pulsar se levanta este freno y el pintado para en cuanto
   * termina la tanda que tenga entre manos.
   */
  const freno = useRef(false)
  useEffect(() => {
    // Tampoco se pinta si la oferta ha cambiado: son imágenes para unas
    // láminas que están a punto de reescribirse. Primero se actualiza.
    if (laminas.length === 0 || rehaciendo || datos?.vieja) return
    let vivo = true
    if (!faltanImagenes(laminas)) return

    ;(async () => {
      let total = 0
      for (let vuelta = 0; vuelta < 12 && vivo && !freno.current; vuelta++) {
        setPintando(total)
        const r = await pintarPendientes()
        if (!vivo) return
        total += r.hechas
        // SE REFRESCA EN SITIO, SIN RECARGAR.
        // Antes recargaba la página al terminar cada tanda. Con
        // dieciséis imágenes pendientes eran ocho recargas seguidas, y
        // cada una se llevaba por delante lo que estuvieras haciendo,
        // incluido pulsar un botón. Por eso "Actualizar" parecía roto.
        if (r.laminas) setLaminas(r.laminas)
        if (r.error || r.hechas === 0 || r.quedan === 0) break
      }
      if (!vivo) return
      setPintando(null)
    })()

    return () => {
      vivo = false
    }
    // Solo al entrar y cuando cambie el número de láminas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laminas.length, rehaciendo, datos?.vieja])

  const enlace = datos ? `${origen}/p/${datos.token}` : ''

  if (presentando) {
    return <Presentador marca={marca} diapositivas={laminas} alSalir={() => setPresentando(false)} />
  }

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 5 · Evento
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Tu presentación
        </h1>
      </header>

      {laminas.length === 0 ? (
        <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-10 text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
            Todavía no hay presentación
          </p>
          <p className="mx-auto mt-4 max-w-md text-[13.5px] leading-[1.7] text-neutral-600">
            Se crea desde Evento, con las cinco respuestas. De ahí sale entera,
            con tu avatar, tu marca y tu oferta dentro.
          </p>
          <Link
            href="/mi-lanzamiento/evento"
            prefetch
            className="bg-salvaje-deep mt-7 inline-flex items-center gap-2 rounded-lg px-6 py-3 text-[13px] font-bold text-white"
          >
            Ir a Evento
            <span aria-hidden className="text-[11px] opacity-60">
              →
            </span>
          </Link>
        </section>
      ) : (
        <>
          {/* LAS LÁMINAS SE HAN QUEDADO VIEJAS.
              Se escriben una vez y se guardan. Si después se toca la
              oferta, siguen diciendo lo de antes, y hasta ahora nada lo
              avisaba: se cambiaba un precio, no pasaba nada en pantalla
              y parecía roto. */}
          {datos?.vieja && (
            <section className="mb-4 rounded-2xl border border-status-orange/40 bg-status-orange/5 px-6 py-5">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-status-orange">
                Tu oferta ha cambiado
              </p>
              <p className="mt-2 max-w-2xl text-[13px] leading-[1.7] text-neutral-700">
                Estas láminas se montaron antes del último cambio en
                Fundamentos. Actualízalas para que digan lo de ahora: los
                entregables con su precio, el desglose y los tres precios. Tus
                textos y tus imágenes se quedan como están.
              </p>
            </section>
          )}

          <section className="mb-7 flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 bg-cream px-6 py-5">
            <button
              type="button"
              onClick={() => setPresentando(true)}
              className="bg-salvaje-deep rounded-lg px-6 py-3 text-[13px] font-bold text-white"
            >
              Presentar
            </button>
            <span className="text-[12px] text-neutral-500">
              {pintando !== null
                ? `Creando tus imágenes… ${pintando} listas`
                : `${laminas.length} láminas · clic o flecha para avanzar`}
            </span>

            <div className="ml-auto flex items-center gap-3">
              <button
                type="button"
                onClick={rehacer}
                disabled={rehaciendo}
                className={`rounded-lg border px-4 py-2.5 text-[12.5px] font-bold transition-colors disabled:opacity-60 ${
                  datos?.vieja
                    ? 'border-status-orange bg-status-orange/10 text-status-orange'
                    : 'border-neutral-200 bg-off-white text-neutral-700 hover:border-neutral-300'
                }`}
              >
                {rehaciendo
                  ? escribiendo > 0
                    ? `Faltan ${escribiendo}… ${segundos} s`
                    : `Montando… ${segundos} s`
                  : 'Actualizar con tu oferta'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const r = await publicar(!publicada)
                  if (r.ok) setPublicada(!publicada)
                }}
                className="bg-metal-oro rounded-lg px-4 py-2.5 text-[12.5px] font-bold"
              >
                {publicada ? 'Dejar de compartir' : 'Crear enlace para presentar'}
              </button>
              {publicada && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(enlace)
                    setCopiado(true)
                    setTimeout(() => setCopiado(false), 1600)
                  }}
                  className="bg-metal-oro rounded-lg px-4 py-2.5 text-[12.5px] font-bold"
                >
                  {copiado ? 'Copiado' : 'Copiar enlace'}
                </button>
              )}
            </div>
          </section>

          {fallo && (
            <p className="mb-4 rounded-lg border border-status-red/30 bg-status-red/5 px-4 py-3 text-[12.5px] text-status-red">
              {fallo}
            </p>
          )}

          <Editor marca={marca} laminas={laminas} alCambiar={setLaminas} />
        </>
      )}
    </div>
  )
}
