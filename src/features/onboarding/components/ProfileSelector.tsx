'use client'

import { useState, useTransition } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { setProfileType } from '../services/onboardingService'

type Perfil = 'sonador' | 'lanzador'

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
    value: 'lanzador',
    emoji: '🚀',
    title: 'Soy Experto',
    tagline: 'Ya vendo productos digitales',
    description:
      'Conozco mi mercado. Tengo un producto o servicio y quiero automatizar el lanzamiento, centralizar mis herramientas y escalar con IA.',
  },
]

/**
 * Selector de perfil. Dos modos:
 * - initial: onboarding inicial, guarda profile_type en profiles y redirige
 * - new-launch: nuevo lanzamiento adicional, solo redirige (no sobrescribe perfil)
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
    <div className="w-full max-w-4xl">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-bold text-garnet sm:text-4xl">
          {mode === 'initial' ? '¿Con cuál te identificas?' : '¿Cómo enfocamos este nuevo lanzamiento?'}
        </h1>
        <p className="mt-3 text-base text-neutral-600">
          {mode === 'initial'
            ? 'Tu experiencia en WildsLaunch cambia según el perfil que elijas.'
            : 'Puedes crear cada lanzamiento con un enfoque distinto — aunque ya seas experto en otro, aquí empiezas desde cero si quieres.'}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {perfiles.map((p, i) => {
          const isSelected = selected === p.value
          return (
            <motion.button
              key={p.value}
              type="button"
              onClick={() => setSelected(p.value)}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08, duration: 0.35 }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              className={`group relative rounded-2xl border-2 bg-white p-7 text-left shadow-sm transition-all ${
                isSelected
                  ? 'border-garnet shadow-lg ring-4 ring-garnet-faint'
                  : 'border-neutral-200 hover:border-garnet-border'
              }`}
            >
              <div className="text-5xl">{p.emoji}</div>
              <h2 className="mt-4 text-xl font-bold text-neutral-900">{p.title}</h2>
              <p className="mt-1 text-sm font-bold text-garnet">{p.tagline}</p>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                {p.description}
              </p>
              {isSelected && (
                <motion.div
                  layoutId="selected-badge"
                  className="absolute right-4 top-4 h-6 w-6 rounded-full bg-garnet text-white"
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={3}>
                    <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </motion.div>
              )}
            </motion.button>
          )
        })}
      </div>

      {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}

      <div className="mt-10 flex justify-center">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!selected || isPending}
          className="rounded-md bg-garnet px-10 py-3 font-bold text-white transition-colors hover:bg-garnet-deep disabled:opacity-40"
        >
          {isPending ? 'Cargando...' : 'Continuar →'}
        </button>
      </div>
    </div>
  )
}
