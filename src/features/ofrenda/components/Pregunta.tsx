'use client'

import { useState, useRef, useEffect } from 'react'
import { guardarNota } from '../actions'

type Estado = 'quieto' | 'guardando' | 'guardado' | 'error'

/**
 * Una pregunta del guion, con el sitio donde el alumno escribe cómo la
 * hace suya.
 *
 * Se guarda sola al dejar de escribir. Sin botón de guardar: en una
 * pantalla de 21 campos, un botón por campo es ruido y un botón único
 * al final es una trampa para perder el trabajo.
 */
export function Pregunta({
  launchId,
  clave,
  texto,
  inicial,
}: {
  launchId: string
  clave: string
  texto: string
  inicial: string
}) {
  const [valor, setValor] = useState(inicial)
  const [estado, setEstado] = useState<Estado>('quieto')
  const [error, setError] = useState<string | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const ultimoGuardado = useRef(inicial)

  // Si el componente se desmonta con un guardado pendiente, se cancela
  // el temporizador para no escribir sobre una pantalla que ya no está.
  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current)
  }, [])

  const alEscribir = (v: string) => {
    setValor(v)
    setEstado('quieto')
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = setTimeout(async () => {
      if (v === ultimoGuardado.current) return
      setEstado('guardando')
      const r = await guardarNota(launchId, clave, v)
      if (r.ok) {
        ultimoGuardado.current = v
        setEstado('guardado')
      } else {
        setError(r.error ?? 'No se ha podido guardar')
        setEstado('error')
      }
    }, 900)
  }

  return (
    <div className="border-t border-neutral-200 pt-5 first:border-t-0 first:pt-0">
      <div className="flex items-start justify-between gap-4">
        <p className="text-[14px] font-semibold leading-[1.5] text-neutral-900">
          {texto}
        </p>
        <span
          className={`mt-1 flex-shrink-0 text-[10px] uppercase tracking-[0.12em] transition-opacity ${
            estado === 'quieto' ? 'opacity-0' : 'opacity-100'
          } ${estado === 'error' ? 'text-status-red' : 'text-salvaje-mid'}`}
        >
          {estado === 'guardando'
            ? 'guardando'
            : estado === 'guardado'
              ? 'guardado'
              : estado === 'error'
                ? 'no guardado'
                : ''}
        </span>
      </div>

      <textarea
        value={valor}
        onChange={(e) => alEscribir(e.target.value)}
        rows={2}
        placeholder="Cómo la haces tuya, con las palabras de tu cliente"
        className="mt-2.5 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[13.5px] leading-[1.6] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
      />

      {estado === 'error' && error && (
        <p className="mt-1.5 text-[11.5px] text-status-red">{error}</p>
      )}
    </div>
  )
}
