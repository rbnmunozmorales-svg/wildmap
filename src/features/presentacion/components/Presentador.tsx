'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Lamina, MARCA_POR_DEFECTO, type MarcaLamina } from './Lamina'
import type { Diapositiva } from '../tipos'
import { pasosRevelables } from '../tipos'

/**
 * EL PRESENTADOR.
 *
 * Pantalla completa, negro alrededor y la lámina centrada en 16:9.
 * Un clic revela el siguiente punto; cuando no queda ninguno, pasa a la
 * lámina siguiente. Igual que presentar desde Canva, sin salir de aquí
 * y sin depender de nadie.
 *
 * La lámina se dibuja a tamaño fijo (1280x720) y se ESCALA. Es la única
 * forma de que lo que ves al preparar sea idéntico a lo que se proyecta:
 * si el texto se recolocara según el ancho de cada pantalla, un salto de
 * línea distinto te cambia la lámina delante de la sala.
 */
const ANCHO = 1280
const ALTO = 720

export function Presentador({
  marca = MARCA_POR_DEFECTO,
  diapositivas,
  alSalir,
}: {
  diapositivas: Diapositiva[]
  /** Sin esto, el presentador es la pantalla entera (enlace público). */
  alSalir?: () => void
  /** Su marca, para vestir las láminas. */
  marca?: MarcaLamina
}) {
  const [i, setI] = useState(0)
  const [revelados, setRevelados] = useState(0)
  const [escala, setEscala] = useState(1)
  const caja = useRef<HTMLDivElement>(null)

  const d = diapositivas[i]

  useEffect(() => {
    const medir = () => {
      const c = caja.current
      if (!c) return
      setEscala(Math.min(c.clientWidth / ANCHO, c.clientHeight / ALTO))
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [])

  const avanzar = useCallback(() => {
    if (!d) return
    if (revelados < pasosRevelables(d)) return setRevelados((r) => r + 1)
    if (i < diapositivas.length - 1) {
      setI(i + 1)
      setRevelados(0)
    }
  }, [d, revelados, i, diapositivas.length])

  const retroceder = useCallback(() => {
    if (revelados > 0) return setRevelados((r) => r - 1)
    if (i > 0) {
      const anterior = diapositivas[i - 1]
      setI(i - 1)
      setRevelados(pasosRevelables(anterior))
    }
  }, [revelados, i, diapositivas])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault()
        avanzar()
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault()
        retroceder()
      } else if (e.key === 'Escape' && alSalir) {
        alSalir()
      } else if (e.key === 'f') {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen?.()
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [avanzar, retroceder, alSalir])

  if (!d) return null

  return (
    <div
      ref={caja}
      onClick={avanzar}
      className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black"
    >
      <div
        style={{
          width: ANCHO,
          height: ALTO,
          transform: `scale(${escala})`,
          transformOrigin: 'center',
          flexShrink: 0,
        }}
      >
        <Lamina d={d} revelados={revelados} marca={marca} />
      </div>

      {/* Lo de abajo es para quien presenta, no para la sala: en un
          proyector se ve, así que va discreto y pequeño. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-6 py-4 text-[11px] text-white/30">
        <span>{d.rotulo}</span>
        <span>
          {i + 1} / {diapositivas.length}
        </span>
      </div>

      {alSalir && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            alSalir()
          }}
          className="absolute right-5 top-4 rounded-md border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white/50 transition-colors hover:text-white"
        >
          Salir · Esc
        </button>
      )}
    </div>
  )
}
