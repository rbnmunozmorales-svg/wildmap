'use client'

import { useTransition } from 'react'
import { entrarAWildMap } from './acciones'

/** El botón que cierra la bienvenida y abre la casa. */
export function BotonEntrar() {
  const [entrando, empezar] = useTransition()
  return (
    <button
      type="button"
      disabled={entrando}
      onClick={() => empezar(async () => { await entrarAWildMap() })}
      className="bg-metal-verde mt-9 inline-flex items-center gap-3 rounded-xl px-9 py-4 text-[15px] font-bold text-white transition-transform hover:scale-[1.01] disabled:opacity-60"
    >
      {entrando ? 'Entrando…' : 'Entrar a WildMap'}
      <span aria-hidden className="text-[12px] opacity-70">
        →
      </span>
    </button>
  )
}
