'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { seedWhatsappMessages } from '../services/seedWhatsappMessages'

interface Props {
  launchId: string
}

/**
 * Pantalla de carga visible la primera vez que el usuario entra a /whatsapp
 * si no hay mensajes generados todavía. Dispara `seedWhatsappMessages`,
 * tarda 15-30s mientras la IA redacta toda la secuencia, y al terminar
 * hace `router.refresh()` para que el server component renderice el
 * calendario.
 *
 * El server action es idempotente — si por alguna razón se monta dos veces
 * (StrictMode), la 2ª llamada retorna `insertedCount: 0` sin regenerar.
 */
export function WhatsappBootstrap({ launchId }: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [stage, setStage] = useState<'running' | 'done' | 'error'>('running')
  const firedRef = useRef(false)

  useEffect(() => {
    if (firedRef.current) return
    firedRef.current = true

    seedWhatsappMessages(launchId)
      .then((res) => {
        if (!res.success) {
          setStage('error')
          setError(res.error ?? 'Error generando los mensajes')
          return
        }
        setStage('done')
        setTimeout(() => router.refresh(), 600)
      })
      .catch((e) => {
        setStage('error')
        setError(e instanceof Error ? e.message : String(e))
      })
  }, [launchId, router])

  return (
    <div className="mx-auto max-w-2xl py-8">
      <div className="rounded-[14px] border border-garnet-pale bg-garnet-faint/40 px-6 py-10 text-center">
        {stage === 'running' && (
          <>
            <motion.div
              className="mx-auto mb-4 inline-block rounded-full bg-garnet-deep px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-cream"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              ✦ IA redactando WhatsApps
            </motion.div>
            <h2 className="font-display text-xl font-bold text-garnet-deep sm:text-2xl">
              Generando la secuencia completa de mensajes…
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-[1.6] text-neutral-600">
              Calculamos las fechas absolutas desde tu evento + carrito, y la IA
              redacta cada mensaje en tu tono de marca: pre-evento, evento,
              carrito y cierre. Tarda 20-40 segundos.
            </p>
            <motion.div
              className="mx-auto mt-7 h-1.5 w-72 overflow-hidden rounded-full bg-neutral-200"
              aria-hidden
            >
              <motion.div
                className="h-full bg-garnet-deep"
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                style={{ width: '40%' }}
              />
            </motion.div>
          </>
        )}

        {stage === 'done' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="mb-3 inline-block rounded-full bg-status-green-bg px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-status-green">
              ✓ Listo
            </div>
            <h2 className="font-display text-xl font-bold text-garnet-deep">
              Secuencia generada
            </h2>
            <p className="mt-2 text-[13px] text-neutral-600">Cargando el calendario…</p>
          </motion.div>
        )}

        {stage === 'error' && (
          <div>
            <div className="mb-3 inline-block rounded-full bg-status-red-bg px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-status-red">
              ! Error
            </div>
            <h2 className="font-display text-xl font-bold text-garnet-deep">
              No se pudo generar la secuencia
            </h2>
            <p className="mt-2 text-[13px] text-neutral-600">{error}</p>
            <div className="mt-4 flex justify-center gap-2">
              <button
                onClick={() => window.location.reload()}
                className="btn-primary btn-sm"
              >
                Reintentar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
