'use client'

/**
 * GUARDAR SOLO, SIN QUE NADIE PULSE NADA.
 *
 * Un botón de guardar es una trampa: el cliente escribe media hora,
 * cambia de módulo sin pulsarlo y lo pierde todo. Este enganche hace
 * que baste con escribir.
 *
 * Cómo se porta:
 * · Espera a que pare de teclear, un segundo escaso, y guarda.
 * · Si el texto no ha cambiado respecto a lo guardado, no hace nada.
 *   Ni una llamada de más.
 * · `guardarYa()` fuerza el guardado al instante. Se cuelga del onBlur
 *   de la caja: salir de ella es la señal más clara de "he terminado".
 * · Mientras haya algo sin guardar, avisa antes de cerrar la pestaña.
 *
 * Devuelve el estado para poder decirlo en pantalla. Un guardado que
 * no se ve no tranquiliza a nadie, y esa fue la queja de Rubén con el
 * botón de la llave: funcionaba y parecía que no.
 */

import { useCallback, useEffect, useRef, useState } from 'react'

export type EstadoGuardado = 'quieto' | 'pendiente' | 'guardando' | 'guardado' | 'error'

interface Opciones {
  /** Lo que hay escrito ahora mismo. */
  valor: string
  /** Lo último que se guardó de verdad. Si coinciden, no se toca nada. */
  guardado: string
  /** La acción que lo escribe. Devuelve si salió bien. */
  guardar: (valor: string) => Promise<{ ok: boolean; error?: string }>
  /** Apagarlo mientras la caja está cerrada o no procede. */
  activo?: boolean
  /** Cuánto se espera tras la última tecla. */
  espera?: number
}

export function useGuardadoSolo({
  valor,
  guardado,
  guardar,
  activo = true,
  espera = 900,
}: Opciones): { estado: EstadoGuardado; guardarYa: () => void; error: string | null } {
  const [estado, setEstado] = useState<EstadoGuardado>('quieto')
  const [error, setError] = useState<string | null>(null)
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null)
  // En refs y no en el estado: el temporizador tiene que ver el último
  // valor sin volver a montarse en cada tecla.
  const ultimo = useRef(valor)
  const yaGuardado = useRef(guardado)
  const enVuelo = useRef(false)

  ultimo.current = valor
  yaGuardado.current = guardado

  const escribir = useCallback(async () => {
    if (enVuelo.current) return
    const texto = ultimo.current
    if (texto === yaGuardado.current) return
    enVuelo.current = true
    setEstado('guardando')
    try {
      const r = await guardar(texto)
      if (r.ok) {
        yaGuardado.current = texto
        setError(null)
        setEstado('guardado')
      } else {
        setError(r.error ?? 'No se pudo guardar')
        setEstado('error')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar')
      setEstado('error')
    } finally {
      enVuelo.current = false
    }
  }, [guardar])

  const guardarYa = useCallback(() => {
    if (reloj.current) clearTimeout(reloj.current)
    void escribir()
  }, [escribir])

  useEffect(() => {
    if (!activo) return
    if (valor === guardado) {
      if (reloj.current) clearTimeout(reloj.current)
      return
    }
    setEstado('pendiente')
    if (reloj.current) clearTimeout(reloj.current)
    reloj.current = setTimeout(() => void escribir(), espera)
    return () => {
      if (reloj.current) clearTimeout(reloj.current)
    }
  }, [valor, guardado, activo, espera, escribir])

  /** El aviso del navegador si quedara algo sin guardar al cerrar. */
  useEffect(() => {
    const alSalir = (ev: BeforeUnloadEvent) => {
      if (ultimo.current !== yaGuardado.current) ev.preventDefault()
    }
    window.addEventListener('beforeunload', alSalir)
    return () => window.removeEventListener('beforeunload', alSalir)
  }, [])

  return { estado, guardarYa, error }
}

/** El mismo estado, dicho en cristiano. */
export function textoDelEstado(estado: EstadoGuardado): string | null {
  if (estado === 'pendiente') return 'Escribiendo…'
  if (estado === 'guardando') return 'Guardando…'
  if (estado === 'guardado') return 'Guardado'
  if (estado === 'error') return 'No se pudo guardar'
  return null
}
