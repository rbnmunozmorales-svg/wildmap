'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { regeneratePropuestas, selectPropuesta } from '../services/propuestasService'
import { MAX_REGEN_INTENTOS, type Propuesta } from '../types/propuestas'

interface Props {
  launchId: string
  launchName: string
  /** Las 3 propuestas más recientes — se renderizan arriba destacadas. */
  currentInicial: Propuesta[]
  /** Histórico acumulado de regeneraciones previas (vacío en 1er render). */
  previousInicial: Propuesta[]
  /** Nº del intento actual (1 = primera generación, 2 = primera regen, …). */
  intentoInicial: number
}

interface SelectedRef {
  /** 'current' = del grupo más reciente · 'previous' = de los acumulados. */
  source: 'current' | 'previous'
  index: number
}

const PAGE_BG = '#F7F3ED'
const SALVAJE_DEEP = '#244B4B'
const SALVAJE_BORDER = '#2F6262'
const SUBTITLE_GRAY = '#8A7070'

const fontSerif = "'Playfair Display', Georgia, serif"
const fontScript = "'Caveat', 'Pacifico', cursive"
const fontSans = "'Inter', system-ui, sans-serif"

const MOTIVATIONAL =
  'En alguna de estas propuestas está el negocio que dentro de un año te alegrará haber elegido.'

export function PropuestasClient({
  launchId,
  launchName: _launchName,
  currentInicial,
  previousInicial,
  intentoInicial,
}: Props) {
  const [current, setCurrent] = useState<Propuesta[]>(currentInicial)
  const [previous, setPrevious] = useState<Propuesta[]>(previousInicial)
  const [intento, setIntento] = useState(intentoInicial)
  const [selected, setSelected] = useState<SelectedRef | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isRegen, startRegen] = useTransition()
  const [isSelect, startSelect] = useTransition()
  const [historyOpen, setHistoryOpen] = useState(false)

  const max = MAX_REGEN_INTENTOS
  const canRegen = intento <= max

  function pickedPropuesta(): Propuesta | null {
    if (!selected) return null
    return selected.source === 'current'
      ? current[selected.index] ?? null
      : previous[selected.index] ?? null
  }

  function handleRegen() {
    if (!canRegen) return
    setError(null)
    startRegen(async () => {
      try {
        const res = await regeneratePropuestas(launchId)
        setPrevious(res.previous)
        setCurrent(res.current)
        setIntento(res.intento)
        setSelected(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error regenerando propuestas')
      }
    })
  }

  function handleConfirm() {
    const p = pickedPropuesta()
    if (!p) return
    setError(null)
    startSelect(async () => {
      try {
        await selectPropuesta(launchId, p)
      } catch (e) {
        if (e instanceof Error && e.message === 'NEXT_REDIRECT') return
        setError(e instanceof Error ? e.message : 'Error guardando elección')
      }
    })
  }

  return (
    <div
      data-ob-canvas
      className="min-h-screen w-full"
      style={{ backgroundColor: PAGE_BG, fontFamily: fontSans }}
    >
      {/* CABECERA — fuera del contenedor con max-width. Ocupa el
          ancho completo de la página. */}
      <header
        className="text-center"
        style={{
          width: '100%',
          maxWidth: '100%',
          padding: '56px 24px 0',
        }}
      >
          <p
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              color: SALVAJE_DEEP,
              fontSize: 'clamp(1.6rem, 3.4vw, 2.4rem)',
              lineHeight: 1.15,
              letterSpacing: '-0.005em',
            }}
          >
            Aquí comienza la{' '}
            <span
              style={{
                fontFamily: fontScript,
                fontWeight: 600,
                fontStyle: 'italic',
                fontSize: '1.35em',
                color: '#5A9A9A',
                marginLeft: '0.06em',
                display: 'inline-block',
              }}
            >
              Magia
            </span>
          </p>

          <h1
            className="ob-header-h1 mt-3"
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              color: SALVAJE_DEEP,
              lineHeight: 1.1,
              letterSpacing: '-0.01em',
            }}
          >
            Elige el camino de tu negocio digital
          </h1>

          <p
            className="mx-auto mt-6 max-w-2xl"
            style={{
              fontFamily: fontSans,
              fontWeight: 400,
              color: SUBTITLE_GRAY,
              fontSize: '15.5px',
              lineHeight: 1.6,
            }}
          >
            En alguna de estas propuestas está el negocio que dentro de un año te
            alegrará haber elegido.
          </p>

          <p
            className="mx-auto mt-3 max-w-2xl"
            style={{
              fontFamily: "'Lato', system-ui, sans-serif",
              fontStyle: 'italic',
              fontWeight: 400,
              color: SUBTITLE_GRAY,
              opacity: 0.85,
              fontSize: '13.5px',
              lineHeight: 1.55,
            }}
          >
            No te preocupes si algo no te encaja al 100%, más adelante podrás
            editar lo que quieras.
          </p>
      </header>

      {/* CONTENIDO INTERACTIVO — contenedor con max-width centrado */}
      <div className="mx-auto w-full max-w-6xl px-6 pb-14 sm:pb-20">
        {/* TARJETAS (grupo activo) ───────────────────────────────── */}
        <div className="mt-12">
          <PropuestasGrid
            propuestas={current}
            source="current"
            selected={selected}
            onPick={(i) => setSelected({ source: 'current', index: i })}
            disabled={isRegen || isSelect}
            intentoKey={intento}
          />
        </div>

        {/* CTA principal + REGENERAR ─────────────────────────────── */}
        {error && (
          <div
            className="mx-auto mt-6 max-w-2xl rounded-lg px-4 py-3 text-center text-sm"
            style={{
              backgroundColor: 'rgba(58, 122, 122,0.08)',
              color: '#3A7A7A',
              fontFamily: fontSans,
            }}
          >
            {error}
          </div>
        )}

        <div className="mt-10 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selected || isSelect || isRegen}
            className="transition-all"
            style={{
              backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              color: '#FFFFFF',
              fontFamily: fontSans,
              fontWeight: 600,
              fontSize: '13.5px',
              letterSpacing: '0.02em',
              padding: '14px 38px',
              borderRadius: '10px',
              border: 'none',
              cursor:
                !selected || isSelect || isRegen ? 'not-allowed' : 'pointer',
              opacity: !selected || isSelect || isRegen ? 0.42 : 1,
              boxShadow:
                !selected || isSelect || isRegen
                  ? 'none'
                  : 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
            }}
          >
            {isSelect ? 'Avanzando…' : 'Elegir esta propuesta →'}
          </button>

          {canRegen ? (
            <button
              type="button"
              onClick={handleRegen}
              disabled={isRegen || isSelect}
              className="transition-all disabled:cursor-not-allowed"
              style={{
                fontFamily: fontSans,
                fontWeight: 500,
                fontSize: '12.5px',
                color: SALVAJE_DEEP,
                background: 'transparent',
                border: `1px solid ${SALVAJE_BORDER}`,
                borderRadius: '10px',
                padding: '9px 22px',
                opacity: isRegen || isSelect ? 0.5 : 1,
                cursor: isRegen || isSelect ? 'wait' : 'pointer',
              }}
              title={
                isRegen
                  ? 'Regenerando…'
                  : `Regenerar propuestas (${intento - 1}/${max} usadas)`
              }
            >
              {isRegen
                ? '✦ Regenerando…'
                : `↻ Regenerar propuestas · ${Math.max(max - (intento - 1), 0)} restantes`}
            </button>
          ) : (
            <p
              style={{
                fontFamily: fontSans,
                fontSize: '11.5px',
                color: SUBTITLE_GRAY,
                opacity: 0.75,
              }}
            >
              Has agotado las {max} regeneraciones — elige una de las propuestas
              acumuladas para continuar.
            </p>
          )}
        </div>

        {/* HISTORIAL COLAPSABLE ──────────────────────────────────── */}
        {previous.length > 0 && (
          <div className="mt-14">
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className="mx-auto flex w-full max-w-3xl items-center justify-between rounded-xl px-5 py-4 transition-colors"
              style={{
                backgroundColor: 'rgba(255,255,255,0.45)',
                border: `1px dashed ${SALVAJE_BORDER}`,
                fontFamily: fontSans,
                color: SALVAJE_DEEP,
                cursor: 'pointer',
              }}
            >
              <span className="flex items-center gap-3 text-left">
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                  }}
                >
                  Propuestas anteriores · {previous.length}
                </span>
                <span
                  className="hidden sm:inline"
                  style={{
                    fontFamily: "'Lato', system-ui, sans-serif",
                    fontStyle: 'italic',
                    fontSize: '13px',
                    fontWeight: 400,
                    color: SUBTITLE_GRAY,
                    opacity: 0.85,
                  }}
                >
                  «{MOTIVATIONAL}»
                </span>
              </span>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  transform: historyOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease',
                  display: 'inline-block',
                }}
              >
                ▾
              </span>
            </button>

            <AnimatePresence initial={false}>
              {historyOpen && (
                <motion.div
                  key="history-grid"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  style={{ overflow: 'hidden' }}
                >
                  <div className="mt-6">
                    <PropuestasGrid
                      propuestas={previous}
                      source="previous"
                      selected={selected}
                      onPick={(i) =>
                        setSelected({ source: 'previous', index: i })
                      }
                      disabled={isRegen || isSelect}
                      intentoKey={-1}
                      muted
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  )
}

function PropuestasGrid({
  propuestas,
  source,
  selected,
  onPick,
  disabled,
  intentoKey,
  muted = false,
}: {
  propuestas: Propuesta[]
  source: 'current' | 'previous'
  selected: SelectedRef | null
  onPick: (idx: number) => void
  disabled: boolean
  intentoKey: number
  muted?: boolean
}) {
  return (
    <div className="ob-cards-grid ob-cards-grid-three">
      <AnimatePresence mode="popLayout">
        {propuestas.map((p, idx) => {
          const isSelected =
            selected?.source === source && selected.index === idx
          return (
            <motion.button
              key={`${source}-${intentoKey}-${idx}-${p.titulo}`}
              type="button"
              onClick={() => onPick(idx)}
              disabled={disabled}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.28, delay: idx * 0.06 }}
              className="group relative flex h-full flex-col text-left disabled:cursor-not-allowed"
              style={{
                backgroundColor: muted
                  ? 'rgba(255,255,255,0.55)'
                  : '#FFFFFF',
                border: isSelected
                  ? `2px solid ${SALVAJE_DEEP}`
                  : `1.5px solid ${SALVAJE_BORDER}`,
                borderRadius: '16px',
                padding: '26px 24px 24px',
                boxShadow: isSelected
                  ? '0 10px 30px -14px rgba(36, 75, 75,0.35)'
                  : 'none',
                opacity: disabled ? 0.55 : 1,
                margin: isSelected ? '-0.5px' : 0,
              }}
            >
              {isSelected && (
                <span
                  className="absolute -top-2.5 right-4 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                  style={{
                    backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
                    color: '#FFFFFF',
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                  }}
                >
                  ✓ Elegida
                </span>
              )}

              {/* TÍTULO (sin etiqueta) */}
              <h2
                style={{
                  fontFamily: fontSerif,
                  fontWeight: 700,
                  color: SALVAJE_DEEP,
                  fontSize: '18.5px',
                  lineHeight: 1.25,
                  letterSpacing: '-0.005em',
                }}
              >
                {p.titulo}
              </h2>

              <Field label="Promesa">{p.promesa}</Field>
              <Field label="Avatar">{p.avatar}</Field>
              <Field label="Qué vende">{p.que_vende}</Field>
            </motion.button>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="mt-4">
      <div
        style={{
          fontFamily: "'Inter', system-ui, sans-serif",
          fontSize: '10px',
          fontWeight: 700,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: SALVAJE_DEEP,
          opacity: 0.85,
          marginBottom: '6px',
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: "'Inter', system-ui, sans-serif",
          fontSize: '13px',
          fontWeight: 400,
          color: '#2A1A1E',
          lineHeight: 1.55,
        }}
      >
        {children}
      </div>
    </div>
  )
}
