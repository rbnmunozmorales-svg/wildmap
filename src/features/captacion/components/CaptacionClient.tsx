'use client'

import { useState, useTransition } from 'react'
import { motion } from 'framer-motion'
import type { ReelEstructura } from '../services/generateContenidoOrganico'
import type { MetaAd } from '../services/generateMetaAds'
import type { DiaCalendario } from '../services/generateCalendarioContenido'
import {
  regenerateCaptacionBlock,
  type CaptacionContent,
} from '../services/captacionService'

const SALVAJE_DEEP = '#244B4B'
const SALVAJE_BORDER = '#2F6262'
const SALVAJE_ROSE = '#5A9A9A'
const SUBTITLE_GRAY = '#6E6258'
const fontSerif = "'Playfair Display', Georgia, serif"
const fontSans = "'Inter', system-ui, sans-serif"
const fontMono = "'DM Mono', ui-monospace, monospace"

interface Props {
  launchId: string
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
  nicho?: string
  initialContent: CaptacionContent
  initialError?: string | null
}

export function CaptacionClient({
  launchId,
  avatar,
  resultadoPrometido,
  nombreEvento,
  nicho,
  initialContent,
  initialError,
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
            color: SALVAJE_DEEP,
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
            color: SALVAJE_DEEP,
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

      {initialError && initialContent.reels.length === 0 && (
        <div
          className="mb-6 rounded-lg px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(58, 122, 122,0.08)',
            color: '#3A7A7A',
            fontFamily: fontSans,
          }}
        >
          La generación inicial falló parcialmente. Pulsa "Regenerar" en
          el bloque correspondiente para reintentar.
          <span className="block opacity-70">{initialError}</span>
        </div>
      )}

      <div className="space-y-8">
        <BloqueOrganico
          launchId={launchId}
          avatar={avatar}
          resultadoPrometido={resultadoPrometido}
          nombreEvento={nombreEvento}
          nicho={nicho}
          initialReels={initialContent.reels}
        />
        <BloqueAds
          launchId={launchId}
          avatar={avatar}
          resultadoPrometido={resultadoPrometido}
          nombreEvento={nombreEvento}
          nicho={nicho}
          initialAds={initialContent.ads}
        />
        <BloqueCalendario
          launchId={launchId}
          avatar={avatar}
          resultadoPrometido={resultadoPrometido}
          nombreEvento={nombreEvento}
          nicho={nicho}
          initialDias={initialContent.dias}
        />
      </div>
    </div>
  )
}

// ─── Bloque 1: Contenido orgánico (Reels) ────────────────────────────

function BloqueOrganico({
  launchId,
  avatar,
  resultadoPrometido,
  nombreEvento,
  nicho,
  initialReels,
}: {
  launchId: string
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
  nicho?: string
  initialReels: ReelEstructura[]
}) {
  const [reels, setReels] = useState<ReelEstructura[]>(initialReels)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [openIdx, setOpenIdx] = useState<number | null>(
    initialReels.length > 0 ? 0 : null
  )
  const [scriptOpenIdx, setScriptOpenIdx] = useState<number | null>(null)

  function generar() {
    setError(null)
    startTransition(async () => {
      const res = await regenerateCaptacionBlock(launchId, 'organico', {
        avatar,
        resultadoPrometido,
        nombreEvento,
        nicho,
      })
      if (res.error) setError(res.error)
      if (res.content && res.content.reels.length > 0) {
        setReels(res.content.reels)
        setOpenIdx(0)
      }
    })
  }

  return (
    <BlockShell
      label="Bloque 1"
      title="Estrategia de contenido orgánico"
      description="5 estructuras de reels y vídeos cortos pensadas para tu avatar — gancho, amplificador, desarrollo, CTA + guion completo listo para grabar."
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
          con sus 4 partes + guion completo + caption + hashtags.
        </EmptyHint>
      )}
      {reels.length > 0 && (
        <div className="space-y-3">
          {reels.map((r, i) => {
            const isOpen = openIdx === i
            const isScriptOpen = scriptOpenIdx === i
            return (
              <div
                key={i}
                style={{
                  border: `1.5px solid ${isOpen ? SALVAJE_DEEP : SALVAJE_BORDER}`,
                  borderRadius: '12px',
                  backgroundColor: '#FFFFFF',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  className="flex w-full items-start gap-3 p-4 text-left"
                >
                  <span
                    style={{
                      fontFamily: fontSans,
                      fontSize: '10.5px',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: SALVAJE_DEEP,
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
                        color: SALVAJE_DEEP,
                        lineHeight: 1.35,
                      }}
                    >
                      {r.gancho}
                    </p>
                  </div>
                  <span
                    style={{
                      color: SALVAJE_DEEP,
                      fontSize: '13px',
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s',
                      marginTop: 6,
                    }}
                  >
                    ▾
                  </span>
                </button>

                {isOpen && (
                  <div
                    className="border-t px-4 pb-4 pt-3.5"
                    style={{ borderColor: '#EFE5D2' }}
                  >
                    <SubLabel>Gancho (Hook)</SubLabel>
                    <p
                      className="mt-1.5"
                      style={{
                        fontFamily: fontSans,
                        fontSize: '13.5px',
                        fontStyle: 'italic',
                        color: '#2A1F1B',
                        lineHeight: 1.55,
                      }}
                    >
                      {r.gancho}
                    </p>

                    <SubLabel className="mt-3.5">
                      Amplificador del Hook
                    </SubLabel>
                    <p
                      className="mt-1.5"
                      style={{
                        fontFamily: fontSans,
                        fontSize: '13.5px',
                        color: '#2A1F1B',
                        lineHeight: 1.55,
                      }}
                    >
                      {r.amplificador}
                    </p>

                    <SubLabel className="mt-3.5">Desarrollo</SubLabel>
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
                          <span style={{ color: SALVAJE_ROSE, fontWeight: 700 }}>
                            {j + 1}.
                          </span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>

                    <SubLabel className="mt-3.5">CTA Final</SubLabel>
                    <p
                      className="mt-1.5"
                      style={{
                        fontFamily: fontSans,
                        fontSize: '13.5px',
                        fontStyle: 'italic',
                        color: SALVAJE_ROSE,
                        lineHeight: 1.55,
                      }}
                    >
                      {r.cta}
                    </p>

                    {/* Botón ver guion completo */}
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() =>
                          setScriptOpenIdx(isScriptOpen ? null : i)
                        }
                        style={{
                          background: 'transparent',
                          border: `1px solid ${SALVAJE_BORDER}`,
                          color: SALVAJE_DEEP,
                          fontFamily: fontSans,
                          fontWeight: 600,
                          fontSize: '11.5px',
                          padding: '8px 16px',
                          borderRadius: '10px',
                          cursor: 'pointer',
                          letterSpacing: '0.02em',
                        }}
                      >
                        {isScriptOpen ? '▲' : '▼'} Ver guion completo
                      </button>
                    </div>

                    {isScriptOpen && (
                      <div
                        className="mt-4 rounded-lg p-4"
                        style={{
                          backgroundColor: '#FAF4EB',
                          border: '1px dashed #C5B79A',
                        }}
                      >
                        <SubLabel>Guion completo</SubLabel>
                        <pre
                          className="mt-2"
                          style={{
                            fontFamily: fontMono,
                            fontSize: '12px',
                            color: '#2A1F1B',
                            lineHeight: 1.7,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                          }}
                        >
                          {r.guion_completo}
                        </pre>

                        <SubLabel className="mt-4">
                          Descripción para el post (caption)
                        </SubLabel>
                        <p
                          className="mt-2"
                          style={{
                            fontFamily: fontSans,
                            fontSize: '12.5px',
                            color: '#2A1F1B',
                            lineHeight: 1.6,
                            whiteSpace: 'pre-line',
                          }}
                        >
                          {r.caption}
                        </p>

                        <SubLabel className="mt-4">Hashtags sugeridos</SubLabel>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {r.hashtags.map((h, k) => (
                            <span
                              key={k}
                              style={{
                                fontFamily: fontMono,
                                fontSize: '11px',
                                color: SALVAJE_DEEP,
                                backgroundColor: '#F5EDE6',
                                padding: '3px 9px',
                                borderRadius: '10px',
                              }}
                            >
                              {h.startsWith('#') ? h : `#${h}`}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </BlockShell>
  )
}

// ─── Bloque 2: Meta Ads ──────────────────────────────────────────────

function BloqueAds({
  launchId,
  avatar,
  resultadoPrometido,
  nombreEvento,
  nicho,
  initialAds,
}: {
  launchId: string
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
  nicho?: string
  initialAds: MetaAd[]
}) {
  const [ads, setAds] = useState<MetaAd[]>(initialAds)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function generar() {
    setError(null)
    startTransition(async () => {
      const res = await regenerateCaptacionBlock(launchId, 'ads', {
        avatar,
        resultadoPrometido,
        nombreEvento,
        nicho,
      })
      if (res.error) setError(res.error)
      if (res.content && res.content.ads.length > 0) setAds(res.content.ads)
    })
  }

  return (
    <BlockShell
      label="Bloque 2"
      title="Estrategia de publicidad de pago"
      description="3 copies para Meta Ads (Facebook · Instagram) con ángulos distintos, segmentación sugerida y descripción del creativo visual lista para producir."
      onRegen={generar}
      regenLabel={ads.length === 0 ? 'Generar anuncios' : 'Regenerar anuncios'}
      pending={pending}
      error={error}
    >
      {ads.length === 0 && !pending && (
        <EmptyHint>
          Pulsa "Generar anuncios" y la IA creará 3 copies con su creativo
          visual descrito al detalle (video / imagen / carrusel).
        </EmptyHint>
      )}
      {ads.length > 0 && (
        <div className="grid gap-3 md:grid-cols-3">
          {ads.map((a, i) => (
            <div
              key={i}
              style={{
                border: `1.5px solid ${SALVAJE_BORDER}`,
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
                  color: SALVAJE_DEEP,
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
                  color: SALVAJE_ROSE,
                }}
              >
                {a.cta}
              </p>

              {/* Creativo sugerido */}
              <div
                className="mt-4 rounded-lg p-3"
                style={{
                  backgroundColor: '#FAF4EB',
                  border: '1px dashed #C5B79A',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <SubLabel>Creativo sugerido</SubLabel>
                  <span
                    style={{
                      display: 'inline-block',
                      backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
                      color: '#FFFFFF',
                      padding: '3px 9px',
                      borderRadius: '10px',
                      fontSize: '10px',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {a.tipo_creativo}
                  </span>
                </div>
                <p
                  className="mt-2"
                  style={{
                    fontFamily: fontSans,
                    fontSize: '12px',
                    color: '#2A1F1B',
                    lineHeight: 1.55,
                    whiteSpace: 'pre-line',
                  }}
                >
                  {a.descripcion_creativo}
                </p>
              </div>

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
                  <strong style={{ color: SALVAJE_DEEP }}>Edad: </strong>
                  {a.segmentacion.edad}
                </div>
                <div>
                  <strong style={{ color: SALVAJE_DEEP }}>Intereses: </strong>
                  {a.segmentacion.intereses.join(', ')}
                </div>
                <div>
                  <strong style={{ color: SALVAJE_DEEP }}>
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
  launchId,
  avatar,
  resultadoPrometido,
  nombreEvento,
  nicho,
  initialDias,
}: {
  launchId: string
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
  nicho?: string
  initialDias: DiaCalendario[]
}) {
  const [dias, setDias] = useState<DiaCalendario[]>(initialDias)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [openDay, setOpenDay] = useState<number | null>(null)

  function generar() {
    setError(null)
    startTransition(async () => {
      const res = await regenerateCaptacionBlock(launchId, 'calendario', {
        avatar,
        resultadoPrometido,
        nombreEvento,
        nicho,
      })
      if (res.error) setError(res.error)
      if (res.content && res.content.dias.length > 0)
        setDias(res.content.dias)
    })
  }

  return (
    <BlockShell
      label="Bloque 3"
      title="Calendario de contenido"
      description="Plan de 7 días previos al evento con arco narrativo (validar dolor → mostrar solución → posicionar → presentar evento → urgencia). Cada día con guion completo listo para ejecutar."
      onRegen={generar}
      regenLabel={
        dias.length === 0 ? 'Generar calendario' : 'Regenerar calendario'
      }
      pending={pending}
      error={error}
    >
      {dias.length === 0 && !pending && (
        <EmptyHint>
          Pulsa "Generar calendario" y la IA creará un plan de 7 días con
          el guion completo listo para grabar/publicar cada día.
        </EmptyHint>
      )}
      {dias.length > 0 && (
        <div
          style={{
            border: `1.5px solid ${SALVAJE_BORDER}`,
            borderRadius: '12px',
            backgroundColor: '#FFFFFF',
            overflow: 'hidden',
          }}
        >
          <div
            className="hidden md:grid"
            style={{
              gridTemplateColumns: '110px 130px 1fr 1.2fr 140px',
              backgroundColor: '#FAF4EB',
              padding: '12px 14px',
            }}
          >
            <Th>Día</Th>
            <Th>Formato</Th>
            <Th>Tema</Th>
            <Th>Objetivo</Th>
            <Th>Guion</Th>
          </div>

          {dias.map((d, i) => {
            const isOpen = openDay === i
            return (
              <div key={i} style={{ borderTop: '1px solid #EFE5D2' }}>
                <div
                  className="grid items-start"
                  style={{
                    gridTemplateColumns: '110px 130px 1fr 1.2fr 140px',
                    padding: '12px 14px',
                  }}
                >
                  <Td bold>{d.dia}</Td>
                  <Td>
                    <span
                      style={{
                        display: 'inline-block',
                        backgroundColor: '#F5EDE6',
                        color: SALVAJE_DEEP,
                        padding: '3px 9px',
                        borderRadius: '10px',
                        fontSize: '11px',
                        fontWeight: 600,
                      }}
                    >
                      {d.formato}
                    </span>
                  </Td>
                  <Td>{d.tema}</Td>
                  <Td muted>{d.objetivo}</Td>
                  <Td>
                    <button
                      type="button"
                      onClick={() => setOpenDay(isOpen ? null : i)}
                      style={{
                        background: 'transparent',
                        border: `1px solid ${SALVAJE_BORDER}`,
                        color: SALVAJE_DEEP,
                        fontFamily: fontSans,
                        fontWeight: 600,
                        fontSize: '11px',
                        padding: '6px 12px',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isOpen ? '▲ Cerrar' : '▼ Ver guion'}
                    </button>
                  </Td>
                </div>

                {isOpen && (
                  <div
                    className="px-4 pb-4 pt-1"
                    style={{
                      backgroundColor: '#FAF4EB',
                      borderTop: '1px dashed #C5B79A',
                    }}
                  >
                    <SubLabel className="pt-3">
                      Guion completo · Día {i + 1}
                    </SubLabel>
                    <pre
                      className="mt-2"
                      style={{
                        fontFamily: fontMono,
                        fontSize: '12px',
                        color: '#2A1F1B',
                        lineHeight: 1.7,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      }}
                    >
                      {d.contenido_completo}
                    </pre>
                  </div>
                )}
              </div>
            )
          })}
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
        border: '1px solid rgba(36, 75, 75,0.08)',
        borderRadius: '20px',
        padding: 'clamp(20px, 3vw, 28px)',
        boxShadow:
          '0 2px 0 rgba(36, 75, 75,0.05), 0 18px 40px -22px rgba(36, 75, 75,0.22)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p
            style={{
              fontFamily: fontSans,
              fontSize: '10.5px',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: SALVAJE_DEEP,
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
              color: SALVAJE_DEEP,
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
            backgroundColor: pending ? '#5A9A9A' : SALVAJE_DEEP,
            color: '#FFFFFF',
            fontFamily: fontSans,
            fontWeight: 600,
            fontSize: '12.5px',
            padding: '10px 18px',
            borderRadius: '10px',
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
            backgroundColor: 'rgba(58, 122, 122,0.08)',
            color: '#3A7A7A',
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
                backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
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
              color: SALVAJE_DEEP,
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
        color: SALVAJE_DEEP,
        opacity: 0.85,
      }}
    >
      {children}
    </div>
  )
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        fontFamily: fontSans,
        fontSize: '10.5px',
        fontWeight: 700,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: SALVAJE_DEEP,
      }}
    >
      {children}
    </span>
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
    <span
      style={{
        fontFamily: fontSans,
        fontSize: '13px',
        fontWeight: bold ? 700 : 400,
        color: muted ? SUBTITLE_GRAY : '#2A1F1B',
        lineHeight: 1.5,
      }}
    >
      {children}
    </span>
  )
}
