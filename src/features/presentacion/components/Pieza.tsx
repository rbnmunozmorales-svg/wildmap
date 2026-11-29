'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import type { Caja, ClaveCaja } from '../tipos'
import type { Hueco } from '../plantillas'

/**
 * UNA PIEZA DE LA LÁMINA, COLOCABLE.
 *
 * Todo lo que se ve en una lámina pasa por aquí: el titular, los
 * puntos, la imagen, la cifra y el logo. Todas se colocan igual, todas
 * se arrastran igual y todas se estiran igual.
 *
 * Cómo se comporta, y es a propósito el mismo gesto que en cualquier
 * editor de hoy:
 *
 * · Un clic selecciona la caja. No pone el cursor dentro: si cada clic
 *   metiera el cursor en el texto, mover una pieza sería imposible sin
 *   acertar en un borde de tres píxeles.
 * · Dos clics entran a escribir.
 * · Arrastrar mueve. Los tiradores de las esquinas estiran.
 * · Al mover, aparecen las guías: centro, centro, y los márgenes. Es lo
 *   que hace que cincuenta láminas hechas a mano sigan pareciendo la
 *   misma presentación.
 */
export function Pieza({
  clave,
  hueco,
  escala,
  activo,
  seleccionada,
  escribiendo,
  alSeleccionar,
  alEscribir,
  alMover,
  alGuiar,
  conAlto,
  alto,
  children,
}: {
  clave: ClaveCaja
  hueco: Hueco
  escala: number
  /** Solo en el editor. Sin esto la pieza se pinta y nada más. */
  activo: boolean
  seleccionada: boolean
  escribiendo: boolean
  alSeleccionar: (c: ClaveCaja | null) => void
  alEscribir: (c: ClaveCaja | null) => void
  alMover: (c: Caja) => void
  /** Las guías que hay que pintar mientras se arrastra. */
  alGuiar: (g: { x: boolean; y: boolean } | null) => void
  /** true en la imagen y el logo: ocupan el alto que dice la plantilla. */
  conAlto?: boolean
  /** Cuánto sitio tiene hasta la pieza siguiente, en % del alto. */
  alto?: number
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [arrastrando, setArrastrando] = useState(false)
  /**
   * QUE NUNCA SE PISE UN TEXTO CON OTRO.
   *
   * Cada pieza sabe cuánto sitio tiene hasta la siguiente. Si lo que
   * lleva dentro no cabe, se encoge hasta caber, y como mucho hasta el
   * 62 %: por debajo de ahí ya no se lee de lejos y el problema no es
   * el tamaño, es que sobra texto.
   *
   * Sin esto, un titular de tres líneas se comía la entradilla y los
   * puntos, y eso solo se descubre mirando lámina por lámina, que es lo
   * que nadie hace antes de presentar.
   */
  /**
   * QUE NUNCA SE SALGA UN TEXTO DE SU SITIO.
   *
   * Cada pieza sabe cuánto hueco tiene hasta la siguiente. Si su
   * contenido mide más, se encoge esa proporción exacta.
   *
   * Se encoge con `transform: scale`, y esto importa. Las dos formas
   * que probé antes no valían:
   *   · `font-size` en porcentaje no hacía NADA, porque dentro todo
   *     está en píxeles calculados y un píxel no escala con el padre.
   *   · `zoom` sí encogía, pero cambia la maqueta, así que al volver a
   *     medir daba un número distinto y la lámina se quedaba encogida
   *     al mínimo para siempre.
   *
   * `transform` no toca la maqueta: `scrollHeight` mide siempre lo
   * mismo pase lo que pase. Sin bucle y sin sorpresas.
   */
  const medidor = useRef<HTMLDivElement>(null)
  const [encoge, setEncoge] = useState(1)
  useLayoutEffect(() => {
    const dentro = medidor.current
    const lam = ref.current?.closest('[data-lamina]') as HTMLElement | null
    if (!dentro || !alto || !lam) return

    // OJO CON LAS UNIDADES, que aquí me equivoqué.
    // `getBoundingClientRect` devuelve píxeles DE PANTALLA, ya con la
    // reducción de la vista aplicada. `scrollHeight` devuelve píxeles
    // DE MAQUETA, sin reducir. Mezclarlos hacía que en el editor, que
    // se ve al 70 %, todo encogiera un 43 % de más.
    //
    // `offsetHeight` es de maqueta, igual que `scrollHeight`. Con los
    // dos en la misma unidad, la cuenta sale.
    const alturaLamina = lam.offsetHeight
    if (!alturaLamina) return
    const tope = (alto / 100) * alturaLamina
    const natural = dentro.scrollHeight
    const f =
      natural <= tope + 1 ? 1 : Math.max(0.6, Math.floor((tope / natural) * 40) / 40)
    setEncoge((antes) => (Math.abs(antes - f) < 0.005 ? antes : f))
  })

  /** El rectángulo de la lámina, para pasar de píxeles a tanto por ciento. */
  const lamina = () => ref.current?.closest('[data-lamina]')?.getBoundingClientRect()

  const empezarMover = (e: React.PointerEvent) => {
    if (!activo || escribiendo) return
    const caja = lamina()
    if (!caja) return
    e.preventDefault()
    e.stopPropagation()
    alSeleccionar(clave)
    setArrastrando(true)

    const x0 = e.clientX
    const y0 = e.clientY
    const ini = { x: hueco.x, y: hueco.y }
    const objetivo = e.currentTarget as HTMLElement
    objetivo.setPointerCapture(e.pointerId)

    const mover = (ev: PointerEvent) => {
      let x = ini.x + ((ev.clientX - x0) / caja.width) * 100
      let y = ini.y + ((ev.clientY - y0) / caja.height) * 100

      // LAS GUÍAS.
      // Se pega al centro y a los márgenes cuando pasa cerca. Un imán
      // flojo, de un punto porcentual: ayuda sin secuestrar el ratón.
      const centroX = 50 - hueco.an / 2
      const anclasX = [6, centroX, 94 - hueco.an]
      const pegadoX = anclasX.find((a) => Math.abs(x - a) < 1)
      if (pegadoX !== undefined) x = pegadoX

      const alto = hueco.al ?? 0
      const centroY = 50 - alto / 2
      const anclasY = alto ? [8, centroY, 92 - alto] : [8, 46, 84]
      const pegadoY = anclasY.find((a) => Math.abs(y - a) < 1)
      if (pegadoY !== undefined) y = pegadoY

      alGuiar({
        x: pegadoX === centroX,
        y: pegadoY === (alto ? centroY : 46),
      })
      alMover({ ...hueco, x: redondea(x), y: redondea(y) })
    }

    const soltar = () => {
      setArrastrando(false)
      alGuiar(null)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
  }

  const empezarEstirar = (esquina: 'ne' | 'nw' | 'se' | 'sw') => (e: React.PointerEvent) => {
    const caja = lamina()
    if (!caja) return
    e.preventDefault()
    e.stopPropagation()
    const x0 = e.clientX
    const ini = { ...hueco }
    const izquierda = esquina === 'nw' || esquina === 'sw'

    const mover = (ev: PointerEvent) => {
      const delta = ((ev.clientX - x0) / caja.width) * 100
      const an = Math.max(8, Math.min(94, izquierda ? ini.an - delta : ini.an + delta))
      const x = izquierda ? ini.x + (ini.an - an) : ini.x
      // El cuerpo del texto crece con la caja, como en cualquier
      // editor: si solo cambiara el ancho, estirar una caja sería
      // cambiar dónde parte la línea y nada más.
      const factor = an / ini.an
      alMover({
        ...ini,
        x: redondea(x),
        an: redondea(an),
        cuerpo: ini.cuerpo ? Math.round(ini.cuerpo * factor) : undefined,
        ...(ini.al ? { al: redondea(ini.al * factor) } : {}),
      })
    }
    const soltar = () => {
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
  }

  const borde = seleccionada
    ? '#3F7E7C'
    : arrastrando
      ? '#3F7E7C'
      : 'transparent'

  return (
    <div
      ref={ref}
      data-pieza={clave}
      onPointerDown={empezarMover}
      onDoubleClick={(e) => {
        if (!activo) return
        e.stopPropagation()
        alEscribir(clave)
      }}
      style={{
        position: 'absolute',
        left: `${hueco.x}%`,
        top: `${hueco.y}%`,
        width: `${hueco.an}%`,
        height: conAlto && hueco.al ? `${hueco.al}%` : undefined,
        cursor: activo && !escribiendo ? 'move' : undefined,
        outline: activo ? `${Math.max(1, escala * 1.5)}px solid ${borde}` : undefined,
        outlineOffset: `${escala * 6}px`,
        borderRadius: `${escala * 3}px`,
      }}
      className={activo && !seleccionada ? 'hover:outline-neutral-300/60' : undefined}
    >
      <div
        ref={medidor}
        style={
          encoge < 1
            ? { transform: `scale(${encoge})`, transformOrigin: 'top left', width: '100%' }
            : undefined
        }
      >
        {children}
      </div>

      {activo && seleccionada && !escribiendo && (
        <>
          {(['nw', 'ne', 'sw', 'se'] as const).map((c) => (
            <span
              key={c}
              onPointerDown={empezarEstirar(c)}
              style={{
                position: 'absolute',
                width: escala * 11,
                height: escala * 11,
                borderRadius: '50%',
                background: '#fff',
                border: `${Math.max(1, escala * 1.5)}px solid #3F7E7C`,
                cursor: c === 'nw' || c === 'se' ? 'nwse-resize' : 'nesw-resize',
                left: c.includes('w') ? -escala * 11 : undefined,
                right: c.includes('e') ? -escala * 11 : undefined,
                top: c.startsWith('n') ? -escala * 11 : undefined,
                bottom: c.startsWith('s') ? -escala * 11 : undefined,
              }}
            />
          ))}
        </>
      )}
    </div>
  )
}

const redondea = (n: number) => Math.round(n * 10) / 10
