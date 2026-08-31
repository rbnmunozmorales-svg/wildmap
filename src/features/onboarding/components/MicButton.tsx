'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Botón de micrófono que dicta texto al campo asociado usando la Web
 * Speech API (es-ES). Pensado para superponerse a un textarea o input
 * con `position: absolute`.
 *
 * Diseño 2026-05-01:
 *  - Reposo: bg #FBF3E4 + icono granate #A67A2C, redondo 32px
 *  - Escuchando: bg #A67A2C, icono blanco, animación pulse
 *  - Si el navegador no soporta SpeechRecognition: el botón NO se
 *    renderiza (silencioso, sin mensajes de error)
 *
 * Comportamiento:
 *  - Click: empieza a escuchar (lang es-ES, interim+continuous)
 *  - Texto se va añadiendo en `value + ' ' + transcript` vía
 *    onTranscript(textoAcumulado, isFinal)
 *  - Click de nuevo o silencio >3s: detiene
 */

// ── Tipos mínimos del Web Speech API (no están en lib.dom.d.ts) ──────────
interface SpeechRecognitionAlternative {
  transcript: string
}
interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative
  isFinal: boolean
}
interface SpeechRecognitionResultList {
  length: number
  [index: number]: SpeechRecognitionResult
}
interface SpeechRecognitionEvt extends Event {
  resultIndex: number
  results: SpeechRecognitionResultList
}
interface ISpeechRecognition extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: SpeechRecognitionEvt) => void) | null
  onerror: ((e: Event) => void) | null
  onend: (() => void) | null
}
interface SpeechRecognitionCtor {
  new (): ISpeechRecognition
}

interface Props {
  /** Valor actual del campo. Lo necesitamos para concatenar la transcripción. */
  value: string
  /** Callback cuando la transcripción cambia. Recibe el VALOR FINAL completo. */
  onChange: (next: string) => void
  /** Margen extra a la derecha si el botón se solapa con padding del textarea. */
  className?: string
  /** Posición — por defecto absolute bottom-right (3px). */
  style?: React.CSSProperties
  /** Etiqueta accesible. */
  ariaLabel?: string
}

const SILENCE_TIMEOUT_MS = 3000

export function MicButton({
  value,
  onChange,
  className,
  style,
  ariaLabel = 'Dictar respuesta por voz',
}: Props) {
  const [supported, setSupported] = useState<boolean>(false)
  const [listening, setListening] = useState<boolean>(false)
  const recognitionRef = useRef<ISpeechRecognition | null>(null)
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Snapshot del valor del campo en el momento de empezar a escuchar.
  // Evita que cada interim result borre lo escrito antes.
  const baselineRef = useRef<string>('')
  // Última transcripción que aplicamos a `onChange` — para no spamear renders.
  const lastAppliedRef = useRef<string>('')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const w = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionCtor
      webkitSpeechRecognition?: SpeechRecognitionCtor
    }
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (Ctor) setSupported(true)
    return () => {
      // Cleanup al desmontar
      try {
        recognitionRef.current?.abort()
      } catch {
        // ignore
      }
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
    }
  }, [])

  function resetSilenceTimer() {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
    silenceTimerRef.current = setTimeout(() => {
      try {
        recognitionRef.current?.stop()
      } catch {
        // ignore
      }
    }, SILENCE_TIMEOUT_MS)
  }

  /**
   * Garantiza que el origen tenga permiso de micrófono ANTES de
   * arrancar SpeechRecognition. Esto importa porque algunos navegadores
   * (sobre todo Safari) muestran el popup de permiso CADA VEZ que
   * `SpeechRecognition.start()` se llama desde una pantalla nueva,
   * mientras que `getUserMedia` + `Permissions API` mantienen el
   * permiso "granted" entre páginas del mismo origen durante toda la
   * sesión.
   *
   * Estrategia:
   *   1. Permissions API → si ya está 'granted', skip y arrancamos
   *      directo (no se ve popup).
   *   2. Si está 'prompt' o no hay Permissions API: pedimos vía
   *      getUserMedia y soltamos el stream inmediatamente. El browser
   *      "marca" el origen como autorizado y SpeechRecognition.start
   *      ya NO pide permiso en navegaciones posteriores.
   *   3. Si el usuario lo deniega: false y abortamos.
   */
  async function ensureMicPermission(): Promise<boolean> {
    try {
      const perms = (
        navigator as Navigator & {
          permissions?: {
            query: (q: { name: string }) => Promise<{ state: string }>
          }
        }
      ).permissions
      if (perms) {
        try {
          const status = await perms.query({ name: 'microphone' })
          if (status.state === 'granted') return true
        } catch {
          // Algunos navegadores (Safari) no soportan 'microphone' en
          // Permissions API — caemos al getUserMedia.
        }
      }
    } catch {
      // ignore
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      // Sin mediaDevices disponemos, dejamos que SpeechRecognition
      // pida permiso por su cuenta (Safari antiguo).
      return true
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      })
      // Soltamos el stream inmediatamente — solo lo usamos para que
      // el browser persista el permiso del origen.
      stream.getTracks().forEach((t) => t.stop())
      return true
    } catch {
      return false
    }
  }

  async function start() {
    const w = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionCtor
      webkitSpeechRecognition?: SpeechRecognitionCtor
    }
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (!Ctor) return

    const granted = await ensureMicPermission()
    if (!granted) return

    const rec = new Ctor()
    rec.lang = 'es-ES'
    rec.continuous = true
    rec.interimResults = true

    baselineRef.current = value
    lastAppliedRef.current = value

    rec.onresult = (e) => {
      let combined = ''
      for (let i = 0; i < e.results.length; i++) {
        combined += e.results[i][0].transcript
      }
      const trimmed = combined.trim()
      if (!trimmed) return
      const sep = baselineRef.current && !baselineRef.current.endsWith(' ') ? ' ' : ''
      const next = baselineRef.current + sep + trimmed
      if (next !== lastAppliedRef.current) {
        lastAppliedRef.current = next
        onChange(next)
      }
      resetSilenceTimer()
    }

    rec.onerror = () => {
      // Errores típicos: 'no-speech', 'aborted', 'audio-capture',
      // 'not-allowed'. Cualquiera de ellos: paramos sin mensaje.
      try {
        rec.stop()
      } catch {
        // ignore
      }
    }

    rec.onend = () => {
      setListening(false)
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current)
        silenceTimerRef.current = null
      }
      recognitionRef.current = null
    }

    recognitionRef.current = rec
    setListening(true)
    try {
      rec.start()
      resetSilenceTimer()
    } catch {
      // Si ya está corriendo o el usuario denegó permisos
      setListening(false)
      recognitionRef.current = null
    }
  }

  function stop() {
    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore
    }
  }

  function toggle() {
    if (listening) stop()
    else void start()
  }

  if (!supported) return null

  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: '10px',
    right: '10px',
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.18s ease, transform 0.15s ease',
    backgroundColor: listening ? '#A67A2C' : '#FBF3E4',
    color: listening ? '#FFFFFF' : '#A67A2C',
    boxShadow: listening
      ? '0 0 0 6px rgba(153,60,29,0.18)'
      : '0 1px 4px rgba(0,0,0,0.06)',
    zIndex: 5,
    ...style,
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={listening ? 'Parar dictado' : ariaLabel}
      title={listening ? 'Parar dictado (o espera 3s en silencio)' : ariaLabel}
      className={`ob-mic-button${className ? ` ${className}` : ''}`}
      style={baseStyle}
    >
      <span
        aria-hidden
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: listening ? 'micPulse 1.1s ease-in-out infinite' : 'none',
        }}
      >
        <MicIcon active={listening} />
      </span>
      <style jsx>{`
        @keyframes micPulse {
          0%,
          100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.18);
            opacity: 0.78;
          }
        }
      `}</style>
    </button>
  )
}

function MicIcon({ active }: { active: boolean }) {
  // Glifo dibujado a mano para no depender de iconpacks externos.
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke={active ? '#FFFFFF' : '#A67A2C'}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 1.5a3.2 3.2 0 0 0-3.2 3.2v6.6a3.2 3.2 0 0 0 6.4 0V4.7A3.2 3.2 0 0 0 12 1.5z" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17.5v4.5" />
      <path d="M8 22h8" />
    </svg>
  )
}
