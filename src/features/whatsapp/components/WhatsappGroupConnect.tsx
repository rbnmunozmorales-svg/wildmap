'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { saveWhatsAppGroupConfig } from '../services/whatsappGroup'

/**
 * Botón "Conectar con el grupo" en la cabecera de calentamiento.
 *
 * Al pulsar abre un modal en el que la usuaria escribe:
 *   - Nombre amigable del grupo ("Mi comunidad Diosas")
 *   - URL de invitación al grupo (chat.whatsapp.com/INVITE — opcional)
 *
 * Una vez guardado, cada mensaje del calendario muestra el botón
 * "Enviar al [nombre del grupo]" que abre WhatsApp Web con el texto.
 */

interface Props {
  launchId: string
  initial: {
    label: string | null
    url: string | null
  }
}

export function WhatsappGroupConnect({ launchId, initial }: Props) {
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState(initial.label ?? '')
  const [url, setUrl] = useState(initial.url ?? '')
  const [busy, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const isConnected = Boolean(initial.label || initial.url)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await saveWhatsAppGroupConfig(launchId, {
        whatsapp_group_label: label.trim() || null,
        whatsapp_group_url: url.trim() || null,
      })
      if (res.success) {
        setOpen(false)
      } else {
        setError(res.error ?? 'Error al guardar')
      }
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-[12.5px] font-semibold transition-opacity hover:opacity-90"
        style={{
          background: isConnected
            ? 'rgba(30, 122, 59, 0.10)'
            : '#244B4B',
          color: isConnected ? '#1E7A3B' : '#FFFFFF',
          border: isConnected
            ? '1px solid rgba(30, 122, 59, 0.30)'
            : '1px solid #244B4B',
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {isConnected ? (
            <path d="m5 12 5 5L20 7" />
          ) : (
            <>
              <path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 8.6 8.6 0 0 1-4-1L3 21l2-3.7a8.4 8.4 0 1 1 16-5.8Z" />
            </>
          )}
        </svg>
        {isConnected ? (
          <span>Grupo conectado: {initial.label || 'grupo'}</span>
        ) : (
          <span>Conectar con el grupo</span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(42, 31, 27, 0.55)' }}
            onClick={() => setOpen(false)}
          >
            <motion.form
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={submit}
              className="w-full max-w-md overflow-hidden rounded-2xl"
              style={{
                background: 'rgba(253, 250, 247, 0.85)',
                backdropFilter: 'blur(24px) saturate(180%)',
                WebkitBackdropFilter: 'blur(24px) saturate(180%)',
                border: '1px solid rgba(255,255,255,0.55)',
                boxShadow:
                  '0 32px 64px -24px rgba(36, 75, 75,0.32), inset 0 1px 0 rgba(255,255,255,0.75)',
              }}
            >
              <div className="p-6">
                <h2
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontWeight: 700,
                    color: '#244B4B',
                    fontSize: '20px',
                    letterSpacing: '-0.015em',
                  }}
                >
                  Conectar con tu grupo de WhatsApp
                </h2>
                <p
                  className="mt-1.5"
                  style={{
                    fontSize: '13px',
                    color: '#6E6258',
                    lineHeight: 1.55,
                  }}
                >
                  Identifica el grupo donde vas a enviar los mensajes.
                  Cada copy del calendario tendrá un botón que abre
                  WhatsApp Web con el texto listo para pegar.
                </p>

                <div className="mt-5 space-y-4">
                  <label className="block">
                    <div
                      className="mb-1.5"
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        letterSpacing: '0.12em',
                        textTransform: 'uppercase',
                        color: '#244B4B',
                      }}
                    >
                      Nombre del grupo *
                    </div>
                    <input
                      type="text"
                      required
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Ej. Mi comunidad Paz Canina"
                      className="w-full rounded-md px-3 py-2 text-[13px]"
                      style={{
                        border: '1px solid rgba(36, 75, 75,0.20)',
                        background: '#FFFFFF',
                      }}
                    />
                  </label>

                  <label className="block">
                    <div
                      className="mb-1.5"
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        letterSpacing: '0.12em',
                        textTransform: 'uppercase',
                        color: '#244B4B',
                      }}
                    >
                      Link de invitación (opcional)
                    </div>
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://chat.whatsapp.com/XXXX"
                      className="w-full rounded-md px-3 py-2 text-[13px]"
                      style={{
                        border: '1px solid rgba(36, 75, 75,0.20)',
                        background: '#FFFFFF',
                      }}
                    />
                    <p
                      className="mt-1.5"
                      style={{
                        fontSize: '11.5px',
                        color: '#6E6258',
                        lineHeight: 1.5,
                      }}
                    >
                      Sirve como referencia. WhatsApp no permite abrir
                      un grupo concreto desde web — el botón "Enviar al
                      grupo" abrirá WhatsApp Web con el texto listo y
                      tú eliges el grupo en la lista.
                    </p>
                  </label>

                  {error && (
                    <p
                      className="text-[12px]"
                      style={{ color: '#244B4B' }}
                    >
                      {error}
                    </p>
                  )}
                </div>
              </div>

              <div
                className="flex items-center justify-end gap-2 px-6 py-4"
                style={{
                  background: 'rgba(237, 231, 222, 0.55)',
                  borderTop: '1px solid rgba(255,255,255,0.50)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-2 text-[13px] font-semibold"
                  style={{ color: '#6E6258' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-md px-4 py-2 text-[13px] font-semibold"
                  style={{
                    background: '#244B4B',
                    color: '#FFFFFF',
                    opacity: busy ? 0.6 : 1,
                  }}
                >
                  {busy ? 'Guardando…' : 'Conectar'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
