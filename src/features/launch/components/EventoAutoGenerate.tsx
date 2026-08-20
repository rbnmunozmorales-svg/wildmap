'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { ensureEventoAiContent } from '../services/ensureEventoAiContent'

interface Props {
  launchId: string
}

/**
 * Pantalla de carga visible la primera vez que el usuario entra a
 * /mi-lanzamiento/evento si `launches.event_ai_generated == false`.
 *
 * Dispara `ensureEventoAiContent(launchId)` al montar (una sola vez), tarda
 * 15-30s mientras la IA genera promesa/transformación/why_attend/takeaways/
 * modules, y al terminar hace `router.refresh()` para que el server
 * component renderice el `EventoForm` con los datos rellenos.
 *
 * El server action es idempotente (flag `event_ai_generated`) — si por
 * alguna razón el componente se monta dos veces (StrictMode dev), la 2ª
 * llamada retorna inmediatamente sin regenerar.
 */
export function EventoAutoGenerate({ launchId }: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [filled, setFilled] = useState<string[]>([])
  const [stage, setStage] = useState<'running' | 'done' | 'error'>('running')
  const firedRef = useRef(false)

  useEffect(() => {
    if (firedRef.current) return
    firedRef.current = true

    ensureEventoAiContent(launchId)
      .then((res) => {
        if (!res.success) {
          setStage('error')
          setError(res.error ?? 'Error generando contenido del evento')
          return
        }
        setFilled(res.filled)
        setStage('done')
        // Refresca el server component → re-renderiza con los campos rellenos
        setTimeout(() => router.refresh(), 600)
      })
      .catch((e) => {
        setStage('error')
        setError(e instanceof Error ? e.message : String(e))
      })
  }, [launchId, router])

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-[14px] border border-salvaje-pale bg-salvaje-faint/40 px-6 py-10 text-center">
        {stage === 'running' && (
          <>
            <motion.div
              className="mx-auto mb-4 inline-block rounded-full bg-salvaje-deep px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-cream"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              ✦ IA trabajando
            </motion.div>
            <h2 className="font-display text-xl font-bold text-salvaje-deep sm:text-2xl">
              Generando contenido del evento con IA…
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-[1.6] text-neutral-600">
              Estamos rellenando la promesa, transformación, takeaways y temario
              día a día a partir de las respuestas de tu onboarding. Suele
              tardar 15-30 segundos.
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
            <ul className="mx-auto mt-6 grid max-w-sm gap-1 text-left text-[12px] text-neutral-500">
              <li>· Promesa del evento</li>
              <li>· Transformación concreta del asistente</li>
              <li>· Por qué deben asistir ahora</li>
              <li>· 5 takeaways</li>
              <li>· Temario de cada día</li>
            </ul>
          </>
        )}

        {stage === 'done' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="mx-auto mb-3 inline-block rounded-full bg-status-green-bg px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-status-green">
              ✓ Listo
            </div>
            <h2 className="font-display text-xl font-bold text-salvaje-deep">
              Contenido generado
            </h2>
            <p className="mt-2 text-[13px] text-neutral-600">
              Recargando con los {filled.length} campo{filled.length === 1 ? '' : 's'} relleno{filled.length === 1 ? '' : 's'}…
            </p>
          </motion.div>
        )}

        {stage === 'error' && (
          <div>
            <div className="mb-3 inline-block rounded-full bg-status-red-bg px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-status-red">
              ! Error
            </div>
            <h2 className="font-display text-xl font-bold text-salvaje-deep">
              No se pudo generar el contenido
            </h2>
            <p className="mt-2 text-[13px] text-neutral-600">{error}</p>
            <div className="mt-4 flex justify-center gap-2">
              <button
                onClick={() => {
                  firedRef.current = false
                  setStage('running')
                  setError(null)
                  // Re-disparar mediante remount key
                  router.refresh()
                }}
                className="btn-primary btn-sm"
              >
                Reintentar
              </button>
              <button
                onClick={() => router.refresh()}
                className="btn-ghost btn-sm"
              >
                Continuar sin generar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
