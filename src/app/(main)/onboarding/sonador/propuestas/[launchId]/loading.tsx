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
        className="text-center"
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
              marginLeft: '0.18em',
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
          Analizando tu perfil y generando propuestas…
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
          Estamos cruzando tus respuestas Ikigai con la metodología del
          micronicho. Suele tardar 15-30 segundos.
        </p>
        <motion.div
          className="mx-auto mt-8 h-1.5 w-72 overflow-hidden rounded-full"
          style={{ backgroundColor: 'rgba(0,0,0,0.06)' }}
          aria-hidden
        >
          <motion.div
            className="h-full"
            style={{ backgroundColor: GARNET_DEEP, width: '40%' }}
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>
      </motion.div>
    </main>
  )
}
