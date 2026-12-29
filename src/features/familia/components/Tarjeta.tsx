'use client'

import { useState } from 'react'
import type { FichaSalvaje } from '../tipos'
import { MESES } from '../tipos'
import { fotoOriginal, fotoPequena } from '@/shared/lib/foto-pequena'
import { Insignia, nivelDe } from './Insignia'

const EUR = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
  // Sin esto, 5000 se escribe "5000 €" y 19000 "19.000 €": el idioma
  // no agrupa los numeros de cuatro cifras por defecto. Dos formatos
  // distintos en la misma columna se leen como un error.
  useGrouping: true,
})
const FECHA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })

/**
 * Cuándo lanza, dicho en el tiempo verbal que toca.
 *
 * Se comparan MEDIANOCHES, no instantes: un evento que empieza hoy a
 * las 19:00 leído a las 10:00 daría "faltan horas" y se diría en
 * futuro cuando ya es hoy.
 *
 * Y un evento pasado se cuenta en pasado. Poner "lanza el 28 ago" el
 * 1 de septiembre convierte una tarjeta de caso de éxito en una
 * tarjeta desactualizada, que es justo lo contrario de lo que hace.
 */
function cuandoLanza(fecha: string): string {
  const dia = new Date(fecha).setHours(0, 0, 0, 0)
  const hoy = new Date().setHours(0, 0, 0, 0)
  const texto = FECHA.format(new Date(fecha))
  if (dia > hoy) return `Lanza el ${texto}`
  if (dia === hoy) return 'Lanza hoy'
  return `Lanzó el ${texto}`
}

/**
 * EL PODIO.
 *
 * Oro, verde metalizado y negro metalizado, que son los tres metales
 * de la escalera de valor. No se inventa una paleta nueva para el
 * ranking: se usa la que el alumno ya está aprendiendo a leer en el
 * menú lateral.
 *
 * Del cuarto en adelante se está FUERA del ranking, así que no hay
 * metal ni número. El borde vuelve a ser el normal.
 */
const PODIO: Record<number, { borde: string; texto: string }> = {
  1: { borde: 'bg-metal-oro', texto: 'bg-oro-tinta' },
  2: { borde: 'bg-metal-verde', texto: 'bg-metal-verde' },
  3: { borde: 'bg-metal-negro', texto: 'bg-metal-negro' },
}

/** Oro metalizado que se lee de verdad sobre la crema. */
const METAL_TEXTO = 'bg-oro-tinta bg-clip-text text-transparent'

/** Los logos oficiales, dibujados. Un enlace que dice "Instagram" se
 *  lee; un logo se reconoce sin leer, que es lo que hace falta en una
 *  fila que se recorre con la vista. */
function Instagram() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill="currentColor">
      <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41-.56-.22-.96-.48-1.38-.9-.42-.42-.68-.82-.9-1.38-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16Zm0 1.98c-3.15 0-3.5.01-4.74.07-1.14.05-1.76.24-2.18.4-.55.21-.94.47-1.35.88-.41.41-.67.8-.88 1.35-.16.42-.35 1.04-.4 2.18-.06 1.24-.07 1.59-.07 4.74s.01 3.5.07 4.74c.05 1.14.24 1.76.4 2.18.21.55.47.94.88 1.35.41.41.8.67 1.35.88.42.16 1.04.35 2.18.4 1.24.06 1.59.07 4.74.07s3.5-.01 4.74-.07c1.14-.05 1.76-.24 2.18-.4.55-.21.94-.47 1.35-.88.41-.41.67-.8.88-1.35.16-.42.35-1.04.4-2.18.06-1.24.07-1.59.07-4.74s-.01-3.5-.07-4.74c-.05-1.14-.24-1.76-.4-2.18a3.64 3.64 0 0 0-.88-1.35 3.64 3.64 0 0 0-1.35-.88c-.42-.16-1.04-.35-2.18-.4-1.24-.06-1.59-.07-4.74-.07Zm0 3.37a4.49 4.49 0 1 1 0 8.98 4.49 4.49 0 0 1 0-8.98Zm0 7.4a2.91 2.91 0 1 0 0-5.82 2.91 2.91 0 0 0 0 5.82Zm5.72-7.58a1.05 1.05 0 1 1-2.1 0 1.05 1.05 0 0 1 2.1 0Z" />
    </svg>
  )
}

function YouTube() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="currentColor">
      <path d="M21.58 7.19a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.82.42a2.5 2.5 0 0 0-1.76 1.77C2 8.77 2 12 2 12s0 3.23.42 4.81a2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.82-.42a2.5 2.5 0 0 0 1.76-1.77C22 15.23 22 12 22 12s0-3.23-.42-4.81ZM10 15.02V8.98L15.2 12 10 15.02Z" />
    </svg>
  )
}

/**
 * El cambio del último mes, con su signo.
 *
 * Verde metalizado si ha subido, rojo si ha bajado O si se ha quedado
 * igual: quedarse quieto un mes entero no es un empate, es una señal.
 *
 * Cuando no hay dato no se pinta nada. Un cero ahí diría "no ha
 * crecido", y la verdad es que todavía no lo sabemos porque falta una
 * anotación de hace más de treinta días.
 */
function Variacion({ n }: { n: number | null }) {
  if (n == null) return null
  const sube = n > 0
  return (
    <span
      className={`block bg-clip-text text-[10px] font-bold leading-none text-transparent ${
        sube ? 'bg-verde-tinta' : 'bg-rojo-tinta'
      }`}
    >
      {sube ? '+' : ''}
      {CIFRA.format(n)}
    </span>
  )
}

/** 12.400 en vez de 12400. Y 1.200.000 pasa a 1,2 M, que es como lo
 *  dice la gente y ocupa lo que cabe en la fila. */
const CIFRA = new Intl.NumberFormat('es-ES', { useGrouping: true })
function seguidores(n: number): string {
  if (n >= 1_000_000) {
    return `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n / 1_000_000)} M`
  }
  return CIFRA.format(n)
}

/**
 * LA PREGUNTA QUE ENCABEZA CADA COSA.
 *
 * En primera persona, porque el contenido también lo está: la ficha
 * habla con la voz de quien la escribió, no de quien la lee. "Mi misión
 * es ayudar a…" debajo de "¿Cuál es mi misión?" se lee como una
 * respuesta; debajo de "SU MISIÓN" se lee como un formulario.
 *
 * No va en mayúsculas ni con las letras separadas, como el resto de
 * rótulos de la ficha: una pregunta en versalitas no se lee como una
 * pregunta.
 */
/**
 * LA PÁGINA DE VERDAD, ENCOGIDA.
 *
 * No es una captura ni un dibujo: es su página publicada, cargada a
 * escala. Así lo que se ve es lo que hay hoy, sin fotos que se quedan
 * viejas ni un servicio de capturas que mantener.
 *
 * · Solo se carga al abrir la ficha, porque el desplegable no existe
 *   hasta entonces. Veinte fichas cerradas no cargan veinte páginas.
 * · `pointer-events-none` deja el marco muerto: el clic no es para la
 *   página, es para el enlace que la abre entera en otra pestaña.
 * · El ancho 312,5 % con escala 0,32 devuelve exactamente el 100 %,
 *   así la miniatura vale igual en un móvil que en un monitor.
 */
function MiniaturaPagina({ slug, nombre }: { slug: string; nombre: string | null }) {
  const destino = `/${slug}`
  return (
    <a
      href={destino}
      target="_blank"
      rel="noopener noreferrer"
      className="group mt-2 block max-w-[440px] overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:border-neutral-400"
    >
      <span className="relative block h-[190px] overflow-hidden bg-neutral-50">
        <iframe
          src={destino}
          title={`Página de ${nombre ?? 'este salvaje'}`}
          loading="lazy"
          tabIndex={-1}
          aria-hidden="true"
          scrolling="no"
          className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
          style={{ width: '312.5%', height: 1800, transform: 'scale(0.32)' }}
        />
      </span>
      <span className="flex items-center justify-between gap-3 border-t border-neutral-100 px-4 py-2.5">
        <span className="truncate text-[12px] text-neutral-500">wildmap.es/{slug}</span>
        <span className="shrink-0 text-[11.5px] font-semibold text-neutral-400 transition group-hover:text-neutral-900">
          Abrirla ↗
        </span>
      </span>
    </a>
  )
}

function Pregunta({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-semibold text-neutral-400">{children}</p>
}

/**
 * UNA FICHA DE LA FAMILIA, en horizontal.
 *
 * Una fila por persona y una sola columna, porque el orden ES la
 * información: en una rejilla de tres, el segundo y el tercero
 * quedaban a la misma altura y el ranking dejaba de leerse.
 *
 * Sirve para dos cosas a la vez: para que un salvaje encuentre a
 * otro, y para que la misma fila valga como CASO DE ÉXITO. De ahí el
 * orden de izquierda a derecha: quién es, a quién ayuda, qué ha
 * conseguido, y cómo encontrarle.
 *
 * QUIEN ESTÁ EN CERO NO SALE COMO UN CERO. Se le pinta "empezando".
 * La competición sigue viva y nadie queda etiquetado públicamente
 * como un cero, que es la forma más rápida de que deje de entrar.
 */
export function Tarjeta({ f, puesto }: { f: FichaSalvaje; puesto: number }) {
  const [abierto, setAbierto] = useState(false)
  const inicial = (f.nombre ?? '?').trim().charAt(0).toUpperCase()
  const facturado = f.facturado ?? 0
  const podio = PODIO[puesto]

  /** ¿Tiene algo más que contar? Si no, ni se enseña el desplegable. */
  const hayMas = Boolean(
    f.mision ||
      f.evento ||
      f.pagina ||
      f.promesa ||
      f.frase_favorita ||
      f.cambio ||
      f.proximo_lanzamiento ||
      (f.cumple_dia && f.cumple_mes),
  )

  const fila = (
    <article className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-[15px] bg-cream px-7 py-6">
      {/* El puesto, la foto y quién es */}
      <div className="flex min-w-[280px] flex-1 items-center gap-4">
        <span
          className={`w-[22px] flex-shrink-0 text-center text-[17px] font-black leading-none ${
            podio ? `${podio.texto} bg-clip-text text-transparent` : 'text-neutral-300'
          }`}
        >
          {podio ? puesto : '·'}
        </span>

        {f.foto_url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={fotoPequena(f.foto_url, 54)}
            onError={fotoOriginal(f.foto_url)}
            alt={f.nombre ?? ''}
            className="h-[54px] w-[54px] flex-shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-[54px] w-[54px] flex-shrink-0 items-center justify-center rounded-full bg-salvaje-faint text-[19px] font-bold text-salvaje">
            {inicial}
          </span>
        )}

        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-[16px] font-bold tracking-[-0.01em] text-neutral-900">
              {f.nombre ?? 'Sin nombre'}
            </h2>
            <Insignia nivel={nivelDe(f)} />
          </div>
          <p className="mt-0.5 truncate text-[12px] text-neutral-500">
            {[f.ciudad, f.evento].filter(Boolean).join(' · ') || '—'}
          </p>

        </div>
      </div>

      {/* Lo que ha conseguido, en el mismo orden que decide el puesto */}
      <div className="flex flex-shrink-0 items-end gap-x-9">
        <div className="min-w-[86px]">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-neutral-400">
            Facturado
          </p>
          {facturado > 0 ? (
            <p className="mt-1.5 text-[19px] font-bold leading-none text-neutral-900">
              {EUR.format(facturado)}
            </p>
          ) : (
            <p className="mt-1.5 text-[13px] font-semibold leading-none text-neutral-400">
              Empezando
            </p>
          )}
        </div>

        <div className="min-w-[64px]">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-neutral-400">
            Lanzamientos
          </p>
          <p className="mt-1.5 text-[19px] font-bold leading-none text-neutral-900">
            {f.lanzamientos}
          </p>
        </div>

        {f.porcentaje != null && (
          <div className="min-w-[76px]">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-neutral-400">
              Avance
            </p>
            <p className={`mt-1.5 text-[19px] font-black leading-none ${METAL_TEXTO}`}>
              {f.porcentaje} %
            </p>
            <span className="mt-2 block h-[3px] w-full overflow-hidden rounded-full bg-neutral-200">
              <span
                className="block h-full rounded-full bg-metal-oro"
                style={{ width: `${f.porcentaje}%` }}
              />
            </span>
          </div>
        )}
      </div>

      {/* Cómo encontrarle.
          El enlace es el que pegó la persona, entero. Reconstruirlo a
          partir del usuario mandaba a una pagina que no existe en los
          canales de YouTube que no llevan arroba. */}
      <div className="flex flex-shrink-0 items-center gap-x-5 border-l border-neutral-200 pl-8 text-[12px]">
        {f.instagram && (
          <a
            href={f.instagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="flex items-start gap-1.5 text-neutral-400 transition-colors hover:text-salvaje"
          >
            <Instagram />
            {f.seguidores_ig != null && (
              <span className="leading-tight">
                <span className="block font-semibold text-neutral-700">
                  {seguidores(f.seguidores_ig)}
                </span>
                <Variacion n={f.ig_mes} />
              </span>
            )}
          </a>
        )}
        {f.youtube && (
          <a
            href={f.youtube}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="YouTube"
            className="flex items-start gap-1.5 text-neutral-400 transition-colors hover:text-salvaje"
          >
            <YouTube />
            {f.suscriptores_yt != null && (
              <span className="leading-tight">
                <span className="block font-semibold text-neutral-700">
                  {seguidores(f.suscriptores_yt)}
                </span>
                <Variacion n={f.yt_mes} />
              </span>
            )}
          </a>
        )}
        {f.telefono && (
          <a
            href={`https://wa.me/${f.telefono.replace(/[^\d]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
          >
            WhatsApp
          </a>
        )}
      </div>

      {/* EL PIE, CERRADO POR DEFECTO.
          Antes iban tres textos etiquetados uno encima de otro, siempre
          abiertos. En una lista de veinte personas eso no es una ficha,
          es un muro: el ranking dejaba de leerse y la misión de cada una
          se perdía entre lo demás.
          Ahora arriba solo queda su misión, en una línea. Lo demás vive
          aquí dentro y solo sale si alguien quiere saber más de esa
          persona en concreto, que es justo cuando estorba menos. */}
      {hayMas && (
        /* Un solo filete, y aquí. Separa lo que se mide, que es la fila
           de arriba, de lo que se es, que es la misión. Dos filetes,
           uno aquí y otro al desplegar, hacían dos cajas. */
        <div className="w-full border-t border-neutral-200 pt-4">
          {/* SU MISIÓN, A TODO EL ANCHO.
              Aquí abajo y no debajo del nombre: en la columna del nombre
              caben veinte caracteres y una misión cortada a "ayudar a
              coach…" no dice nada. En su propia línea caben casi
              enteras, y la que no cabe se abre.
              Sin etiqueta y sin caja. Una misión no necesita que le
              pongan "su misión" delante para saber lo que es. */}
          <div className="flex items-baseline justify-between gap-6">
            {f.mision ? (
              /* Cerrada, una línea y sin etiqueta: se lee como lo que
                 es. Abierta, la misma frase entera y con su pregunta
                 encima, para que nadie tenga que adivinar qué está
                 leyendo. No se repite abajo. */
              <div className="flex-1">
                {abierto && <Pregunta>¿Cuál es mi misión?</Pregunta>}
                <p
                  className={`text-[13px] italic leading-[1.65] text-neutral-700 ${
                    abierto ? 'mt-1.5 max-w-[70ch]' : 'line-clamp-1 text-neutral-600'
                  }`}
                >
                  {f.mision}
                </p>
              </div>
            ) : f.promesa ? (
              <p className="line-clamp-1 flex-1 text-[12.5px] leading-[1.6] text-neutral-500">
                {f.promesa}
              </p>
            ) : (
              <span className="flex-1" />
            )}
            <button
              type="button"
              onClick={() => setAbierto((v) => !v)}
              aria-expanded={abierto}
              className="flex flex-shrink-0 items-center gap-1.5 text-[11.5px] font-semibold text-neutral-400 transition-colors hover:text-salvaje"
            >
              {abierto ? 'Menos' : 'Saber más'}
              <span
                aria-hidden
                className={`text-[10px] transition-transform ${abierto ? 'rotate-180' : ''}`}
              >
                ⌄
              </span>
            </button>
          </div>

          {abierto && (
            <div className="mt-5 space-y-5">
              {f.pagina && (
                <div>
                  <Pregunta>¿Dónde se apunta la gente a mi evento?</Pregunta>
                  <MiniaturaPagina slug={f.pagina} nombre={f.nombre} />
                </div>
              )}

              {f.promesa && (
                <div>
                  <Pregunta>¿Qué hago?</Pregunta>
                  <p className="mt-1.5 max-w-[70ch] text-[13px] leading-[1.65] text-neutral-700">
                    {f.promesa}
                  </p>
                </div>
              )}

              {f.frase_favorita && (
                <div>
                  <Pregunta>¿Cuál es mi frase?</Pregunta>
                  <p className="mt-1.5 max-w-[70ch] border-l border-neutral-200 pl-4 text-[13px] italic leading-[1.65] text-neutral-600">
                    {f.frase_favorita}
                  </p>
                </div>
              )}

              {f.cambio && (
                <div>
                  <Pregunta>¿Qué me ha aportado 11.10K?</Pregunta>
                  <p className="mt-1.5 max-w-[70ch] text-[13px] leading-[1.65] text-neutral-700">
                    {f.cambio}
                  </p>
                </div>
              )}

              {/* SU EVENTO, con su nombre y su fecha.
                  Arriba sale pequeñito al lado de la ciudad. Aquí
                  dentro va con su pregunta, porque es lo que de verdad
                  identifica a cada uno: no es "Mónica de Madrid", es
                  "Mónica, la de El Patrón Oculto". */}
              {f.evento && (
                <div>
                  <Pregunta>¿Cómo se llama mi evento?</Pregunta>
                  <p className="mt-1.5 text-[13px] leading-[1.65] text-neutral-700">
                    {f.evento}
                    {f.proximo_lanzamiento && (
                      <span className="text-neutral-400">
                        {' · '}
                        {cuandoLanza(f.proximo_lanzamiento)}
                      </span>
                    )}
                  </p>
                </div>
              )}

              {(f.proximo_lanzamiento || (f.cumple_dia && f.cumple_mes)) && (
                <p className="flex flex-wrap gap-x-5 text-[11.5px] text-neutral-400">
                  {f.proximo_lanzamiento && !f.evento && (
                    <span>{cuandoLanza(f.proximo_lanzamiento)}</span>
                  )}
                  {f.cumple_dia && f.cumple_mes && (
                    <span>
                      Cumple el {f.cumple_dia} de {MESES[f.cumple_mes - 1]}
                    </span>
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  )

  // El borde metalizado NO se puede pintar con `border-color`: un
  // degradado no es un color. Va como fondo del envoltorio, y la fila
  // se apoya encima dejando 2px al aire.
  return podio ? (
    <div className={`rounded-[17px] p-[2px] ${podio.borde}`}>{fila}</div>
  ) : (
    <div className="rounded-[17px] border border-neutral-200 p-px">{fila}</div>
  )
}
