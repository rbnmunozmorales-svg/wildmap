'use client'

import { useState, useTransition } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import type { Launch } from '@/types/database'
import { deleteLaunch } from '../services/deleteLaunch'

interface Props {
  launch: Launch
  otherLaunches: Launch[]
  onClose: () => void
}

export function DeleteLaunchModal({ launch, otherLaunches, onClose }: Props) {
  const [confirmText, setConfirmText] = useState('')
  const [transferLeads, setTransferLeads] = useState(false)
  const [transferTo, setTransferTo] = useState<string>(otherLaunches[0]?.id ?? '')
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const confirmRequired = launch.name
  const canDelete = confirmText.trim() === confirmRequired.trim() && !isPending

  function handleDelete() {
    setError(null)
    startTransition(async () => {
      const res = await deleteLaunch({
        launchId: launch.id,
        transferLeadsTo: transferLeads ? transferTo : null,
      })
      if (res.success) {
        onClose()
        router.refresh()
      } else {
        setError(res.error ?? 'Error al eliminar')
      }
    })
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex items-center justify-center bg-neutral-900/50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          className="w-full max-w-lg overflow-hidden rounded border border-neutral-200 bg-white shadow-md"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="border-b border-neutral-100 bg-status-red-bg px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">⚠️</span>
              <div>
                <h2 className="text-base font-bold text-status-red">
                  Eliminar lanzamiento
                </h2>
                <p className="text-[12px] text-status-red/80">
                  Esta acción es irreversible
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-5 text-[13px] text-neutral-700">
            <p>
              Vas a eliminar <strong>{launch.name}</strong> y todo su contenido:
            </p>
            <ul className="space-y-1 rounded-sm border border-neutral-100 bg-neutral-50 p-3 text-[12.5px]">
              <li className="flex items-start gap-2">
                <span className="text-status-red">✕</span> Oferta (8 bloques generados)
              </li>
              <li className="flex items-start gap-2">
                <span className="text-status-red">✕</span> Avatar (Cliente Ideal + Tu Autoridad)
              </li>
              <li className="flex items-start gap-2">
                <span className="text-status-red">✕</span> Landing de captación (11 secciones)
              </li>
              <li className="flex items-start gap-2">
                <span className="text-status-red">✕</span> Respuestas del onboarding
              </li>
              <li className="flex items-start gap-2">
                <span className="text-status-red">✕</span> Identidad de marca
              </li>
              <li className="flex items-start gap-2 text-neutral-400">
                <span className="text-status-red">✕</span> Todos los leads captados (próximamente Fase 3)
              </li>
            </ul>

            {otherLaunches.length > 0 && (
              <div className="rounded-sm border border-status-blue/30 bg-status-blue-bg p-3">
                <label className="flex items-start gap-2 text-[12.5px] text-status-blue">
                  <input
                    type="checkbox"
                    checked={transferLeads}
                    onChange={(e) => setTransferLeads(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Transferir leads a otro lanzamiento</strong> antes de borrar.
                    Se reasignarán todos los contactos captados a:
                  </span>
                </label>
                {transferLeads && (
                  <select
                    value={transferTo}
                    onChange={(e) => setTransferTo(e.target.value)}
                    className="mt-2 w-full rounded-sm border border-neutral-200 bg-white px-3 py-1.5 text-[12.5px]"
                  >
                    {otherLaunches.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-upper text-neutral-500">
                Para confirmar, escribe el nombre del lanzamiento
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder={confirmRequired}
                className="mt-1 block w-full rounded-sm border border-neutral-300 px-3 py-2 text-[13px] focus:border-status-red focus:outline-none focus:ring-1 focus:ring-status-red"
              />
              <p className="mt-1 text-[11px] text-neutral-400">
                Escribe exactamente: <code className="rounded bg-neutral-100 px-1 font-mono">{confirmRequired}</code>
              </p>
            </div>

            {error && (
              <div className="rounded-sm border border-status-red/30 bg-status-red-bg p-2 text-[12px] text-status-red">
                {error}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-neutral-100 bg-neutral-50 px-5 py-3">
            <button type="button" onClick={onClose} className="btn-ghost btn-sm">
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={!canDelete}
              className="inline-flex items-center rounded-sm bg-status-red px-4 py-1.5 text-[13px] font-bold text-white transition-colors hover:bg-status-red/90 disabled:opacity-40"
            >
              {isPending ? 'Eliminando…' : 'Eliminar para siempre'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
