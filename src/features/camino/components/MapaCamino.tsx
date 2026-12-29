import type { CSSProperties } from 'react'
import Link from 'next/link'
import { META } from '../bloques'
import { idModuloDe } from '@/features/formacion/modulos'
import {
  Insignia,
  NOMBRE_NIVEL,
  metalDe,
  type Nivel,
} from '@/features/familia/components/Insignia'
import type { BloqueConEstado } from '../services/caminoService'

/** El oro que se lee sobre claro. El de sobre oscuro tiene un brillo
 *  casi blanco en el centro que sobre la crema desaparece. */
const ORO = 'linear-gradient(120deg,#7A5410 0%,#A67A2C 26%,#C9A55B 50%,#A67A2C 74%,#7A5410 100%)'

/** Negro metalizado, para el filete del borde. A un píxel se lee como
 *  una línea fina con brillo, no como un marco. */
const METAL =
  'linear-gradient(135deg,#0A0A0B 0%,#3A3A40 26%,#6B6B72 50%,#3A3A40 74%,#0A0A0B 100%)'

/**
 * QUÉ HAY QUE HACER PARA LA SIGUIENTE INSIGNIA.
 *
 * Una sola frase, y siempre una acción, nunca un estado. "Ya ha
 * lanzado" no dice qué hacer; "cierra tu primer lanzamiento" sí.
 *
 * Al que ya ha llegado no se le deja sin frase: se le manda a lo único
 * que le queda por hacer, que es contarlo.
 */
function siguientePaso(nivel: Nivel, facturado: number): string {
  if (nivel === 'negra') return 'Cuenta cómo fue'
  if (nivel === 'oro') {
    const falta = Math.max(0, 10_000 - facturado)
    return `Te faltan ${falta.toLocaleString('es-ES')} € para Líder Salvaje`
  }
  if (nivel === 'verde') return 'Apunta tu primera venta para pasar a Con ventas'
  return 'Cierra tu primer lanzamiento para pasar a Ya ha lanzado'
}

/**
 * EL MAPA DEL CAMINO SALVAJE.
 *
 * Una vía principal de once módulos que termina en Líder Salvaje, y
 * del módulo 4 desciende la vía de acción, que corre en paralelo por
 * debajo de los módulos 6 al 11.
 *
 * Eso dibuja el modelo entero de un vistazo: hasta el 5 solo se
 * aprende, ahí se pone la fecha, y a partir de ahí se aprende Y se
 * ejecuta a la vez.
 *
 * Va en blanco, como el resto del SaaS, con un filete de negro
 * metalizado. El lujo aquí es el aire y la línea fina, no el fondo
 * oscuro: un panel negro pesa, y este mapa se mira todos los días.
 *
 * UNA SOLA LÍNEA DE ORO manda en la pantalla, la del camino recorrido.
 * Todo lo demás es tinta y gris, y la jerarquía la marca el tamaño.
 */
export function MapaCamino({
  bloques,
  nivel,
  facturado,
}: {
  bloques: BloqueConEstado[]
  /** La insignia de quien mira el mapa. Null si aún no tiene ficha. */
  nivel?: Nivel | null
  /** Lo que lleva facturado. Sirve para decirle cuánto le falta. */
  facturado?: number | null
}) {
  const total = bloques.length + 1 // los once y la meta
  // LA ESTRELLA SE ENCIENDE CON EL DINERO, NO CON LOS MÓDULOS.
  //
  // Antes se encendía al superar los once bloques. Pero terminar el
  // temario no es la promesa de 11.10K: la promesa son los diez mil.
  // Alguien podía verse la estrella dorada sin haber facturado un euro,
  // y esa estrella deja de significar nada el día que se regala.
  const esLider = nivel === 'negra'
  const centro = (i: number) => ((i + 0.5) / total) * 100
  const recorrido = Math.max(0, bloques.findIndex((b) => b.estado === 'aqui'))

  // El metal de SU insignia. Va dentro de cada módulo superado, con el
  // aro de oro por fuera: el oro es de la casa y no cambia; lo de
  // dentro es suyo y sube con ella. Sin ficha todavía, el visto va en
  // blanco sobre el oro, como estaba.
  const suyo = nivel ? metalDe(nivel) : null

  return (
    // El borde metalizado no se puede pintar con `border-color`, porque
    // un degradado no es un color. Va como fondo del envoltorio y el
    // panel se apoya encima dejando un píxel al aire.
    <div
      className="rounded-[19px] p-px shadow-[0_1px_2px_rgba(10,10,11,0.04),0_18px_50px_-24px_rgba(10,10,11,0.18)]"
      style={{ backgroundImage: METAL }}
    >
      <section className="relative overflow-hidden rounded-[18px] bg-cream px-5 pb-8 pt-10 sm:px-12 sm:pb-11 sm:pt-12">
        {/* ── SU INSIGNIA Y LO QUE FALTA ──
            Arriba a la izquierda y no en el centro: acompaña al mapa,
            no compite con el título.

            Y con el siguiente paso al lado, porque una insignia sola
            informa y no mueve. Lo que mueve es saber qué falta
            exactamente para la de al lado. */}
        {nivel && (
          /* EN EL MÓVIL VA EN LA FILA, NO FLOTANDO.
             Puesta en absoluto sobre una cabecera centrada, en 375
             píxeles el título arranca justo debajo de la insignia y la
             primera letra desaparecía detrás. A partir de tableta sí
             flota en la esquina, que es donde tiene sitio. */
          <div className="mb-6 flex flex-col items-center gap-2 sm:absolute sm:left-11 sm:top-9 sm:mb-0 sm:flex-row sm:items-center sm:gap-2.5">
            <Insignia nivel={nivel} tamano={26} />
            <span className="text-center leading-[1.35] sm:text-left sm:leading-[1.25]">
              <span className="block text-[10.5px] font-bold uppercase tracking-[0.16em] text-neutral-500">
                {NOMBRE_NIVEL[nivel]}
              </span>
              <span className="block text-[10.5px] text-neutral-400">
                {siguientePaso(nivel, facturado ?? 0)}
              </span>
            </span>
          </div>
        )}

        <header className="text-center">
          <h1
            className="bg-clip-text text-[11.5px] font-bold uppercase tracking-[0.34em] text-transparent"
            style={{ backgroundImage: ORO }}
          >
            Tu camino a Líder Salvaje
          </h1>
          <p className="mt-3 text-[12.5px] text-neutral-500">
            De donde estás hoy a tus primeros 10.000 €
          </p>
        </header>

        {/* ── LA VÍA PRINCIPAL ── */}
        {/* ── LA VÍA HORIZONTAL, de tableta para arriba ──
            Doce piezas en fila necesitan ancho. En un móvil de 375
            píxeles cada columna se queda en veintiocho, los círculos de
            treinta y cuatro se montan unos encima de otros y los once
            nombres se solapan en una sola mancha ilegible.

            Debajo va la misma información en vertical, que es como se
            lee un camino en un móvil. */}
        <div className="relative mt-[76px] hidden sm:block">
          {/* La línea va en TRAMOS, de un círculo al siguiente, y no
              por debajo de ellos. Una línea continua cruzando los
              nodos se ve sucia en los que están huecos, porque asoma
              por dentro. El radio va en píxeles y la posición en
              porcentaje, de ahí el calc. */}
          {Array.from({ length: total - 1 }, (_, i) => {
            const radioIzq = 19
            const radioDer = i + 1 === total - 1 ? 23 : 19
            const recorrida = i < recorrido
            return (
              <div
                key={i}
                aria-hidden
                className={`absolute top-[17px] ${recorrida ? 'h-[2px] rounded-full' : 'h-px bg-neutral-200'}`}
                style={{
                  left: `calc(${centro(i)}% + ${radioIzq}px)`,
                  width: `calc(${centro(i + 1) - centro(i)}% - ${radioIzq + radioDer}px)`,
                  ...(recorrida ? { backgroundImage: ORO } : null),
                }}
              />
            )
          })}

          <ol
            className="relative grid"
            style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
          >
            {bloques.map((b, i) => (
              <li
                key={b.numero}
                className="ac-punto relative flex flex-col items-center px-1 text-center"
                style={{ '--i': i } as CSSProperties}
              >
                {b.bisagra && <IconoChecklist />}
                <span
                  className={`flex h-[34px] w-[34px] items-center justify-center rounded-full text-[12px] font-bold ${
                    b.estado === 'superado'
                      ? 'p-[3px] text-white'
                      : b.estado === 'aqui'
                        ? 'text-white ring-1 ring-nivel-marca/35 ring-offset-4 ring-offset-cream'
                        : b.estado === 'abierto'
                          ? 'border border-neutral-300 text-neutral-500'
                          : 'border border-neutral-200 text-neutral-300'
                  }`}
                  style={
                    b.estado === 'bloqueado' || b.estado === 'abierto'
                      ? undefined
                      : { backgroundImage: ORO }
                  }
                >
                  {b.estado === 'superado' ? (
                    // El aro de oro por fuera, tu metal por dentro, y
                    // tres píxeles de aire entre los dos. Ese aire es
                    // lo que hace que se lean como dos piezas y no
                    // como una mancha.
                    <span
                      className="flex h-full w-full items-center justify-center rounded-full"
                      style={
                        suyo
                          ? { backgroundImage: suyo.fondo, color: suyo.marca }
                          : { backgroundImage: ORO, color: '#FFFFFF' }
                      }
                    >
                      ✓
                    </span>
                  ) : b.estado === 'bloqueado' ? (
                    <CandadoPunto />
                  ) : (
                    b.numero
                  )}
                </span>

                {/* Una sola línea, y todas del mismo tamaño.
                    El tamaño no puede ser fijo: doce columnas se
                    reparten el ancho, así que en una ventana estrecha
                    la columna mide la mitad. Con `clamp` la letra
                    encoge con la ventana en vez de partir la palabra,
                    y como el tamaño lo fija el ancho de la pantalla y
                    no el texto, todas miden exactamente igual. La más
                    larga, "Calentamiento", es la que marca el límite. */}
                <span
                  className={`mt-4 whitespace-nowrap leading-[1.35] ${
                    b.estado === 'bloqueado'
                      ? 'text-neutral-300'
                      : b.estado === 'abierto'
                        ? 'font-semibold text-neutral-500'
                        : 'font-semibold text-neutral-900'
                  }`}
                  style={{ fontSize: 'clamp(8px, 0.62vw, 11px)' }}
                >
                  {b.corto ?? b.nombre}
                </span>

                {b.estado === 'aqui' && (
                  <>
                    <span
                      className="mt-2 bg-clip-text text-[8.5px] font-bold uppercase tracking-[0.16em] text-transparent"
                      style={{ backgroundImage: ORO }}
                    >
                      estás aquí
                    </span>
                    {/* La única cosa pulsable del mapa, y está donde
                        el alumno mira primero. Un mapa que enseña
                        dónde estás pero no te lleva ahí obliga a
                        buscar el módulo en el menú de la izquierda. */}
                    <Link
                      href={`/formacion/${idModuloDe(b.numero)}`}
                      prefetch
                      className="bg-salvaje-deep mt-2.5 rounded-md px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-white"
                    >
                      {b.numero === 1 ? 'Comenzar' : 'Continuar'}
                    </Link>
                  </>
                )}
              </li>
            ))}

            {/* LA META */}
            <li
              className="ac-punto flex flex-col items-center px-1 text-center"
              style={{ '--i': total } as CSSProperties}
            >
              <span
                title={
                  esLider
                    ? META.nombre
                    : 'Se enciende al superar los 10.000 €'
                }
                /* CENTRADA EN LA LÍNEA, no colgando de ella.
                   La línea del camino corre por el centro de los
                   círculos de 34, o sea a 17 píxeles del borde de
                   arriba. Este mide 42, así que su centro caía a 21 y
                   se veía cuatro píxeles hundido. Se sube esos cuatro,
                   y de paso su rótulo queda a la misma altura que los
                   otros once. */
                className={`-mt-1 flex h-[42px] w-[42px] items-center justify-center rounded-full text-[16px] ${
                  esLider ? '' : 'border border-dashed border-neutral-300 text-neutral-300'
                }`}
                style={
                  esLider
                    ? {
                        backgroundImage: metalDe('negra').fondo,
                        color: metalDe('negra').marca,
                      }
                    : undefined
                }
              >
                ★
              </span>
              {/* El nombre también apagado hasta que se gana. Un rótulo
                  en oro debajo de una estrella gris cuenta media
                  historia y la media que cuenta es la equivocada. */}
              {esLider ? (
                <span
                  className="mt-4 whitespace-nowrap bg-clip-text font-bold leading-[1.35] text-transparent"
                  style={{ backgroundImage: ORO, fontSize: 'clamp(8px, 0.62vw, 11px)' }}
                >
                  {META.nombre}
                </span>
              ) : (
                <span
                  className="mt-4 whitespace-nowrap font-semibold leading-[1.35] text-neutral-300"
                  style={{ fontSize: 'clamp(8px, 0.62vw, 11px)' }}
                >
                  {META.nombre}
                </span>
              )}
            </li>
          </ol>

        </div>

        {/* ── LA MISMA VÍA, EN VERTICAL, para el móvil ──
            Un camino en un móvil se lee hacia abajo, no hacia el lado.
            Misma información y mismos metales, en una lista donde cada
            módulo cabe entero y el botón de continuar está donde toca. */}
        <ol className="mt-9 grid gap-1.5 sm:hidden">
          {bloques.map((b) => (
            <li key={b.numero}>
              <div
                className={`flex items-center gap-3.5 rounded-xl px-3 py-2.5 ${
                  b.estado === 'aqui' ? 'bg-white shadow-sm ring-1 ring-nivel-marca/20' : ''
                }`}
              >
                <span
                  className={`flex h-[28px] w-[28px] flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    b.estado === 'superado'
                      ? 'p-[2px] text-white'
                      : b.estado === 'aqui'
                        ? 'text-white'
                        : b.estado === 'abierto'
                          ? 'border border-neutral-300 text-neutral-500'
                          : 'border border-neutral-200 text-neutral-300'
                  }`}
                  style={
                    b.estado === 'bloqueado' || b.estado === 'abierto'
                      ? undefined
                      : { backgroundImage: ORO }
                  }
                >
                  {b.estado === 'superado' ? (
                    <span
                      className="flex h-full w-full items-center justify-center rounded-full"
                      style={
                        suyo
                          ? { backgroundImage: suyo.fondo, color: suyo.marca }
                          : { backgroundImage: ORO, color: '#FFFFFF' }
                      }
                    >
                      ✓
                    </span>
                  ) : b.estado === 'bloqueado' ? (
                    <CandadoPunto />
                  ) : (
                    b.numero
                  )}
                </span>

                <span
                  className={`min-w-0 flex-1 truncate text-[13.5px] ${
                    b.estado === 'bloqueado'
                      ? 'text-neutral-300'
                      : b.estado === 'abierto'
                        ? 'font-semibold text-neutral-500'
                        : 'font-semibold text-neutral-900'
                  }`}
                >
                  {b.nombre}
                </span>

                {b.estado === 'aqui' && (
                  <Link
                    href={`/formacion/${idModuloDe(b.numero)}`}
                    prefetch
                    className="bg-salvaje-deep flex-shrink-0 rounded-md px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white"
                  >
                    {b.numero === 1 ? 'Comenzar' : 'Continuar'}
                  </Link>
                )}
              </div>
            </li>
          ))}

          <li className="mt-1 flex items-center gap-3.5 px-3">
            <span
              className={`flex h-[28px] w-[28px] flex-shrink-0 items-center justify-center rounded-full text-[13px] ${
                esLider ? '' : 'border border-dashed border-neutral-300 text-neutral-300'
              }`}
              style={
                esLider
                  ? { backgroundImage: metalDe('negra').fondo, color: metalDe('negra').marca }
                  : undefined
              }
            >
              ★
            </span>
            <span
              className={`text-[13.5px] font-bold ${
                esLider ? 'text-neutral-900' : 'text-neutral-300'
              }`}
            >
              {META.nombre}
            </span>
          </li>
        </ol>
      </section>
    </div>
  )
}

/**
 * El candado dentro del círculo de un módulo que aún no toca.
 *
 * Antes ahí había un punto. Un punto no dice nada: podía leerse como
 * "vacío" o como "sin empezar". El candado dice exactamente lo que
 * pasa, y dice también que se abre.
 *
 * Trazo fino y sin relleno, del mismo gris que el borde del círculo:
 * a este tamaño, un candado macizo se convierte en una mancha.
 */
function CandadoPunto() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-label="Bloqueado">
      <rect
        x="4.5"
        y="10.5"
        width="15"
        height="10.5"
        rx="2.6"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M8.2 10.5V7.6a3.8 3.8 0 0 1 7.6 0v2.9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * El icono de la lista de acciones, sobre el módulo bisagra.
 *
 * Un folio con tres marcas dentro. Es lo único que hay encima de la
 * vía: dice que ahí, al poner la fecha, nace el plan de acción.
 *
 * Va posicionado y no en el flujo de la columna. Si se colocara
 * dentro, el círculo del módulo 4 bajaría lo que mide el icono y se
 * saldría de la línea, que es la única recta del mapa.
 *
 * Trazo fino y esquinas redondeadas, dibujado a mano. A este tamaño
 * cualquier detalle de más se convierte en una mancha, así que las
 * tres líneas de texto son solo eso, tres líneas.
 */
function IconoChecklist() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="absolute -top-7 left-1/2 -translate-x-1/2"
    >
      <defs>
        <linearGradient id="oroCheck" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7A5410" />
          <stop offset="50%" stopColor="#C9A55B" />
          <stop offset="100%" stopColor="#7A5410" />
        </linearGradient>
      </defs>
      <g
        stroke="url(#oroCheck)"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {/* El folio */}
        <rect x="4" y="2.6" width="16" height="18.8" rx="3" strokeWidth="1.4" />
        {/* Las tres marcas, con su línea al lado */}
        <path d="M7.6 7.5 8.8 8.7 11 6.4" strokeWidth="1.3" />
        <path d="M13.2 7.5h3.4" strokeWidth="1.2" opacity="0.55" />
        <path d="M7.6 12.6 8.8 13.8 11 11.5" strokeWidth="1.3" />
        <path d="M13.2 12.6h3.4" strokeWidth="1.2" opacity="0.55" />
        <path d="M7.6 17.7 8.8 18.9 11 16.6" strokeWidth="1.3" />
        <path d="M13.2 17.7h3.4" strokeWidth="1.2" opacity="0.55" />
      </g>
    </svg>
  )
}
