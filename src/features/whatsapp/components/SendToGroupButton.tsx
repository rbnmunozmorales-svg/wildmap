'use client'

import { useState } from 'react'

/**
 * Botón "Enviar al grupo" que aparece en cada mensaje del calendario.
 *
 * Flujo:
 *   1. Click → copia el texto al portapapeles.
 *   2. Abre WhatsApp Web (https://wa.me/?text=...) con el texto
 *      pre-rellenado en el campo de input. La usuaria elige el grupo
 *      en la lista y le da a enviar.
 *   3. Toast confirma "Texto copiado".
 *
 * NOTA TÉCNICA: WhatsApp NO permite abrir un grupo concreto desde URL.
 * La función wa.me/?text=... abre WhatsApp con un selector de chat y
 * el texto en el campo de input. La usuaria elige a quién enviarlo.
 * Por eso el botón muestra "Enviar al [nombre del grupo]" pero
 * realmente solo abre WhatsApp con el texto listo.
 */

interface Props {
  /** Texto que se va a pegar en WhatsApp Web. */
  text: string
  /** Etiqueta amigable del grupo guardada por la usuaria. */
  groupLabel: string | null
  /** Variant: 'primary' (sólido granate) o 'soft' (translúcido). */
  variant?: 'primary' | 'soft'
}

export function SendToGroupButton({
  text,
  groupLabel,
  variant = 'primary',
}: Props) {
  const [toast, setToast] = useState<string | null>(null)

  async function handleClick() {
    // 1. Intentar copiar al clipboard
    try {
      await navigator.clipboard.writeText(text)
      setToast('Texto copiado al portapapeles')
    } catch {
      setToast('Abriendo WhatsApp…')
    }

    // 2. Construir la URL de WhatsApp Web. wa.me/?text=... abre la app
    //    con un selector de chat y el texto pre-rellenado.
    const encoded = encodeURIComponent(text)
    const url = `https://wa.me/?text=${encoded}`
    window.open(url, '_blank', 'noopener,noreferrer')

    // Limpiar el toast tras 2.5s
    setTimeout(() => setToast(null), 2500)
  }

  const labelText = groupLabel
    ? `Enviar a ${groupLabel}`
    : 'Enviar al grupo'

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-[12px] font-semibold transition-opacity hover:opacity-90"
        style={
          variant === 'primary'
            ? {
                background: '#25D366',
                color: '#FFFFFF',
                boxShadow: '0 6px 16px -8px rgba(37, 211, 102, 0.55)',
              }
            : {
                background: 'rgba(37, 211, 102, 0.12)',
                color: '#1B7A3D',
                border: '1px solid rgba(37, 211, 102, 0.40)',
              }
        }
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 8.6 8.6 0 0 1-4-1L3 21l2-3.7a8.4 8.4 0 1 1 16-5.8Z" />
        </svg>
        {labelText}
      </button>
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full px-4 py-2 text-[12.5px] font-semibold"
          style={{
            background: '#2A1F1B',
            color: '#F0EBE1',
            boxShadow: '0 14px 32px -10px rgba(0,0,0,0.40)',
            zIndex: 60,
          }}
        >
          ✓ {toast}
        </div>
      )}
    </>
  )
}
