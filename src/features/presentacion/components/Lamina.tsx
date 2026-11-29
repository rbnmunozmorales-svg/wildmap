'use client'

import { useEffect, useState } from 'react'
import type { Caja, ClaveCaja, Diapositiva } from '../tipos'
import { mezclar } from '@/features/captacion-web/tipos'
import { huecoDe, plantillaDe } from '../plantillas'
import { Pieza } from './Pieza'
import { sanear } from '../texto'
import { promptParaChatGPT } from '../mockups'

/** Los colores de su marca aplicados a la lámina. */
export interface MarcaLamina {
  principal: string
  fondo: string
  /** La de los titulares. */
  fuente: string
  /** La del texto. Si no viene, la misma que la de los titulares. */
  fuenteTexto?: string
}

export const MARCA_POR_DEFECTO: MarcaLamina = {
  principal: '#244B4B',
  fondo: '#FBF9F5',
  fuente: 'Lato',
  fuenteTexto: 'Lato',
}

/**
 * UNA LÁMINA.
 *
 * La misma pieza dibuja la miniatura de la rejilla y lo que se proyecta
 * a pantalla completa. Cambia el tamaño, no el diseño: lo que ves
 * mientras preparas es exactamente lo que verá la sala.
 *
 * Cada cosa está donde dice su plantilla, y las plantillas están
 * medidas del PDF de la oferta. Nada se coloca "solo": todo tiene una
 * posición, y por eso todo se puede mover con el ratón.
 *
 * El lujo aquí es el aire y una sola línea de oro. Nada de cajas dentro
 * de cajas, nada de fondos con textura: a diez metros de la pantalla lo
 * único que se lee es el contraste y el tamaño.
 */
export function Lamina({
  d,
  revelados,
  escala = 1,
  marca = MARCA_POR_DEFECTO,
  alEscribir,
  alSeleccionar,
}: {
  d: Diapositiva
  /** Cuántos bloques se ven ya. En la miniatura, todos. */
  revelados: number
  /** 1 = pantalla completa. La rejilla la encoge. */
  escala?: number
  /** Su marca. Las láminas se visten con lo que eligió en Branding. */
  marca?: MarcaLamina
  /** Cuando viene, la lámina se puede editar encima. */
  alEscribir?: (cambio: Partial<Diapositiva>) => void
  /** Le dice al editor qué pieza está tocando, para su barra. */
  alSeleccionar?: (c: ClaveCaja | null) => void
}) {
  const editable = Boolean(alEscribir)
  const [sel, setSel] = useState<ClaveCaja | null>(null)
  const [escribiendo, setEscribiendo] = useState<ClaveCaja | null>(null)
  const [guias, setGuias] = useState<{ x: boolean; y: boolean } | null>(null)

  const plantilla = plantillaDe(d)
  const px = (n: number) => `${n * escala}px`

  const elegir = (c: ClaveCaja | null) => {
    setSel(c)
    if (c === null) setEscribiendo(null)
    alSeleccionar?.(c)
  }

  // Las flechas mueven la pieza elegida, como en cualquier editor. Con
  // Mayúsculas, a zancadas. Escape suelta.
  useEffect(() => {
    if (!editable || !sel || escribiendo) return
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return elegir(null)
      const paso = e.shiftKey ? 2 : 0.4
      const dx = e.key === 'ArrowLeft' ? -paso : e.key === 'ArrowRight' ? paso : 0
      const dy = e.key === 'ArrowUp' ? -paso : e.key === 'ArrowDown' ? paso : 0
      if (!dx && !dy) return
      const h = huecoDe(d, sel, plantilla)
      if (!h) return
      e.preventDefault()
      colocar(sel)({ ...h, x: h.x + dx, y: h.y + dy })
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editable, sel, escribiendo, d, plantilla])

  // Su color, en tres profundidades. El oscuro para las portadas, el
  // claro para el filo de luz, y el propio color para lo demás.
  const hondo = mezclar(marca.principal, -0.72)
  const brillo = mezclar(marca.principal, 0.5)
  const suave = mezclar(marca.principal, 0.28)
  const oro = `linear-gradient(120deg,${mezclar(marca.principal, -0.4)} 0%,${marca.principal} 26%,${brillo} 50%,${marca.principal} 74%,${mezclar(marca.principal, -0.4)} 100%)`

  const deFondo = d.imagen?.modo === 'fondo' && d.imagen.url
  const oscura =
    d.fondo === 'oscuro' ||
    (d.fondo !== 'claro' && (deFondo || plantilla === 'centro' || plantilla === 'portada'))

  const colocar = (clave: ClaveCaja) => (c: Caja) => {
    if (!alEscribir) return
    alEscribir({ cajas: { ...(d.cajas ?? {}), [clave]: c } })
  }

  /** Lo que hace que un texto se pueda escribir, y solo al entrar en él. */
  const texto = (clave: ClaveCaja, leer: (t: string) => Partial<Diapositiva>) =>
    alEscribir && escribiendo === clave
      ? {
          contentEditable: true,
          suppressContentEditableWarning: true,
          spellCheck: false,
          onBlur: (e: React.FocusEvent<HTMLElement>) => {
            alEscribir(leer(sanear(e.currentTarget.innerHTML)))
            setEscribiendo(null)
          },
          className: 'outline-none',
        }
      : {}

  const conFormato = (valor: string) => ({
    dangerouslySetInnerHTML: { __html: sanear(valor) },
  })

  /**
   * CUÁNTO SITIO TIENE CADA PIEZA HASTA LA SIGUIENTE.
   *
   * Se mira dónde empieza la de abajo y esa es la frontera. Con eso,
   * cada texto sabe cuándo se está pasando y se encoge solo, en vez de
   * escribirse encima del siguiente.
   */
  const ORDEN: ClaveCaja[] = [
    'titulo',
    'entradilla',
    'bloques',
    'desglose',
    'precios',
    'cifra',
    'apunte',
    'logo',
  ]
  const alturaDe = (clave: ClaveCaja): number | undefined => {
    const mio = huecoDe(d, clave, plantilla)
    if (!mio || clave === 'logo' || clave === 'imagen') return undefined
    const desde = ORDEN.indexOf(clave)
    let siguiente = 92
    for (const otra of ORDEN.slice(desde + 1)) {
      const h = huecoDe(d, otra, plantilla)
      // Solo cuenta si está debajo Y comparte columna: una imagen a la
      // derecha no le quita sitio a un texto de la izquierda.
      if (!h || h.y <= mio.y) continue
      if (h.x >= mio.x + mio.an || h.x + h.an <= mio.x) continue
      siguiente = h.y
      break
    }
    return Math.max(6, siguiente - mio.y - 1)
  }

  /** Dibuja una pieza si la plantilla le ha reservado sitio. */
  const pieza = (
    clave: ClaveCaja,
    dibuja: (h: NonNullable<ReturnType<typeof huecoDe>>) => React.ReactNode,
    conAlto = false,
  ) => {
    const h = huecoDe(d, clave, plantilla)
    if (!h) return null
    return (
      <Pieza
        key={clave}
        clave={clave}
        hueco={h}
        escala={escala}
        activo={editable}
        seleccionada={sel === clave}
        escribiendo={escribiendo === clave}
        alSeleccionar={elegir}
        alEscribir={(c) => {
          setEscribiendo(c)
          setSel(c)
        }}
        alMover={colocar(clave)}
        alGuiar={setGuias}
        conAlto={conAlto}
        alto={alturaDe(clave)}
      >
        {dibuja(h)}
      </Pieza>
    )
  }

  // Los grises de Apple, no negros al 60 %. Un secundario con algo de
  // luz propia es lo que separa una lámina cara de una hecha en Word.
  /**
   * EL ORDEN EN QUE APARECE CADA COSA.
   *
   * Se calcula antes de dibujar porque el orden de aparición no es el
   * mismo que el orden en el que están escritas las piezas: la imagen
   * se dibuja la primera para quedar detrás, y aparece después de los
   * puntos. El titular no cuenta: ese entra solo al cambiar de lámina.
   */
  let c = 0
  const turno = {
    entradilla: d.entradilla ? c++ : -1,
    bloques: d.bloques.map(() => c++),
    imagen: d.imagen?.url && d.imagen.modo !== 'fondo' ? c++ : -1,
    desglose: (d.desglose ?? []).map(() => c++),
    precios: d.precios?.length ? c++ : -1,
    cifra: d.cifra || d.apunte ? c++ : -1,
  }
  /** El estilo de una pieza según le haya llegado o no su turno. */
  const entra = (i: number): React.CSSProperties =>
    i < 0 || i < revelados
      ? { opacity: 1, transform: 'none', transition: 'opacity 380ms ease, transform 380ms cubic-bezier(0.22,0.61,0.36,1)' }
      : { opacity: 0, transform: `translateY(${px(20)})`, transition: 'opacity 380ms ease, transform 380ms cubic-bezier(0.22,0.61,0.36,1)' }

  // El dorado y el rojo metalizado de las viñetas. El positivo pesa lo
  // mismo que el negativo y por eso se distinguen por color y no por
  // tamaño: en una lista de sí y no, la sala tiene que saber cuál es
  // cuál antes de leer la frase.
  const DORADO = 'linear-gradient(140deg,#EBD08A 0%,#C9A24A 46%,#9C6F25 100%)'
  const ROJO = 'linear-gradient(140deg,#D2695B 0%,#A63A2C 48%,#6F241A 100%)'

  const enTarjetas = plantilla === 'tarjetas' || plantilla === 'iconos'

  const tinta = oscura ? '#F5F5F7' : '#1D1D1F'
  const tenue = oscura ? 'rgba(245,245,247,0.62)' : '#6E6E73'

  return (
    <div
      data-lamina
      className="lamina-texto relative h-full w-full overflow-hidden"
      onPointerDown={() => elegir(null)}
      style={{
        containerType: 'inline-size',
        backgroundColor: oscura ? hondo : marca.fondo,
        color: tinta,
        fontFamily: `"${marca.fuenteTexto ?? marca.fuente}", Georgia, serif`,
        // El color con el que se pinta lo que va en negrita. Sobre
        // fondo oscuro, su color aclarado; sobre claro, el suyo.
        ['--acento' as string]: oscura ? brillo : marca.principal,
      }}
    >
      {deFondo && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={d.imagen!.url}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(100deg, rgba(10,18,17,0.88) 0%, rgba(10,18,17,0.66) 52%, rgba(10,18,17,0.30) 100%)',
            }}
          />
        </>
      )}

      {/* Aquí había un filete de oro de lado a lado, en todas.
          Fuera. Lo que hace que setenta láminas parezcan una no es una
          raya repetida, es el aire, el mismo sitio para cada cosa y una
          sola tipografía. El color de marca aparece donde significa
          algo: la viñeta, la cifra y el total. En ningún sitio más. */}

      {/* LAS GUÍAS. Solo mientras arrastras, y solo la que se ha pegado. */}
      {guias?.x && (
        <span
          aria-hidden
          className="absolute bottom-0 top-0"
          style={{ left: '50%', width: px(1), background: '#3F7E7C' }}
        />
      )}
      {guias?.y && (
        <span
          aria-hidden
          className="absolute left-0 right-0"
          style={{ top: '50%', height: px(1), background: '#3F7E7C' }}
        />
      )}

      {!deFondo &&
        pieza(
          'imagen',
          (h) =>
            d.imagen?.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={d.imagen.url}
                alt=""
                className="h-full w-full"
                style={{
                  objectFit: d.imagen.entera === false ? 'cover' : 'contain',
                  borderRadius: d.imagen.entera === false ? px(18) : undefined,
                  ...entra(turno.imagen),
                }}
              />
            ) : editable ? (
              <div
                className="flex h-full w-full flex-col items-center justify-center text-center"
                style={{
                  gap: px(12),
                  borderRadius: px(12),
                  border: `${px(2)} dashed ${oscura ? 'rgba(246,241,230,0.26)' : 'rgba(20,32,31,0.16)'}`,
                  padding: px(20),
                }}
              >
                <p style={{ fontSize: px(14), color: tenue }}>
                  {d.imagen?.descripcion ?? 'Aquí va tu imagen'}
                </p>
                {d.mockup && (
                  <>
                    <BotonPrompt
                      texto={promptParaChatGPT(d.mockup, marca.fondo, marca.principal)}
                      px={px}
                      color={marca.principal}
                    />
                    <p style={{ fontSize: px(11.5), lineHeight: 1.5, color: tenue, maxWidth: '86%' }}>
                      Pégalo en ChatGPT, descarga la imagen y súbela aquí con «Subir».
                    </p>
                  </>
                )}
              </div>
            ) : null,
          true,
        )}

      {pieza('titulo', (h) => (
        <h2
          key={d.id}
          className="lamina-entra"
          onPointerDown={(e) => escribiendo === 'titulo' && e.stopPropagation()}
          {...texto('titulo', (v) => ({ titulo: v }))}
          style={{
            fontSize: px(h.cuerpo ?? 44),
            lineHeight: 1.04,
            letterSpacing: '-0.035em',
            fontWeight: h.peso ?? 700,
            textAlign: h.alineacion === 'centro' ? 'center' : 'left',
            fontFamily: `"${marca.fuente}", Georgia, serif`,
            // Aquí había una banda de color detrás del titular. Fuera:
            // estaba en el PDF porque es la plantilla con la que Rubén
            // escribe las instrucciones, no el diseño de la lámina. Y
            // una lámina con banda entre veinte sin ella no es un
            // acento, es un despiste.
          }}
          {...conFormato(d.titulo)}
        />
      ))}

      {(d.entradilla || editable) &&
        pieza('entradilla', (h) => (
          <p
            onPointerDown={(e) => escribiendo === 'entradilla' && e.stopPropagation()}
            {...texto('entradilla', (v) => ({ entradilla: v || undefined }))}
            style={{
              fontSize: px(h.cuerpo ?? 20),
              lineHeight: 1.45,
              letterSpacing: '-0.01em',
              textAlign: h.alineacion === 'centro' ? 'center' : 'left',
              color: tenue,
              ...entra(turno.entradilla),
            }}
            {...conFormato(d.entradilla ?? '')}
          />
        ))}

      {(d.bloques.length > 0 || editable) &&
        pieza('bloques', (h) => (
          <ul
            style={
              enTarjetas
                ? {
                    display: 'grid',
                    gridTemplateColumns: `repeat(${Math.max(1, d.bloques.length)}, 1fr)`,
                    gap: px(18),
                    alignItems: 'stretch',
                  }
                : { display: 'grid', gap: px((h.cuerpo ?? 24) * 0.7) }
            }
          >
            {d.bloques.map((b, i) => (
              <li
                key={i}
                className="group/punto"
                style={{
                  display: 'flex',
                  alignItems: enTarjetas ? 'flex-start' : 'flex-start',
                  flexDirection: enTarjetas ? 'column' : 'row',
                  gap: px((h.cuerpo ?? 24) * 0.6),
                  fontSize: px(h.cuerpo ?? 24),
                  lineHeight: 1.3,
                  letterSpacing: '-0.012em',
                  // LAS CAJAS. Tarjetas cuadradas de esquinas redondas
                  // para el índice, y píldoras alargadas para los
                  // puntos. Filo finísimo y relleno casi nulo: lo que
                  // las separa es el aire de dentro, no el color.
                  ...(enTarjetas
                    ? {
                        borderRadius: px(18),
                        padding: `${px(24)} ${px(22)}`,
                        border: `${px(1)} solid ${oscura ? 'rgba(245,245,247,0.16)' : 'rgba(29,29,31,0.1)'}`,
                        backgroundColor: oscura ? 'rgba(245,245,247,0.04)' : 'rgba(29,29,31,0.02)',
                      }
                    : {
                        borderRadius: px(999),
                        padding: `${px((h.cuerpo ?? 24) * 0.55)} ${px((h.cuerpo ?? 24) * 0.9)}`,
                        border: `${px(1)} solid ${mezclar(marca.principal, oscura ? 0.35 : 0.55)}`,
                        alignItems: 'center',
                      }),
                  ...entra(turno.bloques[i]),
                }}
              >
                {enTarjetas ? (
                  <Icono
                    url={d.iconos?.[i] ?? null}
                    px={px}
                    cuerpo={h.cuerpo ?? 24}
                    dorado={DORADO}
                    editable={editable}
                  />
                ) : (
                  <Vineta
                    clase={d.vinetas ?? 'check'}
                    px={px}
                    cuerpo={h.cuerpo ?? 24}
                    suave={suave}
                    principal={marca.principal}
                    dorado={DORADO}
                    rojo={ROJO}
                  />
                )}
                <span
                  onPointerDown={(e) => escribiendo === 'bloques' && e.stopPropagation()}
                  {...texto('bloques', (v) => ({
                    bloques: d.bloques.map((x, n) => (n === i ? v : x)),
                  }))}
                  style={{ flex: 1 }}
                  {...conFormato(enTarjetas ? enDosLineas(b, px, h.cuerpo ?? 23, tenue) : b)}
                />
                {editable && (
                  <button
                    type="button"
                    aria-label="Quitar este punto"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => alEscribir!({ bloques: d.bloques.filter((_, n) => n !== i) })}
                    className="opacity-0 transition-opacity group-hover/punto:opacity-100"
                    style={{
                      marginTop: px(3),
                      height: px(20),
                      width: px(20),
                      flexShrink: 0,
                      borderRadius: '50%',
                      fontSize: px(14),
                      lineHeight: 1,
                      color: tenue,
                      border: `1px solid ${oscura ? 'rgba(246,241,230,0.26)' : 'rgba(20,32,31,0.14)'}`,
                    }}
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
            {editable && (
              <li>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => alEscribir!({ bloques: [...d.bloques, 'Escribe aquí'] })}
                  style={{
                    fontSize: px(15),
                    padding: `${px(5)} ${px(12)}`,
                    borderRadius: px(7),
                    color: tenue,
                    border: `1px dashed ${oscura ? 'rgba(246,241,230,0.28)' : 'rgba(20,32,31,0.18)'}`,
                  }}
                >
                  + punto
                </button>
              </li>
            )}
          </ul>
        ))}

      {d.desglose &&
        d.desglose.length > 0 &&
        pieza('desglose', (h) => (
          <ul style={{ display: 'grid', gap: px((h.cuerpo ?? 22) * 0.5) }}>
            {d.desglose!.map((l, i) => {
              return (
                <li
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: px(12),
                    fontSize: px((h.cuerpo ?? 22) * (l.total ? 1.3 : 1)),
                    lineHeight: 1.35,
                    fontWeight: l.total ? 700 : 400,
                    marginTop: l.total ? px(10) : undefined,
                    paddingTop: l.total ? px(12) : undefined,
                    borderTop: l.total
                      ? `${px(2)} solid ${oscura ? 'rgba(246,241,230,0.5)' : 'rgba(20,32,31,0.5)'}`
                      : undefined,
                    ...entra(turno.desglose[i]),
                  }}
                >
                  <span>
                    {l.bonus && (
                      <span
                        style={{
                          marginRight: px(8),
                          fontSize: px((h.cuerpo ?? 22) * 0.6),
                          letterSpacing: '0.12em',
                          textTransform: 'uppercase',
                          color: suave,
                        }}
                      >
                        Bonus
                      </span>
                    )}
                    {l.concepto}
                  </span>
                  <span
                    aria-hidden
                    style={{
                      flex: 1,
                      alignSelf: 'flex-end',
                      marginBottom: px(5),
                      borderBottom: `${px(1)} dotted ${oscura ? 'rgba(246,241,230,0.35)' : 'rgba(20,32,31,0.28)'}`,
                    }}
                  />
                  <span
                    style={{
                      fontVariantNumeric: 'tabular-nums',
                      fontWeight: 700,
                      color: l.total ? marca.principal : undefined,
                    }}
                  >
                    {l.precio}
                  </span>
                </li>
              )
            })}
          </ul>
        ))}

      {d.precios &&
        d.precios.length > 0 &&
        pieza('precios', (h) => (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              justifyContent: h.alineacion === 'centro' ? 'center' : 'flex-start',
              gap: px((h.cuerpo ?? 56) * 0.5),
              ...entra(turno.precios),
            }}
          >
            {d.precios!.map((p, i) => {
              const ultimo = i === d.precios!.length - 1
              return (
                <span
                  key={i}
                  style={{
                    fontSize: px((h.cuerpo ?? 56) * (ultimo ? 1.5 : 0.8)),
                    fontWeight: 700,
                    letterSpacing: '-0.03em',
                    fontVariantNumeric: 'tabular-nums',
                    textDecoration: ultimo ? 'none' : 'line-through',
                    textDecorationThickness: ultimo ? undefined : px(3),
                    color: ultimo ? 'transparent' : tenue,
                    backgroundImage: ultimo ? oro : undefined,
                    WebkitBackgroundClip: ultimo ? 'text' : undefined,
                    backgroundClip: ultimo ? 'text' : undefined,
                  }}
                >
                  {p}
                </span>
              )
            })}
          </div>
        ))}

      {(d.cifra || d.apunte) &&
        pieza(d.cifra ? 'cifra' : 'apunte', (h) => (
          <p
            onPointerDown={(e) =>
              escribiendo === (d.cifra ? 'cifra' : 'apunte') && e.stopPropagation()
            }
            {...texto(d.cifra ? 'cifra' : 'apunte', (v) =>
              d.cifra ? { cifra: v || undefined } : { apunte: v || undefined },
            )}
            style={{
              fontSize: px(h.cuerpo ?? 64),
              fontWeight: 700,
              letterSpacing: '-0.03em',
              fontVariantNumeric: 'tabular-nums',
              textAlign: h.alineacion === 'centro' ? 'center' : 'left',
              backgroundImage: oro,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              ...entra(turno.cifra),
            }}
            {...conFormato(d.cifra ?? d.apunte ?? '')}
          />
        ))}

      {d.logo &&
        pieza(
          'logo',
          () => (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={d.logo} alt="" className="h-full w-full object-contain" />
          ),
          true,
        )}

      {d.qr && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={d.qr}
          alt="Código QR para reservar"
          className="absolute"
          style={{
            right: '6%',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '20%',
            borderRadius: px(8),
          }}
        />
      )}
    </div>
  )
}

/**
 * COPIA EL ENCARGO DE LA IMAGEN.
 *
 * Vive dentro del hueco de la imagen, y por eso desaparece en cuanto
 * hay imagen: un botón que sigue ahí cuando ya no hace falta es una
 * pregunta más que responder cada vez que se abre la lámina.
 */
function BotonPrompt({
  texto,
  px,
  color,
}: {
  texto: string
  px: (n: number) => string
  color: string
}) {
  const [hecho, setHecho] = useState(false)
  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto)
          setHecho(true)
          setTimeout(() => setHecho(false), 1800)
        } catch {
          // Sin portapapeles, el prompt sigue abajo en el panel.
        }
      }}
      style={{
        fontSize: px(13),
        fontWeight: 700,
        padding: `${px(9)} ${px(16)}`,
        borderRadius: px(8),
        color: '#FFFFFF',
        backgroundColor: color,
      }}
    >
      {hecho ? 'Copiado' : 'Copiar el prompt'}
    </button>
  )
}

/**
 * LA MARCA DE CADA PUNTO.
 *
 * La raya es la de siempre y sigue siendo la que menos estorba. El
 * visto y la cruz están para las láminas donde la lista dice dos cosas
 * distintas: esto sí, esto no. Se dibujan a mano y no con un emoji
 * porque un emoji trae su propio color y su propia tipografía.
 */
function Vineta({
  clase,
  px,
  cuerpo,
  suave,
  principal,
  dorado,
  rojo,
}: {
  clase: import('../tipos').Vineta
  px: (n: number) => string
  cuerpo: number
  suave: string
  principal: string
  dorado: string
  rojo: string
}) {
  const tinta = mezclar(principal, -0.3)

  // EL VISTO Y LA CRUZ, DENTRO DE UN CÍRCULO.
  // Dorado lo que suma, rojo metalizado lo que resta. Un visto y una
  // cruz del mismo color obligan a leer la frase para saber de qué
  // lado está; con el color puesto, la sala lo sabe antes de leer.
  if (clase === 'check' || clase === 'cruz') {
    const d = cuerpo * 1.15
    return (
      <span
        aria-hidden
        style={{
          marginTop: px(cuerpo * 0.12),
          height: px(d),
          width: px(d),
          flexShrink: 0,
          borderRadius: '50%',
          backgroundImage: clase === 'check' ? dorado : rojo,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: `inset 0 ${px(1)} 0 rgba(255,255,255,0.45)`,
        }}
      >
        <svg viewBox="0 0 24 24" style={{ height: px(d * 0.58), width: px(d * 0.58) }}>
          <path
            d={
              clase === 'check'
                ? 'M4.8 12.6 9.6 17.3 19.2 7.1'
                : 'M6.6 6.6 17.4 17.4 M17.4 6.6 6.6 17.4'
            }
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    )
  }

  if (clase === 'punto') {
    return (
      <span
        aria-hidden
        style={{
          marginTop: px(cuerpo * 0.52),
          height: px(cuerpo * 0.36),
          width: px(cuerpo * 0.36),
          borderRadius: '50%',
          flexShrink: 0,
          backgroundImage: `linear-gradient(135deg,${suave} 0%,${tinta} 100%)`,
        }}
      />
    )
  }

  return (
    <span
      aria-hidden
      style={{
        marginTop: px(cuerpo * 0.58),
        height: px(2),
        width: px(cuerpo * 1.05),
        flexShrink: 0,
        backgroundImage: `linear-gradient(90deg,${suave} 0%,${tinta} 100%)`,
      }}
    />
  )
}

/**
 * EL TÍTULO Y EL SUBTÍTULO DE UNA TARJETA.
 *
 * La IA escribe "Nombre de la clave · lo que resuelve". Aquí se parte
 * en dos alturas: arriba el nombre, que es lo que tiene que quedarse, y
 * debajo la línea que abre la pregunta. En una sola línea, el nombre se
 * pierde dentro de la frase.
 */
function enDosLineas(texto: string, px: (n: number) => string, cuerpo: number, tenue: string) {
  const corte = texto.indexOf(' · ')
  if (corte === -1) return texto
  const titulo = texto.slice(0, corte)
  const resto = texto.slice(corte + 3)
  return `<span style="display:block;font-weight:700;font-size:${px(cuerpo)};line-height:1.2">${titulo}</span><span style="display:block;margin-top:${px(cuerpo * 0.5)};font-size:${px(cuerpo * 0.82)};line-height:1.35;color:${tenue}">${resto}</span>`
}

/**
 * EL DIBUJO DE UNA TARJETA.
 *
 * Mientras no esté generado se ve su hueco, en redondo y con el filo
 * dorado. Un hueco marcado se rellena; un hueco invisible no existe y
 * la lámina se presenta a medias sin que nadie se dé cuenta.
 */
function Icono({
  url,
  px,
  cuerpo,
  dorado,
  editable,
}: {
  url: string | null
  px: (n: number) => string
  cuerpo: number
  dorado: string
  editable: boolean
}) {
  const d = cuerpo * 2.4
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={url}
        alt=""
        style={{ height: px(d), width: px(d), objectFit: 'contain', marginBottom: px(cuerpo * 0.4) }}
      />
    )
  }
  if (!editable) return null
  return (
    <span
      aria-hidden
      style={{
        height: px(d),
        width: px(d),
        borderRadius: '50%',
        marginBottom: px(cuerpo * 0.4),
        border: `${px(2)} dashed transparent`,
        backgroundImage: `linear-gradient(#0000,#0000), ${dorado}`,
        backgroundOrigin: 'border-box',
        backgroundClip: 'padding-box, border-box',
        display: 'inline-block',
        opacity: 0.55,
      }}
    />
  )
}
