'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  regenerateHooks,
  regenerateReel,
  regenerateMetaAds,
  regenerateCalendar,
  type CaptacionV2Content,
} from '../services/captacionV2Service'
import type { Hook } from '../prompts/hookMaster'
import type { Reel } from '../prompts/reelArchitect'
import type { MetaAd } from '../prompts/postAdsArchitect'
import { InfoTooltip } from '@/shared/components/InfoTooltip'

const GARNET_DEEP = '#6B1A1A'
const GARNET_BORDER = '#7B2D2D'
const GARNET_ROSE = '#A85565'
const SUBTITLE_GRAY = '#6E6258'
const fontSerif = "'Playfair Display', Georgia, serif"
const fontSans = "'Inter', system-ui, sans-serif"

type Tab = 'reels' | 'ads' | 'calendar' | 'hooks'

interface Props {
  launchId: string
  initialContent: CaptacionV2Content
}

export function CaptacionV2Client({ launchId, initialContent }: Props) {
  const [content, setContent] = useState(initialContent)
  const [tab, setTab] = useState<Tab>('reels')

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-[22px] font-bold text-garnet-deep">Captación</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-[1.6] text-neutral-500">
          Reels, anuncios Meta y calendario completo para llenar tu evento.
          Generado siguiendo la metodología documentada (PLF + Hormozi +
          Cialdini) y aplicado a tu avatar.
        </p>
      </header>

      <Tabs tab={tab} onChange={setTab} content={content} />

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {tab === 'reels' && (
            <ReelsBlock
              launchId={launchId}
              reels={content.reels}
              onUpdate={setContent}
            />
          )}
          {tab === 'ads' && (
            <AdsBlock
              launchId={launchId}
              ads={content.meta_ads?.ads ?? []}
              onUpdate={setContent}
            />
          )}
          {tab === 'calendar' && (
            <CalendarBlock
              launchId={launchId}
              calendar={content.calendar}
              onUpdate={setContent}
            />
          )}
          {tab === 'hooks' && (
            <HooksBlock
              launchId={launchId}
              hooks={content.hooks_pack?.hooks ?? []}
              topic={content.hooks_pack?.topic ?? ''}
              onUpdate={setContent}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/* ─── Tabs ───────────────────────────────────────────────────────── */

function Tabs({
  tab,
  onChange,
  content,
}: {
  tab: Tab
  onChange: (t: Tab) => void
  content: CaptacionV2Content
}) {
  const items: Array<{ key: Tab; label: string; count: number; hint: string }> = [
    {
      key: 'reels',
      label: 'Reels',
      count: content.reels.length,
      hint: 'Los 5 reels con guion completo, caption y hashtags listos para grabar.',
    },
    {
      key: 'ads',
      label: 'Anuncios Meta',
      count: content.meta_ads?.ads.length ?? 0,
      hint: 'Set de anuncios A/B con frameworks distintos (PAS, AIDA, BAB, 4U) y segmentación.',
    },
    {
      key: 'calendar',
      label: 'Calendario',
      count: content.calendar?.days.length ?? 0,
      hint: 'Plan día a día con reparto TOFU/MOFU/BOFU 50/30/20.',
    },
    {
      key: 'hooks',
      label: 'Banco de hooks',
      count: content.hooks_pack?.hooks.length ?? 0,
      hint: 'Hooks alternativos listos para usar en cualquier reel.',
    },
  ]

  return (
    <div
      className="flex flex-wrap gap-1.5 rounded-xl p-1.5"
      style={{
        background: 'rgba(253, 250, 247, 0.62)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: '1px solid rgba(255,255,255,0.45)',
        boxShadow: '0 8px 28px -10px rgba(107,20,38,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
      }}
    >
      {items.map((it) => {
        const active = it.key === tab
        return (
          <button
            key={it.key}
            type="button"
            onClick={() => onChange(it.key)}
            className="group flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors"
            style={{
              backgroundColor: active ? GARNET_DEEP : 'transparent',
              color: active ? '#FFFFFF' : GARNET_DEEP,
            }}
          >
            <span>{it.label}</span>
            <span
              className="rounded-full px-1.5 py-0.5 text-[10px]"
              style={{
                backgroundColor: active
                  ? 'rgba(255,255,255,0.18)'
                  : 'rgba(107,26,26,0.08)',
                color: active ? '#FFFFFF' : GARNET_DEEP,
              }}
            >
              {it.count}
            </span>
            {!active && <InfoTooltip>{it.hint}</InfoTooltip>}
          </button>
        )
      })}
    </div>
  )
}

/* ─── Bloque Reels ───────────────────────────────────────────────── */

function ReelsBlock({
  launchId,
  reels,
  onUpdate,
}: {
  launchId: string
  reels: Reel[]
  onUpdate: (c: CaptacionV2Content) => void
}) {
  const [open, setOpen] = useState<number | null>(0)
  const [pending, startTransition] = useTransition()
  const [busyIdx, setBusyIdx] = useState<number | null>(null)

  if (reels.length === 0) {
    return <Empty label="Aún no hay reels generados." />
  }

  function handleRegen(idx: number) {
    setBusyIdx(idx)
    startTransition(async () => {
      const res = await regenerateReel(launchId, idx)
      if (res.success && res.content) onUpdate(res.content)
      setBusyIdx(null)
    })
  }

  return (
    <div className="space-y-3">
      {reels.map((r, i) => (
        <ReelCard
          key={i}
          reel={r}
          index={i}
          isOpen={open === i}
          onToggle={() => setOpen(open === i ? null : i)}
          onRegen={() => handleRegen(i)}
          busy={busyIdx === i && pending}
        />
      ))}
    </div>
  )
}

function ReelCard({
  reel,
  index,
  isOpen,
  onToggle,
  onRegen,
  busy,
}: {
  reel: Reel
  index: number
  isOpen: boolean
  onToggle: () => void
  onRegen: () => void
  busy: boolean
}) {
  return (
    <article
      style={{
        background: 'rgba(253, 250, 247, 0.62)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: '1px solid rgba(255,255,255,0.45)',
        boxShadow: '0 8px 28px -10px rgba(107,20,38,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
        borderRadius: '14px',
        overflow: 'hidden',
      }}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-start gap-4 p-5 text-left transition-colors hover:bg-neutral-50"
      >
        <div
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg"
          style={{
            backgroundColor: GARNET_DEEP,
            color: '#FFFFFF',
            fontFamily: fontSerif,
            fontWeight: 700,
            fontSize: '14px',
          }}
        >
          {String(index + 1).padStart(2, '0')}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.10em]"
              style={{
                backgroundColor: 'rgba(168,85,101,0.12)',
                color: GARNET_ROSE,
              }}
            >
              {reel.structure}
            </span>
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.10em]"
              style={{
                backgroundColor: 'rgba(107,26,26,0.08)',
                color: GARNET_DEEP,
              }}
            >
              {reel.duration_seconds}s
            </span>
          </div>
          <h3
            className="mt-1.5"
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              fontSize: '17px',
              color: GARNET_DEEP,
              lineHeight: 1.25,
              letterSpacing: '-0.01em',
            }}
          >
            {reel.hook.text}
          </h3>
          <p
            className="mt-1"
            style={{
              fontFamily: fontSans,
              fontSize: '12.5px',
              color: SUBTITLE_GRAY,
              lineHeight: 1.5,
            }}
          >
            {reel.topic}
          </p>
        </div>
        <span
          style={{
            color: GARNET_DEEP,
            fontSize: '16px',
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.18s ease',
          }}
        >
          ▾
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-neutral-100 p-5">
          {/* Body beats */}
          <SubHeading>Guion</SubHeading>
          <ol className="mt-2 space-y-2.5">
            {reel.body.map((b, i) => (
              <li
                key={i}
                className="rounded-lg p-3"
                style={{
                  background: 'rgba(253, 250, 247, 0.40)',
                  backdropFilter: 'blur(12px) saturate(160%)',
                  WebkitBackdropFilter: 'blur(12px) saturate(160%)',
                  border: '1px solid rgba(255,255,255,0.40)',
                }}
              >
                <div
                  style={{
                    fontFamily: fontSans,
                    fontSize: '12px',
                    fontWeight: 700,
                    color: GARNET_DEEP,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                  }}
                >
                  Beat {i + 1} · {b.scene_note}
                </div>
                <p
                  className="mt-1.5"
                  style={{
                    fontFamily: fontSans,
                    fontSize: '14px',
                    color: '#2A1F1B',
                    lineHeight: 1.55,
                  }}
                >
                  {b.spoken}
                </p>
                {b.on_screen_text && (
                  <div
                    className="mt-2 rounded px-2 py-1 text-[11px]"
                    style={{
                      backgroundColor: GARNET_DEEP,
                      color: '#FFFFFF',
                      display: 'inline-block',
                      fontFamily: fontSans,
                    }}
                  >
                    Texto sobreimpreso: {b.on_screen_text}
                  </div>
                )}
              </li>
            ))}
          </ol>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card title="CTA" body={reel.cta} />
            <Card title="Caption" body={reel.caption} mono />
          </div>

          <div className="mt-4">
            <SubHeading>Hashtags</SubHeading>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {reel.hashtags.map((h) => (
                <span
                  key={h}
                  className="rounded-md px-2 py-0.5 text-[12px]"
                  style={{
                    backgroundColor: 'rgba(107,26,26,0.06)',
                    color: GARNET_DEEP,
                    fontFamily: fontSans,
                  }}
                >
                  #{h.replace(/^#/, '')}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <SubHeading>Notas de grabación</SubHeading>
            <p
              className="mt-1.5"
              style={{
                fontSize: '13px',
                color: SUBTITLE_GRAY,
                lineHeight: 1.55,
              }}
            >
              {reel.filming_notes}
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <p
              style={{
                fontSize: '11.5px',
                color: SUBTITLE_GRAY,
              }}
            >
              Hook: {reel.hook.kind} · gatillo {reel.hook.neuro}
            </p>
            <button
              type="button"
              onClick={onRegen}
              disabled={busy}
              className="rounded-md px-3 py-2 text-[12px] font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: GARNET_DEEP,
                color: '#FFFFFF',
                opacity: busy ? 0.6 : 1,
              }}
            >
              {busy ? 'Regenerando…' : '↻ Regenerar este reel'}
            </button>
          </div>
        </div>
      )}
    </article>
  )
}

/* ─── Bloque Ads ─────────────────────────────────────────────────── */

function AdsBlock({
  launchId,
  ads,
  onUpdate,
}: {
  launchId: string
  ads: MetaAd[]
  onUpdate: (c: CaptacionV2Content) => void
}) {
  const [pending, startTransition] = useTransition()

  if (ads.length === 0) {
    return <Empty label="Aún no hay anuncios Meta generados." />
  }

  function handleRegen() {
    startTransition(async () => {
      const res = await regenerateMetaAds(launchId)
      if (res.success && res.content) onUpdate(res.content)
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={handleRegen}
          disabled={pending}
          className="rounded-md px-3 py-2 text-[12px] font-semibold"
          style={{
            backgroundColor: GARNET_DEEP,
            color: '#FFFFFF',
            opacity: pending ? 0.6 : 1,
          }}
        >
          {pending ? 'Regenerando…' : '↻ Regenerar set completo'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {ads.map((ad, i) => (
          <AdCard key={i} ad={ad} index={i} />
        ))}
      </div>
    </div>
  )
}

function AdCard({ ad, index }: { ad: MetaAd; index: number }) {
  return (
    <article
      style={{
        background: 'rgba(253, 250, 247, 0.62)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: '1px solid rgba(255,255,255,0.45)',
        boxShadow: '0 8px 28px -10px rgba(107,20,38,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
        borderRadius: '14px',
        padding: '20px',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.10em]"
            style={{
              backgroundColor: GARNET_DEEP,
              color: '#FFFFFF',
            }}
          >
            Ad {index + 1}
          </span>
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.10em]"
            style={{
              backgroundColor: 'rgba(168,85,101,0.12)',
              color: GARNET_ROSE,
            }}
          >
            {ad.framework.toUpperCase()}
          </span>
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.10em]"
            style={{
              backgroundColor: 'rgba(107,26,26,0.08)',
              color: GARNET_DEEP,
            }}
          >
            {ad.angle.replace('_', ' ')}
          </span>
        </div>
      </div>

      <h3
        className="mt-3"
        style={{
          fontFamily: fontSerif,
          fontWeight: 700,
          fontSize: '18px',
          color: GARNET_DEEP,
          lineHeight: 1.2,
          letterSpacing: '-0.01em',
        }}
      >
        {ad.headline}
      </h3>

      <p
        className="mt-3 whitespace-pre-line"
        style={{
          fontFamily: fontSans,
          fontSize: '13.5px',
          color: '#2A1F1B',
          lineHeight: 1.6,
        }}
      >
        {ad.body}
      </p>

      <div className="mt-3 inline-block rounded-md px-3 py-1.5 text-[12px] font-bold"
        style={{
          backgroundColor: GARNET_DEEP,
          color: '#FFFFFF',
        }}
      >
        {ad.cta_text}
      </div>

      <div
        className="mt-4 rounded-lg p-3"
        style={{
          background: 'rgba(253, 250, 247, 0.40)',
          backdropFilter: 'blur(12px) saturate(160%)',
          WebkitBackdropFilter: 'blur(12px) saturate(160%)',
          border: '1px solid rgba(255,255,255,0.40)',
        }}
      >
        <div
          style={{
            fontFamily: fontSans,
            fontSize: '10.5px',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: GARNET_DEEP,
          }}
        >
          Visual ({ad.visual.type})
        </div>

        {/* Imagen real generada con la foto del creador como referencia.
            Solo aparece cuando tipo === 'imagen' y la IA pudo generar
            (si falló por créditos, queda solo el brief textual). */}
        {ad.visual.type === 'imagen' && ad.visual.image_url && (
          <div
            className="mt-2 overflow-hidden rounded-lg"
            style={{
              border: '1px solid rgba(255,255,255,0.5)',
              boxShadow: '0 4px 18px -6px rgba(107,20,38,0.18)',
              aspectRatio: '1 / 1',
            }}
          >
            <img
              src={ad.visual.image_url}
              alt={`Creativo del ad ${index + 1}`}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          </div>
        )}

        <p
          className="mt-2"
          style={{
            fontSize: '12.5px',
            color: '#2A1F1B',
            lineHeight: 1.55,
          }}
        >
          {ad.visual.brief}
        </p>
      </div>

      <div className="mt-3 space-y-1.5 text-[12px]">
        <div>
          <strong style={{ color: GARNET_DEEP }}>Edad:</strong>{' '}
          {ad.segmentation.edad_min}-{ad.segmentation.edad_max} ·{' '}
          {ad.segmentation.generos.join(', ')}
        </div>
        <div>
          <strong style={{ color: GARNET_DEEP }}>Intereses:</strong>{' '}
          <span style={{ color: SUBTITLE_GRAY }}>
            {ad.segmentation.intereses.join(' · ')}
          </span>
        </div>
        {ad.segmentation.comportamientos.length > 0 && (
          <div>
            <strong style={{ color: GARNET_DEEP }}>Comportamientos:</strong>{' '}
            <span style={{ color: SUBTITLE_GRAY }}>
              {ad.segmentation.comportamientos.join(' · ')}
            </span>
          </div>
        )}
        {ad.segmentation.advantage_plus && (
          <div
            className="inline-block rounded px-2 py-0.5 text-[11px] font-bold"
            style={{
              backgroundColor: 'rgba(168,85,101,0.12)',
              color: GARNET_ROSE,
            }}
          >
            Usa Advantage+ Audience
          </div>
        )}
      </div>

      <p
        className="mt-3"
        style={{
          fontSize: '11.5px',
          color: SUBTITLE_GRAY,
          fontStyle: 'italic',
          lineHeight: 1.5,
        }}
      >
        {ad.rationale}
      </p>
    </article>
  )
}

/* ─── Bloque Calendar ────────────────────────────────────────────── */

function CalendarBlock({
  launchId,
  calendar,
  onUpdate,
}: {
  launchId: string
  calendar: CaptacionV2Content['calendar']
  onUpdate: (c: CaptacionV2Content) => void
}) {
  const [pending, startTransition] = useTransition()
  const [openDay, setOpenDay] = useState<number | null>(null)

  if (!calendar) return <Empty label="Aún no hay calendario generado." />

  function handleRegen(totalDays: 7 | 10 | 14 | 21) {
    startTransition(async () => {
      const res = await regenerateCalendar(launchId, totalDays)
      if (res.success && res.content) onUpdate(res.content)
    })
  }

  const funnelColor: Record<string, string> = {
    tofu: '#1E7A3B',
    mofu: '#A65D00',
    bofu: '#9B1818',
  }

  return (
    <div className="space-y-3">
      {/* Header con stats + control de duración */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"
        style={{
          background: 'rgba(253, 250, 247, 0.62)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.45)',
          boxShadow: '0 8px 28px -10px rgba(107,20,38,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
        }}
      >
        <div className="flex flex-wrap items-center gap-4 text-[12px]">
          <span>
            <strong style={{ color: GARNET_DEEP }}>{calendar.total_days}</strong>{' '}
            días totales
          </span>
          <span style={{ color: '#1E7A3B' }}>
            <strong>{calendar.tofu_count}</strong> TOFU
          </span>
          <span style={{ color: '#A65D00' }}>
            <strong>{calendar.mofu_count}</strong> MOFU
          </span>
          <span style={{ color: '#9B1818' }}>
            <strong>{calendar.bofu_count}</strong> BOFU
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-neutral-500">Cambiar duración:</span>
          {[7, 10, 14, 21].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleRegen(n as 7 | 10 | 14 | 21)}
              disabled={pending}
              className="rounded-md px-2.5 py-1 text-[11.5px] font-semibold transition-colors"
              style={{
                backgroundColor:
                  calendar.total_days === n
                    ? GARNET_DEEP
                    : '#FFFFFF',
                color:
                  calendar.total_days === n
                    ? '#FFFFFF'
                    : GARNET_DEEP,
                border: '1px solid rgba(107,26,26,0.12)',
                opacity: pending ? 0.6 : 1,
              }}
            >
              {n}d
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {calendar.days.map((d, i) => {
          const isOpen = openDay === i
          return (
            <article
              key={i}
              style={{
                background: 'rgba(253, 250, 247, 0.62)',
                backdropFilter: 'blur(20px) saturate(180%)',
                WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                border: '1px solid rgba(255,255,255,0.45)',
                boxShadow: '0 8px 28px -10px rgba(107,20,38,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
                borderRadius: '12px',
                overflow: 'hidden',
              }}
            >
              <button
                type="button"
                onClick={() => setOpenDay(isOpen ? null : i)}
                className="grid w-full grid-cols-[60px_90px_1fr_auto] items-center gap-3 p-3.5 text-left hover:bg-neutral-50"
              >
                <div
                  className="text-center"
                  style={{
                    fontFamily: fontSerif,
                    fontWeight: 700,
                    color: GARNET_DEEP,
                    fontSize: '15px',
                  }}
                >
                  D{d.day}
                  <div
                    className="text-[10px] text-neutral-500"
                    style={{ fontFamily: fontSans, fontWeight: 500 }}
                  >
                    -{d.days_to_event}d
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span
                    className="rounded-full px-2 py-0.5 text-center text-[10px] font-bold uppercase tracking-[0.10em]"
                    style={{
                      backgroundColor: 'rgba(107,26,26,0.06)',
                      color: GARNET_DEEP,
                    }}
                  >
                    {d.format}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-center text-[10px] font-bold uppercase tracking-[0.10em]"
                    style={{
                      backgroundColor: 'rgba(107,26,26,0.04)',
                      color: funnelColor[d.funnel_stage] ?? GARNET_DEEP,
                    }}
                  >
                    {d.funnel_stage}
                  </span>
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: fontSerif,
                      fontWeight: 600,
                      fontSize: '14.5px',
                      color: GARNET_DEEP,
                      letterSpacing: '-0.005em',
                      lineHeight: 1.3,
                    }}
                  >
                    {d.topic}
                  </div>
                  <div
                    className="mt-0.5"
                    style={{
                      fontSize: '12px',
                      color: SUBTITLE_GRAY,
                    }}
                  >
                    {d.objective}
                  </div>
                </div>
                <span
                  style={{
                    color: GARNET_DEEP,
                    fontSize: '15px',
                    transform: isOpen
                      ? 'rotate(180deg)'
                      : 'rotate(0deg)',
                    transition: 'transform 0.18s ease',
                  }}
                >
                  ▾
                </span>
              </button>
              {isOpen && (
                <div
                  className="border-t border-neutral-100 p-4"
                  style={{ backgroundColor: '#FAF5EB' }}
                >
                  <SubHeading>Hook sugerido</SubHeading>
                  <p
                    className="mt-1"
                    style={{
                      fontFamily: fontSerif,
                      fontWeight: 600,
                      fontSize: '15px',
                      color: GARNET_DEEP,
                      letterSpacing: '-0.005em',
                    }}
                  >
                    {d.hook_suggestion}
                  </p>
                  <SubHeading className="mt-3">Estructura del cuerpo</SubHeading>
                  <p
                    className="mt-1 whitespace-pre-line"
                    style={{
                      fontFamily: fontSans,
                      fontSize: '13px',
                      color: '#2A1F1B',
                      lineHeight: 1.55,
                    }}
                  >
                    {d.body_outline}
                  </p>
                  <SubHeading className="mt-3">CTA</SubHeading>
                  <p
                    className="mt-1"
                    style={{
                      fontSize: '13px',
                      color: '#2A1F1B',
                      fontWeight: 600,
                    }}
                  >
                    {d.cta}
                  </p>
                  <p
                    className="mt-2 text-[11.5px]"
                    style={{ color: SUBTITLE_GRAY }}
                  >
                    Pilar narrativo: <strong>{d.pillar}</strong>
                  </p>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Bloque Hooks ───────────────────────────────────────────────── */

function HooksBlock({
  launchId,
  hooks,
  topic,
  onUpdate,
}: {
  launchId: string
  hooks: Hook[]
  topic: string
  onUpdate: (c: CaptacionV2Content) => void
}) {
  const [pending, startTransition] = useTransition()

  function handleRegen() {
    startTransition(async () => {
      const res = await regenerateHooks(launchId)
      if (res.success && res.content) onUpdate(res.content)
    })
  }

  if (hooks.length === 0) return <Empty label="Aún no hay banco de hooks." />

  return (
    <div className="space-y-3">
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"
        style={{
          background: 'rgba(253, 250, 247, 0.62)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.45)',
          boxShadow: '0 8px 28px -10px rgba(107,20,38,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
        }}
      >
        <div>
          <div
            style={{
              fontFamily: fontSans,
              fontSize: '10.5px',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: GARNET_DEEP,
            }}
          >
            Tema del pack
          </div>
          <p
            className="mt-1"
            style={{
              fontFamily: fontSerif,
              fontWeight: 600,
              fontSize: '15px',
              color: GARNET_DEEP,
              letterSpacing: '-0.005em',
            }}
          >
            {topic}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRegen}
          disabled={pending}
          className="rounded-md px-3 py-2 text-[12px] font-semibold"
          style={{
            backgroundColor: GARNET_DEEP,
            color: '#FFFFFF',
            opacity: pending ? 0.6 : 1,
          }}
        >
          {pending ? 'Generando…' : '↻ Generar nuevo pack'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {hooks.map((h, i) => (
          <article
            key={i}
            style={{
              background: 'rgba(253, 250, 247, 0.62)',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              border: '1px solid rgba(255,255,255,0.45)',
              boxShadow: '0 8px 28px -10px rgba(107,20,38,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
              borderRadius: '12px',
              padding: '16px',
            }}
          >
            <div className="flex items-center gap-1.5">
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.10em]"
                style={{
                  backgroundColor: 'rgba(168,85,101,0.12)',
                  color: GARNET_ROSE,
                }}
              >
                {h.kind}
              </span>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.10em]"
                style={{
                  backgroundColor: 'rgba(107,26,26,0.06)',
                  color: GARNET_DEEP,
                }}
              >
                {h.neuro.replace('_', ' ')}
              </span>
            </div>
            <p
              className="mt-3"
              style={{
                fontFamily: fontSerif,
                fontWeight: 700,
                fontSize: '17px',
                color: GARNET_DEEP,
                lineHeight: 1.25,
                letterSpacing: '-0.01em',
              }}
            >
              "{h.text}"
            </p>
            <p
              className="mt-2"
              style={{
                fontSize: '12.5px',
                color: SUBTITLE_GRAY,
                fontStyle: 'italic',
                lineHeight: 1.5,
              }}
            >
              {h.reason}
            </p>
          </article>
        ))}
      </div>
    </div>
  )
}

/* ─── UI atoms ───────────────────────────────────────────────────── */

function SubHeading({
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
        fontSize: '10.5px',
        fontWeight: 700,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: GARNET_DEEP,
      }}
    >
      {children}
    </div>
  )
}

function Card({
  title,
  body,
  mono,
}: {
  title: string
  body: string
  mono?: boolean
}) {
  return (
    <div
      className="rounded-lg p-3"
      style={{
        background: 'rgba(253, 250, 247, 0.40)',
        backdropFilter: 'blur(12px) saturate(160%)',
        WebkitBackdropFilter: 'blur(12px) saturate(160%)',
        border: '1px solid rgba(255,255,255,0.40)',
      }}
    >
      <SubHeading>{title}</SubHeading>
      <p
        className="mt-1.5 whitespace-pre-line"
        style={{
          fontFamily: mono
            ? "'DM Mono', ui-monospace, monospace"
            : fontSans,
          fontSize: mono ? '12.5px' : '13px',
          color: '#2A1F1B',
          lineHeight: 1.55,
        }}
      >
        {body}
      </p>
    </div>
  )
}

function Empty({ label }: { label: string }) {
  return (
    <div
      className="rounded-xl p-10 text-center"
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px dashed rgba(107,26,26,0.15)',
        color: SUBTITLE_GRAY,
        fontSize: '13px',
      }}
    >
      {label}
    </div>
  )
}
