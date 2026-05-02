'use client'

import { motion } from 'framer-motion'

const PAGE_BG = '#F0EBE1'
const GARNET_DEEP = '#6B1A1A'
const SUBTITLE_GRAY = '#6E6258'

const fontSerif = "'Playfair Display', Georgia, serif"
const fontScript = "'Caveat', 'Pacifico', cursive"
const fontSans = "'Inter', system-ui, sans-serif"

export default function Loading() {
  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center px-6 py-12"
      style={{ backgroundColor: PAGE_BG, fontFamily: fontSans }}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full text-center"
        style={{ maxWidth: '100%' }}
      >
        <p
          style={{
            fontFamily: fontSerif,
            fontWeight: 700,
            color: GARNET_DEEP,
            fontSize: 'clamp(1.4rem, 3vw, 2rem)',
            lineHeight: 1.15,
          }}
        >
          Aquí comienza la{' '}
          <span
            style={{
              fontFamily: fontScript,
              fontWeight: 600,
              fontStyle: 'italic',
              fontSize: '1.35em',
              color: '#A85565',
              marginLeft: '0.06em',
              display: 'inline-block',
            }}
          >
            Magia
          </span>
        </p>
        <h1
          className="mt-3"
          style={{
            fontFamily: fontSerif,
            fontWeight: 700,
            color: GARNET_DEEP,
            fontSize: 'clamp(1.6rem, 3.6vw, 2.4rem)',
            lineHeight: 1.15,
          }}
        >
          Estamos encontrando tu camino.
        </h1>
        <p
          className="mx-auto mt-4 max-w-md"
          style={{
            fontFamily: fontSans,
            fontWeight: 400,
            color: SUBTITLE_GRAY,
            fontSize: '14px',
            lineHeight: 1.55,
          }}
        >
          En unos segundos verás las opciones que más encajan con quién eres y
          a dónde quieres llegar.
        </p>

        {/* Tres puntos pulsantes en granate — sensación de calma y
            anticipación, no de proceso técnico ejecutándose. Cada
            punto tiene un delay distinto para crear la cadencia
            "respiración" del trío. */}
        <div
          className="mx-auto mt-10 flex items-center justify-center gap-3"
          aria-label="Cargando"
          role="status"
        >
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              aria-hidden
              style={{
                display: 'inline-block',
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: '#993C1D',
              }}
              animate={{
                opacity: [0.25, 1, 0.25],
                scale: [0.85, 1.15, 0.85],
              }}
              transition={{
                duration: 1.4,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 0.22,
              }}
            />
          ))}
        </div>
      </motion.div>
    </main>
  )
}
