'use client'

import { useState, useTransition } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { setProfileType } from '../services/onboardingService'

type Perfil = 'sonador' | 'creador' | 'lanzador'

interface Props {
  mode?: 'initial' | 'new-launch'
}

const perfiles: Array<{
  value: Perfil
  emoji: string
  title: string
  tagline: string
  description: string
}> = [
  {
    value: 'sonador',
    emoji: '🌱',
    title: 'Soy Soñador',
    tagline: 'Quiero dedicarme al mundo digital',
    description:
      'Todavía no sé bien qué producto crear o por dónde empezar. Quiero que la plataforma me guíe desde cero para descubrir mi nicho y construir mi primer lanzamiento.',
  },
  {
    value: 'creador',
    emoji: '✨',
    title: 'Soy Creador',
    tagline: 'Ya hago 1:1 y quiero escalar',
    description:
      'Soy psicólogo, coach o terapeuta. Ya trabajo con clientes uno a uno y quiero crear mi primera formación o programa escalable para llegar a más personas sin perder calidad.',
  },
  {
    value: 'lanzador',
    emoji: '🚀',
    title: 'Soy Experto',
    tagline: 'Ya vendo productos digitales',
    description:
      'Conozco mi mercado. Tengo un producto o servicio y quiero automatizar el lanzamiento, centralizar mis herramientas y escalar con IA.',
  },
]

const GARNET = '#6B1A1A'
const GARNET_BORDER = '#7B2D2D'
const CARD_SELECTED_BG = '#F5EDE6'
const PAGE_BG = '#F0EBE1'

const fontSerif = "'Playfair Display', Georgia, serif"
const fontScript = "'Caveat', 'Pacifico', cursive"
const fontSans = "'Inter', system-ui, sans-serif"

/**
 * Selector de perfil. Tres modos visuales (Soñador / Creador / Experto).
 * - initial: onboarding inicial, guarda profile_type en profiles y redirige
 * - new-launch: nuevo lanzamiento adicional, solo redirige (no sobrescribe perfil)
 *
 * Diseño 2026-04-30: hero editorial con fuentes Playfair + Caveat, fondo
 * crema #F0EBE1, 3 tarjetas blancas con borde granate, botón pill granate.
 */
export function ProfileSelector({ mode = 'initial' }: Props) {
  const [selected, setSelected] = useState<Perfil | null>(null)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  function handleContinue() {
    if (!selected) return
    setError(null)
    startTransition(async () => {
      try {
        if (mode === 'initial') {
          await setProfileType(selected)
        } else {
          router.push(`/onboarding/nuevo/${selected}`)
        }
      } catch (e) {
        if (e instanceof Error && e.message === 'NEXT_REDIRECT') return
        setError(e instanceof Error ? e.message : 'Error inesperado')
      }
    })
  }

  return (
    <div
      className="flex min-h-screen w-full flex-col items-center justify-start py-14 sm:py-20"
      style={{ backgroundColor: PAGE_BG, fontFamily: fontSans }}
    >
      {/* HERO — fuera de cualquier contenedor con max-width. Ocupa
          el 100% del ancho de la página, con su propia padding lateral. */}
      <header
        className="text-center"
        style={{
          width: '100%',
          maxWidth: '100%',
          padding: '0 24px',
        }}
      >
          {mode === 'initial' ? (
            <h1
              className="leading-[1.05]"
              style={{
                fontFamily: fontSerif,
                fontWeight: 700,
                color: GARNET,
                fontSize: 'clamp(2.4rem, 5.6vw, 4.2rem)',
                letterSpacing: '-0.01em',
              }}
            >
              <span className="block">
                Despertemos el{' '}
                <span
                  style={{
                    fontFamily: fontScript,
                    fontWeight: 600,
                    fontStyle: 'italic',
                    fontSize: '1.18em',
                    color: '#A85565',
                    marginLeft: '0.06em',
                    display: 'inline-block',
                  }}
                >
                  poder
                </span>
              </span>
              <span className="block">
                que vive en ti, sin importar{' '}
                <span
                  style={{
                    fontFamily: fontScript,
                    fontWeight: 600,
                    fontStyle: 'italic',
                    fontSize: '1.18em',
                    color: '#A85565',
                    marginLeft: '0.06em',
                    display: 'inline-block',
                  }}
                >
                  donde partes.
                </span>
              </span>
            </h1>
          ) : (
            <h1
              className="leading-[1.1]"
              style={{
                fontFamily: fontSerif,
                fontWeight: 700,
                color: GARNET,
                fontSize: 'clamp(2rem, 4.6vw, 3.4rem)',
              }}
            >
              ¿Cómo enfocamos este nuevo lanzamiento?
            </h1>
          )}

          <div className="mt-8">
            <p
              style={{
                fontFamily: fontSerif,
                fontWeight: 600,
                color: GARNET,
                fontSize: 'clamp(1.05rem, 1.6vw, 1.35rem)',
                letterSpacing: '0.01em',
              }}
            >
              ¿Con cuál te identificas?
            </p>
            <p
              className="mx-auto mt-3 max-w-xl"
              style={{
                fontFamily: "'Lato', system-ui, sans-serif",
                fontStyle: 'italic',
                fontWeight: 400,
                color: GARNET,
                opacity: 0.78,
                fontSize: '14.5px',
                lineHeight: 1.55,
              }}
            >
              «Tu experiencia en WildsLaunch cambia según el perfil que elijas —
              elige el que más se acerque a donde estás hoy.»
            </p>
          </div>
        </header>

        {/* CONTENIDO INTERACTIVO — contenedor con max-width centrado */}
        <div className="mx-auto w-full max-w-5xl px-6">
        {/* TARJETAS ─────────────────────────────────────────────────── */}
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {perfiles.map((p, i) => {
            const isSelected = selected === p.value
            return (
              <motion.button
                key={p.value}
                type="button"
                onClick={() => setSelected(p.value)}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.32 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.985 }}
                className="group relative flex flex-col text-left transition-all"
                style={{
                  backgroundColor: isSelected ? CARD_SELECTED_BG : '#FFFFFF',
                  border: isSelected
                    ? `2px solid ${GARNET}`
                    : `1.5px solid ${GARNET_BORDER}`,
                  borderRadius: '16px',
                  padding: '28px 24px 26px',
                  boxShadow: 'none',
                  // Compensa el +0.5px del borde al seleccionar para que no
                  // se desplace la tarjeta
                  margin: isSelected ? '-0.5px' : 0,
                }}
              >
                <div
                  style={{
                    fontSize: '38px',
                    lineHeight: 1,
                  }}
                >
                  {p.emoji}
                </div>

                <h2
                  className="mt-5"
                  style={{
                    fontFamily: fontSerif,
                    fontWeight: 700,
                    color: GARNET,
                    fontSize: '22px',
                    letterSpacing: '-0.005em',
                  }}
                >
                  {p.title}
                </h2>

                <p
                  className="mt-1.5"
                  style={{
                    fontFamily: "'Lato', system-ui, sans-serif",
                    fontStyle: 'italic',
                    fontWeight: 700,
                    color: GARNET,
                    opacity: 0.85,
                    fontSize: '14px',
                    lineHeight: 1.4,
                  }}
                >
                  {p.tagline}
                </p>

                <p
                  className="mt-4"
                  style={{
                    fontFamily: fontSans,
                    fontWeight: 400,
                    color: '#3D2A24',
                    fontSize: '13.5px',
                    lineHeight: 1.6,
                  }}
                >
                  {p.description}
                </p>

                {isSelected && (
                  <span
                    className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full"
                    style={{ backgroundColor: GARNET, color: '#FFFFFF' }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={3}
                    >
                      <path
                        d="M5 13l4 4L19 7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                )}
              </motion.button>
            )
          })}
        </div>

        {error && (
          <p
            className="mt-5 text-center text-sm"
            style={{ color: '#B53B2E', fontFamily: fontSans }}
          >
            {error}
          </p>
        )}

        {/* CTA ─────────────────────────────────────────────────────── */}
        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={handleContinue}
            disabled={!selected || isPending}
            className="transition-all"
            style={{
              backgroundColor: GARNET,
              color: '#FFFFFF',
              fontFamily: fontSans,
              fontWeight: 600,
              fontSize: '14px',
              letterSpacing: '0.02em',
              padding: '14px 44px',
              borderRadius: '999px',
              border: 'none',
              cursor: !selected || isPending ? 'not-allowed' : 'pointer',
              opacity: !selected || isPending ? 0.42 : 1,
              boxShadow:
                !selected || isPending
                  ? 'none'
                  : '0 6px 18px -8px rgba(107,26,26,0.55)',
            }}
          >
            {isPending ? 'Cargando…' : 'Continuar →'}
          </button>
        </div>
      </div>
    </div>
  )
}
