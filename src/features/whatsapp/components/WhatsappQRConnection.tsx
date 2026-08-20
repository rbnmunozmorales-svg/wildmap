'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

/**
 * Pantalla de conexión QR de WhatsApp — estética WhatsApp Web.
 *
 * Estado actual: UI completa con QR placeholder. La integración real
 * con la API de WhatsApp Business / WAHA / Baileys se cableará en
 * una segunda iteración. El polling, los estados (esperando /
 * conectado / desconectado) y la animación pulse ya están listos
 * para enchufar al backend cuando exista.
 */

type ConnectionStatus = 'esperando' | 'conectado' | 'desconectado'

interface Props {
  launchId: string
}

const PAGE_BG = '#F0EBE1'
const SALVAJE_DEEP = '#6B1A1A'
const SALVAJE_BORDER = '#7B2D2D'
const STATUS_GREEN = '#1F8A4E'
const SUBTITLE_GRAY = '#6E6258'

const fontSerif = "'Playfair Display', Georgia, serif"
const fontSans = "'Inter', system-ui, sans-serif"

export function WhatsappQRConnection({ launchId: _launchId }: Props) {
  const [status, setStatus] = useState<ConnectionStatus>('esperando')
  const [phone, setPhone] = useState<string | null>(null)
  // QR placeholder en SVG embebido — sustituir por QR real generado
  // por el backend cuando exista la sesión.
  const [qrSvg, setQrSvg] = useState<string | null>(null)

  useEffect(() => {
    // Placeholder: generamos un QR-like grid SVG aleatorio para que
    // visualmente parezca un QR. El render real vendrá del backend.
    const cells = 21 * 21
    const seed = Math.floor(Math.random() * 1e6)
    const rng = (i: number) => ((seed * 9301 + 49297 + i * 233) % 233280) / 233280
    const squares: string[] = []
    for (let i = 0; i < cells; i++) {
      const x = (i % 21) * 12
      const y = Math.floor(i / 21) * 12
      const isCorner =
        (i % 21 < 7 && Math.floor(i / 21) < 7) ||
        (i % 21 >= 14 && Math.floor(i / 21) < 7) ||
        (i % 21 < 7 && Math.floor(i / 21) >= 14)
      if (rng(i) > 0.55 || isCorner) {
        squares.push(
          `<rect x="${x}" y="${y}" width="12" height="12" fill="#1A1A1A"/>`
        )
      }
    }
    // Marcadores típicos de QR (3 cuadrados grandes en las esquinas)
    const corner = (cx: number, cy: number) => `
      <rect x="${cx}" y="${cy}" width="84" height="84" fill="#1A1A1A"/>
      <rect x="${cx + 12}" y="${cy + 12}" width="60" height="60" fill="#FFFFFF"/>
      <rect x="${cx + 24}" y="${cy + 24}" width="36" height="36" fill="#1A1A1A"/>
    `
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 252 252" width="252" height="252">
        <rect width="252" height="252" fill="#FFFFFF"/>
        ${squares.join('')}
        ${corner(0, 0)}
        ${corner(168, 0)}
        ${corner(0, 168)}
      </svg>
    `
    setQrSvg(svg)

    // Polling fake — en producción haría fetch a /api/whatsapp/status
    // y leería el estado real de la sesión.
    // Por ahora dejamos el estado en 'esperando' permanentemente para
    // que se vea la animación pulse.
  }, [])

  function handleDesconectar() {
    // En producción: POST /api/whatsapp/disconnect
    setStatus('desconectado')
    setPhone(null)
  }

  return (
    <div
      className="min-h-[calc(100vh-200px)] w-full"
      style={{ backgroundColor: PAGE_BG, fontFamily: fontSans }}
    >
      <div className="mx-auto max-w-2xl px-6 py-10 text-center">
        <h1
          style={{
            fontFamily: fontSerif,
            fontWeight: 700,
            color: SALVAJE_DEEP,
            fontSize: 'clamp(1.6rem, 3.6vw, 2.4rem)',
            lineHeight: 1.15,
          }}
        >
          Conecta tu WhatsApp
        </h1>
        <p
          className="mx-auto mt-3 max-w-md"
          style={{
            fontFamily: fontSans,
            fontWeight: 400,
            color: SUBTITLE_GRAY,
            fontSize: '14.5px',
            lineHeight: 1.6,
          }}
        >
          Escanea el código QR con tu móvil para vincular tu cuenta y
          gestionar tus conversaciones desde aquí.
        </p>

        {/* QR centrado */}
        <div
          className="mx-auto mt-10 inline-block rounded-2xl"
          style={{
            backgroundColor: '#FFFFFF',
            border: `1.5px solid ${SALVAJE_BORDER}`,
            padding: '20px',
            boxShadow:
              '0 2px 0 rgba(36, 75, 75,0.05), 0 18px 40px -22px rgba(36, 75, 75,0.22)',
          }}
        >
          {qrSvg ? (
            <div
              dangerouslySetInnerHTML={{ __html: qrSvg }}
              aria-label="Código QR para vincular WhatsApp"
              role="img"
            />
          ) : (
            <div
              style={{ width: 252, height: 252, backgroundColor: '#F2F2F2' }}
            />
          )}
        </div>

        {/* Estado de conexión */}
        <div
          className="mt-6 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5"
          style={{
            backgroundColor:
              status === 'conectado'
                ? 'rgba(31,138,78,0.10)'
                : 'rgba(36, 75, 75,0.07)',
            color: status === 'conectado' ? STATUS_GREEN : SALVAJE_DEEP,
            fontFamily: fontSans,
            fontSize: '12.5px',
            fontWeight: 600,
            letterSpacing: '0.01em',
          }}
        >
          {status === 'conectado' ? (
            <>
              <span
                aria-hidden
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: STATUS_GREEN,
                }}
              />
              Conectado · {phone ?? '+34 ··· ··· ···'}
            </>
          ) : (
            <>
              <motion.span
                aria-hidden
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: SALVAJE_DEEP,
                }}
                animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.15, 0.85] }}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
              Esperando conexión…
            </>
          )}
        </div>

        {status === 'conectado' && (
          <div className="mt-4">
            <button
              type="button"
              onClick={handleDesconectar}
              className="rounded-full transition-all"
              style={{
                background: 'transparent',
                border: `1px solid ${SALVAJE_BORDER}`,
                color: SALVAJE_DEEP,
                fontFamily: fontSans,
                fontWeight: 500,
                fontSize: '12.5px',
                padding: '9px 22px',
                cursor: 'pointer',
              }}
            >
              Desconectar
            </button>
          </div>
        )}

        {/* Instrucciones */}
        <div className="mx-auto mt-12 max-w-md text-left">
          <p
            style={{
              fontFamily: fontSans,
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: SALVAJE_DEEP,
              opacity: 0.85,
              marginBottom: 14,
            }}
          >
            Cómo escanear
          </p>
          <ol
            style={{
              fontFamily: fontSans,
              fontSize: '13.5px',
              color: '#2A1F1B',
              lineHeight: 1.65,
              listStyle: 'none',
              padding: 0,
              margin: 0,
            }}
          >
            {[
              'Abre WhatsApp en tu móvil',
              'Ve a Ajustes → Dispositivos vinculados → Vincular dispositivo',
              'Apunta la cámara al código QR',
            ].map((step, i) => (
              <li key={i} className="mb-2.5 flex items-start gap-3">
                <span
                  className="flex flex-shrink-0 items-center justify-center"
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    backgroundColor: SALVAJE_DEEP,
                    color: '#FFFFFF',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
