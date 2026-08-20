'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createPipeline } from '../services/pipelinesService'

interface Props {
  open: boolean
  onClose: () => void
}

/**
 * Modal pequeño para crear un pipeline nuevo. Al guardar, el server crea el
 * registro + 6 stages predeterminados y redirige al kanban con `?pipeline=<id>`.
 */
export function CreatePipelineModal({ open, onClose }: Props) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (open) {
      setName('')
      setError(null)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  function submit() {
    if (!name.trim()) {
      setError('El nombre no puede estar vacío')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await createPipeline({ name: name.trim() })
      if (!res.success) {
        setError(res.error ?? 'Error al crear pipeline')
        return
      }
      onClose()
      if (res.pipeline) {
        const url = new URL(window.location.href)
        url.searchParams.set('pipeline', res.pipeline.id)
        router.push(url.pathname + url.search, { scroll: false })
      } else {
        router.refresh()
      }
    })
  }

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
      <div className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[14px] border border-neutral-200 bg-cream shadow-[0_24px_64px_rgba(0,0,0,0.24)]">
        <header className="border-b border-neutral-200 px-5 py-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
            Pipeline nuevo
          </p>
          <h2 className="mt-0.5 text-[16px] font-black text-salvaje-deep">
            Crear pipeline
          </h2>
        </header>
        <div className="p-5">
          <p className="mb-3 text-[12.5px] text-neutral-700">
            Cada pipeline representa un proceso de venta o seguimiento (un producto,
            un servicio, un funnel post-evento…). Se crea con 6 etapas estándar que
            podrás renombrar después.
          </p>
          <label className="block">
            <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
              Nombre del pipeline
            </span>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  submit()
                }
              }}
              placeholder="Ej: Lanzamiento Diosas · Seguimiento post-evento"
              className="w-full rounded-[10px] border border-neutral-200 bg-cream px-2.5 py-2 text-[13px] focus:border-salvaje-deep focus:outline-none"
            />
          </label>
          {error && (
            <p className="mt-2 rounded-[10px] border border-status-red/30 bg-status-red-bg px-3 py-2 text-[12px] text-status-red">
              {error}
            </p>
          )}
        </div>
        <footer className="flex items-center justify-end gap-2 border-t border-neutral-200 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-neutral-200 bg-cream px-3 py-1.5 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={isPending || !name.trim()}
            className="rounded-md bg-salvaje-deep px-4 py-1.5 text-[12px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-50"
          >
            {isPending ? 'Creando…' : 'Crear pipeline'}
          </button>
        </footer>
      </div>
    </>
  )
}
