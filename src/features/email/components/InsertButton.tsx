'use client'

import { useState, useTransition, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { insertNodeAt } from '../services/emailFlow'

interface Props {
  flowId: string
  /** Posición donde se insertará el nuevo nodo (los siguientes se desplazan +1). */
  atPosition: number
}

/**
 * Botón circular "+" entre nodos del canvas. Al click muestra un mini menú
 * inline con opciones: añadir Espera o añadir Email.
 */
export function InsertButton({ flowId, atPosition }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const ref = useRef<HTMLDivElement | null>(null)

  // Click outside cierra
  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (!ref.current) return
      if (!ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  function insert(type: 'wait' | 'send') {
    setOpen(false)
    startTransition(async () => {
      const res = await insertNodeAt({ flow_id: flowId, type, at_position: atPosition })
      if (res.success) router.refresh()
    })
  }

  return (
    <div ref={ref} className="relative my-2 flex flex-col items-center">
      {/* Línea conectora superior es responsabilidad del padre */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={isPending}
        className={`group/btn flex h-7 w-7 items-center justify-center rounded-full text-[14px] font-bold transition-all disabled:opacity-50 ${
          open
            ? 'rotate-45 bg-salvaje-deep text-cream shadow-md'
            : 'border border-neutral-200 bg-cream text-neutral-400 opacity-0 hover:border-salvaje-deep hover:text-salvaje-deep group-hover/canvas:opacity-100'
        }`}
        title="Insertar nodo"
      >
        +
      </button>

      {open && (
        <div className="mt-2 flex gap-1 rounded-full border border-neutral-200 bg-cream px-1.5 py-1 shadow-md">
          <button
            type="button"
            onClick={() => insert('wait')}
            className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-neutral-700 hover:bg-sand"
          >
            <span>⏱</span>
            <span>Espera</span>
          </button>
          <button
            type="button"
            onClick={() => insert('send')}
            className="flex items-center gap-1.5 rounded-full bg-salvaje-deep px-3 py-1 text-[11px] font-bold text-cream hover:bg-salvaje-mid"
          >
            <span>✈</span>
            <span>Email</span>
          </button>
        </div>
      )}
    </div>
  )
}
