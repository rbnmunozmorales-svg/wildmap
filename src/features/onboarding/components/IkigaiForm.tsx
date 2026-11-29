'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ikigaiQuestions, type IkigaiAnswers } from '../types'
import { submitIkigai } from '../services/onboardingService'
import { ImproveWithAI } from './ImproveWithAI'
import { MicButton } from './MicButton'

type Answers = Partial<IkigaiAnswers>

// PAGE_BG ahora vive en OnboardingShell — el form ya no pinta fondo
const SALVAJE_DEEP = '#244B4B'
const SALVAJE_BORDER = '#2F6262'
const SUBTITLE_GRAY = '#8A7070'
const TEXT_DARK = '#2A1A1E'

const fontSerif = "'Playfair Display', Georgia, serif"
const fontSans = "'Inter', system-ui, sans-serif"

/**
 * Cuestionario Ikigai (Soñador) — V4 visual (2026-04-30).
 *
 * 4 preguntas (PASIÓN / HABILIDADES / MISIÓN / MERCADO) con barra de
 * progreso lineal cuyo color cambia por sección (rojo / ámbar / verde
 * / azul). Diseño editorial sobre fondo crema #F7F3ED, pregunta serif
 * granate centrada, textarea ancho con borde granate, dos pills:
 * "Mejorar con la IA ✦" (granate medio #5A9A9A) y "Continuar →"
 * (granate oscuro #244B4B).
 */
export function IkigaiForm() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answers>({})
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const total = ikigaiQuestions.length
  const current = ikigaiQuestions[step]
  const value = (answers[current.key] ?? '') as string
  const canAdvance = value.trim().length >= 10
  const isLast = step === total - 1

  function updateCurrent(v: string) {
    setAnswers((prev) => ({ ...prev, [current.key]: v }))
  }

  function next() {
    if (!canAdvance) return
    setError(null)
    if (isLast) {
      submit()
      return
    }
    setStep((s) => Math.min(s + 1, total - 1))
  }

  // Listener global de teclado para ⌘/Ctrl + Enter — funciona aunque
  // el foco no esté en el textarea (p.ej. tras dictar por voz, abrir
  // la propuesta de "Mejorar con la IA" o pulsar fuera).
  // Usamos una ref para llamar siempre a la versión más reciente de
  // `next()` sin reattach del listener en cada render.
  const nextRef = useRef(next)
  nextRef.current = next
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        nextRef.current()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  function back() {
    setError(null)
    setStep((s) => Math.max(s - 1, 0))
  }

  function submit() {
    startTransition(async () => {
      try {
        await submitIkigai(answers as IkigaiAnswers)
      } catch (e) {
        if (e instanceof Error && e.message === 'NEXT_REDIRECT') return
        setError(e instanceof Error ? e.message : 'Error inesperado')
      }
    })
  }

  const progress = ((step + 1) / total) * 100

  return (
    // El form NO pinta su propio fondo ni min-h. Se monta dentro de
    // OnboardingShell, que provee el bg crema, el banner editorial y
    // la "card" sandier que envuelve todo este contenido.
    <div className="w-full" style={{ fontFamily: fontSans }}>
      <div className="w-full">
        {/* Indicador + barra de progreso ─────────────────────────── */}
        <div className="mb-12">
          <div
            className="mb-3 flex items-center justify-between"
            style={{
              fontSize: '11.5px',
              fontWeight: 700,
              letterSpacing: '0.12em',
              fontFamily: fontSans,
            }}
          >
            <span
              className="uppercase"
              style={{ color: current.barColor }}
            >
              <span style={{ marginRight: '8px', fontSize: '14px' }}>●</span>
              {current.label} – Pregunta {step + 1}/{total}
            </span>
            <span
              className="uppercase"
              style={{ color: current.barColor, opacity: 0.85 }}
            >
              {Math.round(progress)}%
            </span>
          </div>
          <div
            className="h-[3px] w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'rgba(0,0,0,0.06)' }}
          >
            <motion.div
              className="h-full rounded-full"
              initial={false}
              animate={{
                width: `${progress}%`,
                backgroundColor: current.barColor,
              }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* Pregunta + subtítulo + textarea ─────────────────────────── */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.key}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.35 }}
          >
            <h2
              className="text-center"
              style={{
                fontFamily: fontSerif,
                // Peso 600 (no 700) y tamaño claramente menor que el H1
                // del banner — establece jerarquía: la pregunta es
                // subordinada al título de la pantalla.
                fontWeight: 600,
                color: SALVAJE_DEEP,
                fontSize: 'clamp(1.25rem, 2.4vw, 1.75rem)',
                lineHeight: 1.3,
                letterSpacing: '-0.005em',
              }}
            >
              {current.question}
            </h2>

            <p
              className="mx-auto mt-4 max-w-2xl text-center"
              style={{
                fontFamily: fontSans,
                fontWeight: 300,
                color: SUBTITLE_GRAY,
                fontSize: '15px',
                lineHeight: 1.55,
              }}
            >
              {current.helper}
            </p>

            <div className="relative mt-10">
              <textarea
                autoFocus
                rows={7}
                value={value}
                onChange={(e) => updateCurrent(e.target.value)}
                placeholder="Escribe con detalle, sin prisa... antes de continuar dale a mejorar con la IA"
                className="ob-input block w-full resize-none transition-all focus:outline-none"
                onFocus={(e) => {
                  // En mobile el teclado virtual puede tapar el textarea.
                  // Pequeño delay para dejar que iOS abra el teclado y
                  // luego scrollIntoView centra el campo en la viewport.
                  if (typeof window !== 'undefined' && window.innerWidth <= 768) {
                    const el = e.currentTarget
                    setTimeout(() => {
                      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    }, 250)
                  }
                }}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: `1.5px solid ${SALVAJE_BORDER}`,
                  borderRadius: '14px',
                  // pb extra para que el botón de micrófono no tape el texto
                  padding: '18px 22px 52px',
                  lineHeight: 1.6,
                  fontFamily: fontSans,
                  color: TEXT_DARK,
                  boxShadow: 'none',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault()
                    next()
                  }
                }}
              />
              <MicButton value={value} onChange={updateCurrent} />
              <style jsx>{`
                textarea::placeholder {
                  color: #8A7070;
                  font-style: italic;
                  opacity: 1;
                }
              `}</style>
            </div>
          </motion.div>
        </AnimatePresence>

        {error && (
          <p
            className="mt-4 text-sm"
            style={{ color: '#3A7A7A', fontFamily: fontSans }}
          >
            {error}
          </p>
        )}

        {/* Botones — Mejorar con la IA + Continuar.
            En mobile (max-width: 768px) ob-btn-primary fuerza w-100% en
            el Continuar; en desktop se queda alineado a la derecha por
            items-end. */}
        <div className="mt-6 flex flex-col items-stretch gap-3 sm:items-end">
          <ImproveWithAI
            variant="pill"
            pregunta={current.question}
            helper={current.helper}
            value={value}
            onApply={(text) => updateCurrent(text)}
          />

          <button
            type="button"
            onClick={next}
            disabled={!canAdvance || isPending}
            className="ob-btn-primary transition-all"
            style={{
              backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              color: '#FFFFFF',
              fontFamily: fontSans,
              fontWeight: 600,
              fontSize: '13px',
              letterSpacing: '0.02em',
              padding: '13px 36px',
              borderRadius: '10px',
              border: 'none',
              cursor: !canAdvance || isPending ? 'not-allowed' : 'pointer',
              opacity: !canAdvance || isPending ? 0.42 : 1,
              boxShadow:
                !canAdvance || isPending
                  ? 'none'
                  : 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
            }}
          >
            {isPending
              ? 'Guardando…'
              : isLast
                ? 'Ver propuestas →'
                : 'Continuar →'}
          </button>
        </div>

        {/* Atrás (sutil, abajo a la izquierda) ────────────────────── */}
        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            onClick={back}
            disabled={step === 0 || isPending}
            className="transition-opacity disabled:opacity-0"
            style={{
              fontFamily: fontSans,
              fontSize: '12.5px',
              fontWeight: 500,
              color: SUBTITLE_GRAY,
              background: 'transparent',
              border: 'none',
              cursor: step === 0 || isPending ? 'default' : 'pointer',
              padding: 0,
            }}
          >
            ← Atrás
          </button>
          <p
            style={{
              fontFamily: fontSans,
              fontSize: '11px',
              color: SUBTITLE_GRAY,
              opacity: 0.6,
            }}
          >
            ⌘/Ctrl + Enter para continuar
          </p>
        </div>
      </div>
    </div>
  )
}
