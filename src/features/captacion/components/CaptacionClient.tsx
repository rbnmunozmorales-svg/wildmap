'use client'

import { useState, useTransition } from 'react'
import { motion } from 'framer-motion'
import {
  generateContenidoOrganico,
  type ReelEstructura,
} from '../services/generateContenidoOrganico'
import {
  generateMetaAds,
  type MetaAd,
} from '../services/generateMetaAds'
import {
  generateCalendarioContenido,
  type DiaCalendario,
} from '../services/generateCalendarioContenido'

const GARNET_DEEP = '#6B1A1A'
const GARNET_BORDER = '#7B2D2D'
const GARNET_ROSE = '#A85565'
const SUBTITLE_GRAY = '#6E6258'
const fontSerif = "'Playfair Display', Georgia, serif"
const fontSans = "'Inter', system-ui, sans-serif"

interface Props {
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
}

export function CaptacionClient({
  avatar,
  resultadoPrometido,
  nombreEvento,
}: Props) {
  return (
    <div className="mx-auto w-full max-w-5xl pb-16">
      <header className="mb-8">
        <p
          style={{
            fontFamily: fontSans,
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: GARNET_DEEP,
            opacity: 0.85,
          }}
        >
          Estrategia · Captación
        </p>
        <h1
          className="mt-2"
          style={{
            fontFamily: fontSerif,
            fontWeight: 700,
            color: GARNET_DEEP,
            fontSize: 'clamp(1.8rem, 3.6vw, 2.6rem)',
            lineHeight: 1.15,
            letterSpacing: '-0.01em',
          }}
        >
          Cómo atraer a tu audiencia
        </h1>
        <p
          className="mt-3 max-w-2xl"
          style={{
            fontFamily: fontSans,
            color: SUBTITLE_GRAY,
            fontSize: '14.5px',
            lineHeight: 1.6,
          }}
        >
          Estrategia personalizada para tu avatar — contenido orgánico,
          publicidad de pago y calendario de calentamiento, todo adaptado
          a quién es tu cliente y qué le prometes.
        </p>
      </header>

      <div className="space-y-8">
        <BloqueOrganico
          avatar={avatar}
          resultadoPrometido={resultadoPrometido}
        />
        <BloqueAds
          avatar={avatar}
          resultadoPrometido={resultadoPrometido}
          nombreEvento={nombreEvento}
        />
        <BloqueCalendario
          avatar={avatar}
          resultadoPrometido={resultadoPrometido}
          nombreEvento={nombreEvento}
        />
      </div>
    </div>
  )
}

// ─── Bloque 1: Contenido orgánico ────────────────────────────────────

function BloqueOrganico({
  avatar,
  resultadoPrometido,
}: {
  avatar: string
  resultadoPrometido: string
}) {
  const [reels, setReels] = useState<ReelEstructura[]>([])
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [openIdx, setOpenIdx] = useState<number | null>(null)

  function generar() {
    setError(null)
    startTransition(async () => {
      const res = await generateContenidoOrganico({ avatar, resultadoPrometido })
      if (res.error) setError(res.error)
      else {
        setReels(res.reels)
        setOpenIdx(0)
      }
    })
  }

  return (
    <BlockShell
      label="Bloque 1"
      title="Estrategia de contenido orgánico"
      description="5 estructuras de reels y vídeos cortos pensadas para tu avatar. Cada estructura tiene gancho, desarrollo y CTA listos para grabar."
      onRegen={generar}
      regenLabel={
        reels.length === 0 ? 'Generar estrategia' : 'Regenerar estrategia'
      }
      pending={pending}
      error={error}
    >
      {reels.length === 0 && !pending && (
        <EmptyHint>
          Pulsa "Generar estrategia" y la IA creará 5 estructuras de reels
          adaptadas a tu avatar.
        </EmptyHint>
      )}
      {reels.length > 0 && (
        <div className="space-y-2.5">
          {reels.map((r, i) => (
            <div
              key={i}
              style={{
                border: `1.5px solid ${openIdx === i ? GARNET_DEEP : GARNET_BORDER}`,
                borderRadius: '12px',
                backgroundColor: '#FFFFFF',
                overflow: 'hidden',
              }}
            >
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === i ? null : i)}
                className="flex w-full items-start gap-3 p-4 text-left"
              >
                <span
                  style={{
                    fontFamily: fontSans,
                    fontSize: '10.5px',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: GARNET_DEEP,
                    opacity: 0.85,
                    flexShrink: 0,
                    marginTop: 4,
                  }}
                >
                  R{i + 1}
                </span>
                <div className="flex-1">
                  <p
                    style={{
                      fontFamily: fontSerif,
                      fontWeight: 700,
                      fontSize: '15.5px',
                      color: GARNET_DEEP,
                      lineHeight: 1.35,
                    }}
                  >
                    {r.gancho}
                  </p>
                </div>
                <span
                  style={{
                    color: GARNET_DEEP,
                    fontSize: '13px',
                    transform:
                      openIdx === i ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s',
                    marginTop: 6,
                  }}
                >
                  ▾
                </span>
              </button>
              {openIdx === i && (
                <div
                  className="border-t px-4 pb-4 pt-3"
                  style={{ borderColor: '#EFE5D2' }}
                >
                  <SubLabel>Desarrollo</SubLabel>
                  <ul
                    className="mt-1.5 space-y-1.5"
                    style={{
                      fontFamily: fontSans,
                      fontSize: '13.5px',
                      color: '#2A1F1B',
                      lineHeight: 1.55,
                      listStyle: 'none',
                      padding: 0,
                    }}
                  >
                    {r.desarrollo.map((p, j) => (
                      <li key={j} className="flex gap-2.5">
                        <span style={{ color: GARNET_ROSE, fontWeight: 700 }}>
                          {j + 1}.
                        </span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                  <SubLabel className="mt-3.5">CTA</SubLabel>
                  <p
                    className="mt-1.5"
                    style={{
                      fontFamily: fontSans,
                      fontSize: '13.5px',
                      fontStyle: 'italic',
                      color: GARNET_ROSE,
                      lineHeight: 1.55,
                    }}
                  >
                    {r.cta}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </BlockShell>
  )
}

// ─── Bloque 2: Meta Ads ──────────────────────────────────────────────

function BloqueAds({
  avatar,
  resultadoPrometido,
  nombreEvento,
}: {
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
}) {
  const [ads, setAds] = useState<MetaAd[]>([])
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function generar() {
    setError(null)
    startTransition(async () => {
      const res = await generateMetaAds({
        avatar,
        resultadoPrometido,
        nombreEvento,
      })
      if (res.error) setError(res.error)
      else setAds(res.ads)
    })
  }

  return (
    <BlockShell
      label="Bloque 2"
      title="Estrategia de publicidad de pago"
      description="3 copies para Meta Ads (Facebook · Instagram) con ángulos distintos y segmentación sugerida basada en tu avatar."
      onRegen={generar}
      regenLabel={ads.length === 0 ? 'Generar anuncios' : 'Regenerar anuncios'}
      pending={pending}
      error={error}
    >
      {ads.length === 0 && !pending && (
        <EmptyHint>
          Pulsa "Generar anuncios" y la IA creará 3 copies de Meta Ads
          adaptados a tu avatar.
        </EmptyHint>
      )}
      {ads.length > 0 && (
        <div className="grid gap-3 md:grid-cols-3">
          {ads.map((a, i) => (
            <div
              key={i}
              style={{
                border: `1.5px solid ${GARNET_BORDER}`,
                borderRadius: '12px',
                backgroundColor: '#FFFFFF',
                padding: '16px',
              }}
            >
              <SubLabel>Anuncio {i + 1} · Titular</SubLabel>
              <p
                className="mt-1.5"
                style={{
                  fontFamily: fontSerif,
                  fontWeight: 700,
                  fontSize: '17px',
                  color: GARNET_DEEP,
                  lineHeight: 1.3,
                }}
              >
                {a.titular}
              </p>
              <SubLabel className="mt-3.5">Texto</SubLabel>
              <p
                className="mt-1.5"
                style={{
                  fontFamily: fontSans,
                  fontSize: '13px',
                  color: '#2A1F1B',
                  lineHeight: 1.55,
                  whiteSpace: 'pre-line',
                }}
              >
                {a.texto}
              </p>
              <SubLabel className="mt-3.5">CTA</SubLabel>
              <p
                className="mt-1.5"
                style={{
                  fontFamily: fontSans,
                  fontSize: '13px',
                  fontStyle: 'italic',
                  color: GARNET_ROSE,
                }}
              >
                {a.cta}
              </p>
              <SubLabel className="mt-3.5">Segmentación</SubLabel>
              <div
                className="mt-1.5 space-y-1"
                style={{
                  fontFamily: fontSans,
                  fontSize: '11.5px',
                  color: SUBTITLE_GRAY,
                  lineHeight: 1.5,
                }}
              >
                <div>
                  <strong style={{ color: GARNET_DEEP }}>Edad: </strong>
                  {a.segmentacion.edad}
                </div>
                <div>
                  <strong style={{ color: GARNET_DEEP }}>Intereses: </strong>
                  {a.segmentacion.intereses.join(', ')}
                </div>
                <div>
                  <strong style={{ color: GARNET_DEEP }}>
                    Comportamientos:{' '}
                  </strong>
                  {a.segmentacion.comportamientos.join(', ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </BlockShell>
  )
}

// ─── Bloque 3: Calendario ────────────────────────────────────────────

function BloqueCalendario({
  avatar,
  resultadoPrometido,
  nombreEvento,
}: {
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
}) {
  const [dias, setDias] = useState<DiaCalendario[]>([])
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function generar() {
    setError(null)
    startTransition(async () => {
      const res = await generateCalendarioContenido({
        avatar,
        resultadoPrometido,
        nombreEvento,
      })
      if (res.error) setError(res.error)
      else setDias(res.dias)
    })
  }

  return (
    <BlockShell
      label="Bloque 3"
      title="Calendario de contenido"
      description="Plan de 7 días previos al evento — qué publicar cada día con su formato y objetivo."
      onRegen={generar}
      regenLabel={
        dias.length === 0 ? 'Generar calendario' : 'Regenerar calendario'
      }
      pending={pending}
      error={error}
    >
      {dias.length === 0 && !pending && (
        <EmptyHint>
          Pulsa "Generar calendario" y la IA creará un plan de 7 días
          adaptado a tu lanzamiento.
        </EmptyHint>
      )}
      {dias.length > 0 && (
        <div
          style={{
            border: `1.5px solid ${GARNET_BORDER}`,
            borderRadius: '12px',
            backgroundColor: '#FFFFFF',
            overflow: 'hidden',
          }}
        >
          <table
            className="w-full text-left"
            style={{ borderCollapse: 'collapse' }}
          >
            <thead>
              <tr style={{ backgroundColor: '#FAF4EB' }}>
                <Th>Día</Th>
                <Th>Formato</Th>
                <Th>Tema</Th>
                <Th>Objetivo</Th>
              </tr>
            </thead>
            <tbody>
              {dias.map((d, i) => (
                <tr
                  key={i}
                  style={{
                    borderTop: '1px solid #EFE5D2',
                  }}
                >
                  <Td bold>{d.dia}</Td>
                  <Td>
                    <span
                      style={{
                        display: 'inline-block',
                        backgroundColor: '#F5EDE6',
                        color: GARNET_DEEP,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 600,
                        textTransform: 'capitalize',
                      }}
                    >
                      {d.formato}
                    </span>
                  </Td>
                  <Td>{d.tema}</Td>
                  <Td muted>{d.objetivo}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </BlockShell>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────

function BlockShell({
  label,
  title,
  description,
  onRegen,
  regenLabel,
  pending,
  error,
  children,
}: {
  label: string
  title: string
  description: string
  onRegen: () => void
  regenLabel: string
  pending: boolean
  error: string | null
  children: React.ReactNode
}) {
  return (
    <section
      style={{
        backgroundColor: '#DCCFB4',
        border: '1px solid rgba(107,26,26,0.08)',
        borderRadius: '20px',
        padding: 'clamp(20px, 3vw, 28px)',
        boxShadow:
          '0 2px 0 rgba(107,26,26,0.05), 0 18px 40px -22px rgba(107,26,26,0.22)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p
            style={{
              fontFamily: fontSans,
              fontSize: '10.5px',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: GARNET_DEEP,
              opacity: 0.78,
            }}
          >
            {label}
          </p>
          <h2
            className="mt-1"
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              color: GARNET_DEEP,
              fontSize: '20px',
              lineHeight: 1.25,
            }}
          >
            {title}
          </h2>
          <p
            className="mt-1.5 max-w-2xl"
            style={{
              fontFamily: fontSans,
              color: SUBTITLE_GRAY,
              fontSize: '13px',
              lineHeight: 1.55,
            }}
          >
            {description}
          </p>
        </div>
        <button
          type="button"
          onClick={onRegen}
          disabled={pending}
          style={{
            backgroundColor: pending ? '#A85565' : GARNET_DEEP,
            color: '#FFFFFF',
            fontFamily: fontSans,
            fontWeight: 600,
            fontSize: '12.5px',
            padding: '10px 18px',
            borderRadius: '999px',
            border: 'none',
            cursor: pending ? 'wait' : 'pointer',
            opacity: pending ? 0.7 : 1,
            whiteSpace: 'nowrap',
          }}
        >
          {pending ? 'Generando…' : `✦ ${regenLabel}`}
        </button>
      </div>

      {error && (
        <div
          className="mt-4 rounded-lg px-3 py-2 text-sm"
          style={{
            backgroundColor: 'rgba(181,59,46,0.08)',
            color: '#B53B2E',
            fontFamily: fontSans,
          }}
        >
          {error}
        </div>
      )}

      {pending && (
        <div className="mt-4 flex items-center gap-3">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              aria-hidden
              style={{
                display: 'inline-block',
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: GARNET_DEEP,
              }}
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.15, 0.85] }}
              transition={{
                duration: 1.4,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 0.22,
              }}
            />
          ))}
          <span
            style={{
              fontFamily: fontSans,
              fontSize: '12.5px',
              color: GARNET_DEEP,
              opacity: 0.85,
            }}
          >
            Adaptando todo a tu avatar…
          </span>
        </div>
      )}

      <div className="mt-5">{children}</div>
    </section>
  )
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="mt-2"
      style={{
        fontFamily: fontSans,
        fontStyle: 'italic',
        fontSize: '13px',
        color: SUBTITLE_GRAY,
        opacity: 0.85,
      }}
    >
      {children}
    </p>
  )
}

function SubLabel({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        fontFamily: fontSans,
        fontSize: '10px',
        fontWeight: 700,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color: GARNET_DEEP,
        opacity: 0.85,
      }}
    >
      {children}
    </div>
  )
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th
      style={{
        fontFamily: fontSans,
        fontSize: '10.5px',
        fontWeight: 700,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: GARNET_DEEP,
        padding: '12px 14px',
      }}
    >
      {children}
    </th>
  )
}

function Td({
  children,
  bold,
  muted,
}: {
  children: React.ReactNode
  bold?: boolean
  muted?: boolean
}) {
  return (
    <td
      style={{
        fontFamily: fontSans,
        fontSize: '13px',
        fontWeight: bold ? 700 : 400,
        color: muted ? SUBTITLE_GRAY : '#2A1F1B',
        padding: '11px 14px',
        lineHeight: 1.5,
      }}
    >
      {children}
    </td>
  )
}
