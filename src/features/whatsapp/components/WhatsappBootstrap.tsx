'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { seedWhatsappMessages } from '../services/seedWhatsappMessages'

interface Props {
  launchId: string
  /**
   * 'fullscreen' (default) → ocupa toda la pantalla, usado cuando el
   *   lanzamiento no tiene NINGÚN mensaje (primera vez).
   * 'banner' → modo compacto encima del calendario existente, usado
   *   cuando solo falta hacer patch de la fase calentamiento. El
   *   resto del calendario sigue visible debajo y es navegable aunque
   *   esto falle.
   */
  variant?: 'fullscreen' | 'banner'
}

export function WhatsappBootstrap({ launchId, variant = 'fullscreen' }: Props) {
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

  if (variant === 'banner') {
    return <BootstrapBanner stage={stage} error={error} />
  }

  return (
    <div className="mx-auto max-w-2xl py-8">
      <div className="rounded-[14px] border border-salvaje-pale bg-salvaje-faint/40 px-6 py-10 text-center">
        {stage === 'running' && (
          <>
            <motion.div
              className="mx-auto mb-4 inline-block rounded-full bg-salvaje-deep px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-cream"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              ✦ IA redactando WhatsApps
            </motion.div>
            <h2 className="font-display text-xl font-bold text-salvaje-deep sm:text-2xl">
              Generando la secuencia completa de mensajes…
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-[1.6] text-neutral-600">
              Calculamos las fechas absolutas desde tu evento + carrito, y la IA
              redacta cada mensaje en tu tono de marca: calentamiento,
              pre-evento, evento, carrito y cierre. Tarda 20-40 segundos.
            </p>
            <motion.div
              className="mx-auto mt-7 h-1.5 w-72 overflow-hidden rounded-full bg-neutral-200"
              aria-hidden
            >
              <motion.div
                className="h-full bg-salvaje-deep"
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
            <h2 className="font-display text-xl font-bold text-salvaje-deep">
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
            <h2 className="font-display text-xl font-bold text-salvaje-deep">
              No se pudo generar la secuencia
            </h2>
            <p className="mt-2 text-[13px] text-neutral-600">
              {error ?? 'Error desconocido'}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                onClick={() => window.location.reload()}
                className="btn-primary btn-sm"
              >
                Reintentar
              </button>
              <a href="/camino" className="btn-ghost btn-sm">
                ← Volver al inicio
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Variante banner — compacta, NO bloquea el resto de la pantalla ─

function BootstrapBanner({
  stage,
  error,
}: {
  stage: 'running' | 'done' | 'error'
  error: string | null
}) {
  const COMMON =
    'flex items-start gap-3 rounded-xl px-4 py-3 text-[13px] leading-[1.5]'

  if (stage === 'running') {
    return (
      <div
        className={COMMON}
        style={{
          backgroundColor: 'rgba(36, 75, 75,0.06)',
          color: '#244B4B',
          fontFamily: "'Inter', system-ui, sans-serif",
          border: '1px solid rgba(36, 75, 75,0.10)',
        }}
      >
        <div className="mt-0.5 flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              aria-hidden
              style={{
                display: 'inline-block',
                width: 6,
                height: 6,
                borderRadius: '50%',
                backgroundColor: '#244B4B',
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
              }}
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.15, 0.85] }}
              transition={{
                duration: 1.4,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 0.22,
              }}
            />
          ))}
        </div>
        <div className="flex-1">
          <strong style={{ fontWeight: 700 }}>Generando encuestas…</strong>{' '}
          La IA está añadiendo 7 encuestas semanales (-10 a -4 días antes
          del evento). Tarda 15-30 segundos. Se actualizará al terminar.
        </div>
      </div>
    )
  }

  if (stage === 'done') {
    return (
      <div
        className={COMMON}
        style={{
          backgroundColor: 'rgba(31,138,78,0.10)',
          color: '#1F8A4E',
          fontFamily: "'Inter', system-ui, sans-serif",
          border: '1px solid rgba(31,138,78,0.20)',
        }}
      >
        <span style={{ fontSize: '14px' }}>✓</span>
        <div className="flex-1">
          Encuestas añadidas. Recarga la página para verlas.
        </div>
      </div>
    )
  }

  // stage === 'error'
  return (
    <div
      className={COMMON}
      style={{
        backgroundColor: 'rgba(58, 122, 122,0.08)',
        color: '#3A7A7A',
        fontFamily: "'Inter', system-ui, sans-serif",
        border: '1px solid rgba(58, 122, 122,0.20)',
      }}
    >
      <span style={{ fontSize: '14px' }}>!</span>
      <div className="flex-1">
        <strong style={{ fontWeight: 700 }}>
          No se pudieron generar las encuestas semanales.
        </strong>{' '}
        {error ?? 'Error desconocido'}. El resto del calendario funciona
        normal — pulsa{' '}
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            color: '#3A7A7A',
            textDecoration: 'underline',
            fontWeight: 600,
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            font: 'inherit',
          }}
        >
          Reintentar
        </button>{' '}
        para volver a probar.
      </div>
    </div>
  )
}
