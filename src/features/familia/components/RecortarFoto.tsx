'use client'

import { useEffect, useRef, useState } from 'react'

/** El lado del recuadro en pantalla. */
const CAJA = 300
/** El lado de la imagen que se sube. Suficiente para una foto de
 *  perfil en pantalla retina sin subir un archivo enorme. */
const SALIDA = 512

/**
 * RECORTAR LA FOTO.
 *
 * La ficha enseña la foto en un círculo, así que lo que hay que
 * decidir es qué cuadrado de la foto entra en ese círculo. Sin esto,
 * una foto apaisada se recortaba sola por el centro y la mitad de la
 * gente salía descabezada.
 *
 * Escrito a mano y sin librería de recorte: es arrastrar, una barra
 * de zoom y un canvas. Cualquier librería del ramo pesa más que toda
 * esta pantalla.
 *
 * La imagen SIEMPRE cubre el recuadro. El zoom mínimo es el que hace
 * que el lado corto encaje justo, y el arrastre está limitado a los
 * bordes, así que es imposible dejar una esquina en blanco.
 */
export function RecortarFoto({
  archivo,
  onCancelar,
  onListo,
}: {
  archivo: File
  onCancelar: () => void
  onListo: (recortada: File) => void
}) {
  const [url, setUrl] = useState<string | null>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [zoom, setZoom] = useState(1)
  // El encuadre se guarda como el PUNTO DE LA FOTO que va en el
  // centro del círculo, en fracción de 0 a 1, no en píxeles.
  //
  // Guardado en píxeles, acercar movía la imagen hacia la esquina
  // superior izquierda: el desplazamiento seguía valiendo lo mismo
  // mientras la foto crecía debajo. En fracción, el zoom crece
  // alrededor de lo que estás mirando, que es lo que espera la mano.
  const [foco, setFoco] = useState({ x: 0.5, y: 0.5 })
  const arrastre = useRef<{ x: number; y: number; foco: { x: number; y: number } } | null>(null)

  // El object URL se libera al cerrar. Sin esto, abrir el recorte
  // veinte veces deja veinte imágenes en memoria.
  useEffect(() => {
    const u = URL.createObjectURL(archivo)
    setUrl(u)
    const i = new Image()
    i.onload = () => setImg(i)
    i.src = u
    return () => URL.revokeObjectURL(u)
  }, [archivo])

  /** Lo que hay que multiplicar para que la foto cubra el recuadro. */
  const cubrir = img ? Math.max(CAJA / img.naturalWidth, CAJA / img.naturalHeight) : 1
  const escala = cubrir * zoom
  const ancho = img ? img.naturalWidth * escala : 0
  const alto = img ? img.naturalHeight * escala : 0

  /**
   * De punto de la foto a esquina en pantalla, sin dejar huecos.
   *
   * El tope es lo que hace imposible ver fuera de la foto: si el foco
   * se va tanto hacia un borde que asomaría el fondo, se frena justo
   * antes.
   */
  const esquina = (f: number, largo: number) =>
    Math.min(0, Math.max(CAJA - largo, CAJA / 2 - f * largo))

  const pos = { x: esquina(foco.x, ancho), y: esquina(foco.y, alto) }

  const alSoltar = () => {
    arrastre.current = null
  }

  const recortar = () => {
    if (!img) return
    const lienzo = document.createElement('canvas')
    lienzo.width = SALIDA
    lienzo.height = SALIDA
    const ctx = lienzo.getContext('2d')
    if (!ctx) return

    // El mismo encuadre que se ve, a mayor tamaño. Una sola constante
    // de conversión para que lo que se recorta sea exactamente lo que
    // se estaba viendo.
    const r = SALIDA / CAJA
    ctx.fillStyle = '#FDFAF7'
    ctx.fillRect(0, 0, SALIDA, SALIDA)
    ctx.drawImage(img, pos.x * r, pos.y * r, ancho * r, alto * r)

    lienzo.toBlob(
      (blob) => {
        if (!blob) return
        onListo(new File([blob], 'foto.jpg', { type: 'image/jpeg' }))
      },
      'image/jpeg',
      0.92,
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/45 p-6"
      onPointerUp={alSoltar}
      onPointerLeave={alSoltar}
    >
      <div className="w-full max-w-[380px] rounded-2xl border border-neutral-200 bg-cream px-7 py-6">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Ajusta tu foto
        </h2>
        <p className="mt-2 text-[12px] leading-[1.6] text-neutral-500">
          Arrastra para encuadrar y usa la barra para acercar. Lo que quede
          dentro del círculo es lo que verá la familia.
        </p>

        <div
          className="relative mx-auto mt-6 cursor-grab touch-none overflow-hidden rounded-full bg-neutral-100 active:cursor-grabbing"
          style={{ width: CAJA, height: CAJA }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            arrastre.current = { x: e.clientX, y: e.clientY, foco }
          }}
          onPointerMove={(e) => {
            const a = arrastre.current
            if (!a || !ancho || !alto) return
            // Arrastrar la foto a la derecha mueve el foco a la
            // izquierda, de ahí el signo.
            setFoco({
              x: a.foco.x - (e.clientX - a.x) / ancho,
              y: a.foco.y - (e.clientY - a.y) / alto,
            })
          }}
        >
          {url && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={url}
              alt=""
              draggable={false}
              className="pointer-events-none absolute max-w-none select-none"
              style={{ left: pos.x, top: pos.y, width: ancho, height: alto }}
            />
          )}
        </div>

        <input
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          aria-label="Acercar"
          className="mt-6 w-full accent-salvaje"
        />

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancelar}
            className="text-[12.5px] font-semibold text-neutral-500 transition-colors hover:text-neutral-900"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={recortar}
            disabled={!img}
            className="rounded-lg bg-salvaje-deep px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-salvaje disabled:opacity-50"
          >
            Usar esta foto
          </button>
        </div>
      </div>
    </div>
  )
}
