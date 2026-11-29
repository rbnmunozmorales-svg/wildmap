'use client'

import { useState, useTransition, useRef, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import type { Launch } from '@/types/database'
import { setActiveLaunch } from '../services/setActiveLaunch'
import { DeleteLaunchModal } from './DeleteLaunchModal'

interface Props {
  /**
   * Crear lanzamientos a mano es cosa de Rubén.
   *
   * Un salvaje tiene UN camino, no tres. Antes este botón le dejaba
   * empezar otra vez desde cero con otro avatar, otra marca y otra
   * oferta, que es duplicar a la persona. Su siguiente ciclo se abre
   * cerrando el anterior, no creando un lanzamiento nuevo.
   */
  esAdmin?: boolean
  launches: Launch[]
  activeLaunchId: string | null
  canCreate: boolean
  planLabel: string
  used: number
  max: number
}

export function LaunchSelector({
  launches,
  activeLaunchId,
  canCreate,
  esAdmin = false,
  planLabel,
  used,
  max,
}: Props) {
  const [open, setOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Launch | null>(null)
  const [isPending, startTransition] = useTransition()
  const ref = useRef<HTMLDivElement>(null)
  const router = useRouter()

  const activeLaunch = launches.find((l) => l.id === activeLaunchId) ?? launches[0]

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  function handleSwitch(launchId: string) {
    if (launchId === activeLaunchId) {
      setOpen(false)
      return
    }
    startTransition(async () => {
      const res = await setActiveLaunch(launchId)
      if (res.success) {
        setOpen(false)
        router.refresh()
      }
    })
  }

  function handleCreate() {
    setOpen(false)
    if (canCreate) {
      router.push('/onboarding/nuevo')
    } else {
      router.push('/cuenta?upgrade=1')
    }
  }

  function handleDelete(launch: Launch) {
    setOpen(false)
    setDeleteTarget(launch)
  }

  return (
    <>
      <div ref={ref} className="relative mx-3 my-3.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full rounded-sm border border-white/12 bg-white/[0.07] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.11]"
        >
          <div className="mb-1 flex items-center justify-between text-[9.5px] uppercase tracking-wider text-white/40">
            <span>Lanzamiento activo</span>
            <span className="font-mono">
              {used}/{max === 999 ? '∞' : max}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[13px] font-bold text-white/[0.92]">
              {activeLaunch?.name ?? 'Sin lanzamiento'}
            </span>
            <span className="shrink-0 rounded-full bg-status-green-bg px-1.5 py-0.5 text-[9px] font-bold text-status-green">
              ● Activo
            </span>
          </div>
          <div className="mt-1 text-[9.5px] text-white/30">
            Plan {planLabel} · click para cambiar ↓
          </div>
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
              className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-sm border border-neutral-200 bg-white shadow-md"
            >
              <div className="border-b border-neutral-100 px-3 py-2 text-[10px] font-bold uppercase tracking-upper text-neutral-400">
                Mis lanzamientos ({launches.length})
              </div>
              <ul className="max-h-64 overflow-y-auto">
                {launches.map((l) => {
                  const isActive = l.id === activeLaunchId
                  return (
                    <li key={l.id} className="group relative">
                      <button
                        type="button"
                        onClick={() => handleSwitch(l.id)}
                        disabled={isPending}
                        className={`flex w-full items-center justify-between gap-3 py-2.5 pl-3 pr-9 text-left text-[13px] transition-colors ${
                          isActive
                            ? 'bg-salvaje-faint text-salvaje'
                            : 'text-neutral-700 hover:bg-neutral-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold">{l.name}</div>
                          {/* En una linea y recortada. El estado puede ser
                              largo ("CALENTAMIENTO") y se montaba encima
                              del "activo" de la derecha. */}
                          <div className="truncate text-[10px] text-neutral-400">
                            {l.profile_type === 'sonador' ? '🌱 Soñador' : '🚀 Lanzador'}
                            {' · '}
                            <span className="uppercase">{l.status.replace(/_/g, ' ')}</span>
                          </div>
                        </div>
                        {isActive && (
                          <span className="shrink-0 text-[10px] text-salvaje">✓ activo</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDelete(l)
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1.5 text-[10px] text-neutral-300 opacity-0 transition-all hover:bg-status-red-bg hover:text-status-red group-hover:opacity-100"
                        title={`Eliminar ${l.name}`}
                      >
                        🗑
                      </button>
                    </li>
                  )
                })}
              </ul>

              {esAdmin && (
              <div className="border-t border-neutral-100 p-2">
                <button
                  type="button"
                  onClick={handleCreate}
                  className={`w-full rounded-sm px-3 py-2 text-left text-[12.5px] font-bold transition-colors ${
                    canCreate
                      ? 'bg-salvaje-deep text-white'
                      : 'border border-dashed border-salvaje-border bg-salvaje-faint text-salvaje'
                  }`}
                >
                  {canCreate ? (
                    <>+ Crear nuevo lanzamiento</>
                  ) : (
                    <>
                      ⚡ Has alcanzado el límite ({used}/{max}).
                      <br />
                      <span className="text-[11px] font-normal">
                        Actualiza al Plan Pro para 3 simultáneos →
                      </span>
                    </>
                  )}
                </button>
              </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {deleteTarget && (
        <DeleteLaunchModal
          launch={deleteTarget}
          otherLaunches={launches.filter((l) => l.id !== deleteTarget.id)}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </>
  )
}
