'use client'

import { motion } from 'framer-motion'

export default function Loading() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-off-white px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center"
      >
        <div className="mx-auto mb-4 inline-block rounded-full bg-garnet-faint px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-garnet">
          ✦ IA trabajando
        </div>
        <h1 className="font-display text-2xl font-bold text-neutral-900 sm:text-3xl">
          Analizando tu perfil y generando propuestas…
        </h1>
        <p className="mt-3 max-w-md text-sm text-neutral-600">
          Estamos cruzando tus respuestas Ikigai con la metodología del micronicho. Suele tardar
          15-30 segundos.
        </p>
        <motion.div
          className="mx-auto mt-8 h-1.5 w-72 overflow-hidden rounded-full bg-neutral-200"
          aria-hidden
        >
          <motion.div
            className="h-full bg-garnet"
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ width: '40%' }}
          />
        </motion.div>
      </motion.div>
    </main>
  )
}
