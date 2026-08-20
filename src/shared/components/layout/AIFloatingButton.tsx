'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/**
 * Botón flotante de asistente IA + panel contextual.
 * Por ahora es visual — Fase 6 lo conecta al LLM con contexto del launch.
 */
export function AIFloatingButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Asistente IA"
        className="fixed bottom-6 right-6 z-[90] flex h-[50px] w-[50px] items-center justify-center rounded-full bg-salvaje text-lg text-white shadow-salvaje-glow transition-transform hover:scale-110 hover:bg-salvaje-mid"
      >
        ✦
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-[86px] right-6 z-[89] flex w-[320px] flex-col overflow-hidden rounded border border-neutral-200 bg-white shadow-md"
          >
            {/* Header granate-deep */}
            <div className="flex items-center gap-2.5 border-b border-neutral-100 bg-salvaje-deep px-3.5 py-3">
              <span
                className="h-[7px] w-[7px] rounded-full bg-[#5CDF9E]"
                style={{ animation: 'pulse-dot 2s infinite' }}
              />
              <div>
                <div className="text-[13px] font-bold leading-none text-white">
                  Asistente IA
                </div>
                <div className="mt-0.5 text-[10px] text-white/50">
                  Pregúntame sobre tu lanzamiento
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="ml-auto text-white/50 hover:text-white"
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            {/* Messages */}
            <div className="flex h-[200px] flex-col gap-2 overflow-y-auto bg-neutral-50 p-3">
              <div className="max-w-[90%] rounded border border-neutral-100 bg-white p-2.5 text-[12px] leading-relaxed text-neutral-700">
                Hola. Puedo ayudarte con copy, secuencias, revisar tu oferta o
                proponerte mejoras según la metodología del curso.
              </div>
            </div>

            {/* Suggestions */}
            <div className="flex flex-col gap-1 border-t border-neutral-100 bg-white p-2.5">
              <Suggestion text="Mejora mi titular" />
              <Suggestion text="Genera 3 asuntos para Email 1" />
              <Suggestion text="¿Cómo puedo subir la conversión?" />
            </div>

            {/* Input */}
            <div className="flex gap-2 border-t border-neutral-100 bg-white p-2.5">
              <input
                type="text"
                placeholder="Escribe tu pregunta…"
                className="flex-1 rounded-sm border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-[12px] focus:border-salvaje-border focus:bg-white focus:outline-none"
              />
              <button className="btn-primary btn-sm" disabled>
                ➤
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function Suggestion({ text }: { text: string }) {
  return (
    <button
      type="button"
      className="rounded-sm border border-neutral-100 bg-neutral-50 px-2.5 py-1.5 text-left text-[11px] text-neutral-600 transition-all hover:border-salvaje-border hover:bg-salvaje-faint hover:text-salvaje"
    >
      {text}
    </button>
  )
}
