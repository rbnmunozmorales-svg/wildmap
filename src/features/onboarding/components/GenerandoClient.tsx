'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { BrainLoader } from './BrainLoader'
import {
  runFullGeneration,
  type GenerationCategory,
} from '../services/runFullGeneration'
import { TRAS_ENTRAR } from '@/lib/rutas'

interface Props {
  launchId: string
  launchName: string
}

const CATEGORIES: Array<{
  key: GenerationCategory
  label: string
  emoji: string
  /** Tiempo aproximado en segundos — se usa para la animación de progreso. */
  etaSec: number
}> = [
  { key: 'oferta',             label: 'Generando tu oferta completa (8 bloques)',     emoji: '✦', etaSec: 25 },
  { key: 'avatar',             label: 'Creando tu avatar e ideal client',              emoji: '👤', etaSec: 20 },
  { key: 'slides',             label: 'Generando tus 42 slides con guión + imágenes',  emoji: '🎬', etaSec: 90 },
  { key: 'landing_captacion',  label: 'Construyendo tu landing de captación',          emoji: '🌱', etaSec: 30 },
  { key: 'landing_venta',      label: 'Construyendo tu landing de venta',              emoji: '💰', etaSec: 30 },
  { key: 'creator_images',     label: 'Generando tus 3 escenas con IA (image-to-image)', emoji: '🎭', etaSec: 60 },
  { key: 'emails',             label: 'Pre-cargando los 23 emails del lanzamiento',    emoji: '📧', etaSec: 12 },
  { key: 'crm',                label: 'Configurando tu pipeline CRM',                  emoji: '📊', etaSec: 4 },
]

type Status = 'pending' | 'running' | 'ok' | 'failed'

export function GenerandoClient({ launchId, launchName }: Props) {
  const router = useRouter()
  const [statuses, setStatuses] = useState<Record<GenerationCategory, Status>>(() => {
    const init = {} as Record<GenerationCategory, Status>
    for (const c of CATEGORIES) init[c.key] = 'running' // todas arrancan al mismo tiempo
    return init
  })
  const [stage, setStage] = useState<'running' | 'done' | 'error'>('running')
  const [error, setError] = useState<string | null>(null)
  const [details, setDetails] = useState<Map<GenerationCategory, string | undefined>>(new Map())
  const [elapsed, setElapsed] = useState(0)
  const firedRef = useRef(false)

  useEffect(() => {
    if (firedRef.current) return
    firedRef.current = true

    const t0 = Date.now()
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000)

    runFullGeneration(launchId)
      .then((res) => {
        clearInterval(tick)
        if (res.fatalError) {
          setStage('error')
          setError(res.fatalError)
          return
        }
        const next: Record<GenerationCategory, Status> = { ...statuses }
        const dts = new Map<GenerationCategory, string | undefined>()
        for (const r of res.results) {
          next[r.category] = r.ok ? 'ok' : 'failed'
          dts.set(r.category, r.detail)
        }
        setStatuses(next)
        setDetails(dts)
        setStage('done')
        setTimeout(() => router.push(TRAS_ENTRAR), 2200)
      })
      .catch((e) => {
        clearInterval(tick)
        setStage('error')
        setError(e instanceof Error ? e.message : String(e))
      })

    return () => clearInterval(tick)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchId])

  const totalEta = CATEGORIES.reduce((acc, c) => acc + c.etaSec, 0)
  const completedCount = Object.values(statuses).filter((s) => s === 'ok' || s === 'failed').length
  const overallProgress = stage === 'done' ? 100 : Math.min(95, (elapsed / Math.max(totalEta * 0.6, 30)) * 100)

  return (
    <div
      data-ob-canvas
      className="flex min-h-screen flex-col items-center justify-center px-6 py-10"
      style={{ backgroundColor: '#F7F3ED' }}
    >
      <div className="w-full max-w-2xl">
        <header className="mb-8 text-center">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4 }}
          >
            <div className="mx-auto mb-3 inline-block rounded-full bg-salvaje-faint px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-salvaje">
              ✦ La fábrica está construyendo tu lanzamiento
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mx-auto flex justify-center"
          >
            <BrainLoader width={280} height={220} />
          </motion.div>
          <h1 className="mt-2 font-display text-3xl font-bold text-salvaje-deep sm:text-4xl">
            {launchName}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-neutral-600">
            Estamos generando todo en paralelo: oferta, avatar, 42 slides, landings, 23 emails y tu CRM.
            Suele tardar 60-120 segundos.
          </p>
        </header>

        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-500">
            <span>{completedCount}/{CATEGORIES.length} completadas</span>
            <span>{elapsed}s</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-200">
            <motion.div
              className="h-full bg-salvaje"
              initial={false}
              animate={{ width: `${overallProgress}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft sm:p-6">
          <ul className="space-y-3">
            {CATEGORIES.map((c) => {
              const status = statuses[c.key]
              const detail = details.get(c.key)
              return (
                <li key={c.key} className="flex items-start gap-3">
                  <StatusDot status={status} />
                  <div className="flex-1">
                    <span
                      className={`text-sm ${
                        status === 'ok'
                          ? 'text-status-green'
                          : status === 'failed'
                            ? 'text-status-orange'
                            : status === 'running'
                              ? 'font-bold text-salvaje-deep'
                              : 'text-neutral-400'
                      }`}
                    >
                      <span className="mr-1">{c.emoji}</span>
                      {c.label}…
                    </span>
                    {detail && status === 'failed' && (
                      <div className="mt-0.5 text-[11px] text-neutral-500">{detail}</div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <AnimatePresence>
          {stage === 'done' && (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 rounded-xl border border-status-green bg-status-green-bg p-4 text-center text-sm text-status-green"
            >
              <strong>✓ Tu lanzamiento está listo.</strong>
              <p className="mt-1 text-xs">
                Llevándote al Dashboard. Revisa cada sección y personaliza lo que quieras.
              </p>
            </motion.div>
          )}

          {stage === 'error' && (
            <motion.div
              key="err"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 rounded-xl border border-status-red bg-status-red-bg p-4 text-sm text-status-red"
            >
              <strong>Falló la generación completa.</strong>
              <p className="mt-1 text-xs">{error}</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => window.location.reload()} className="btn-primary btn-sm">
                  Reintentar
                </button>
                <button
                  onClick={() => router.push(TRAS_ENTRAR)}
                  className="btn-ghost btn-sm"
                >
                  Ir al Dashboard
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function StatusDot({ status }: { status: Status }) {
  if (status === 'ok') {
    return (
      <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-status-green-bg text-[11px] font-bold text-status-green">
        ✓
      </span>
    )
  }
  if (status === 'failed') {
    return (
      <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-status-red-bg text-[11px] font-bold text-status-orange">
        !
      </span>
    )
  }
  if (status === 'running') {
    return (
      <span className="relative mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center">
        <motion.span
          className="absolute h-5 w-5 rounded-full bg-salvaje-pale"
          animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0.2, 0.6] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
        <span className="relative h-2 w-2 rounded-full bg-salvaje" />
      </span>
    )
  }
  return (
    <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white" />
  )
}
