'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  regenerateHooks,
  regenerateReel,
  regenerateMetaAds,
  regenerateCarousels,
  regenerateCalendar,
  type CaptacionV2Content,
} from '../services/captacionV2Service'
import type { Hook } from '../prompts/hookMaster'
import type { Reel } from '../prompts/reelArchitect'
import type { ReelAd, PostAd } from '../prompts/postAdsArchitect'
import type { Carousel } from '../prompts/carouselArchitect'
import { InfoTooltip } from '@/shared/components/InfoTooltip'

const SALVAJE_DEEP = '#244B4B'
const SALVAJE_ROSE = '#5A9A9A'
const SUBTITLE_GRAY = '#6E6258'
const fontSerif = "'Playfair Display', Georgia, serif"
const fontSans = "'Inter', system-ui, sans-serif"

type Tab = 'reels' | 'ads' | 'carousels' | 'calendar' | 'hooks'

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
        <h1 className="text-[22px] font-bold text-salvaje-deep">Captación</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-[1.6] text-neutral-500">
          Reels, anuncios Meta, carruseles y calendario completo para llenar
          tu evento. Generado siguiendo la metodología (PLF + Hormozi +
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
              reelAds={content.meta_ads?.reels ?? []}
              postAds={content.meta_ads?.posts ?? []}
              onUpdate={setContent}
            />
          )}
          {tab === 'carousels' && (
            <CarouselsBlock
              launchId={launchId}
              carousels={content.carousels?.carousels ?? []}
              onUpdate={setContent}
            />
          )}
          {tab === 'calendar' && (
            <CalendarBlock
              launchId={launchId}
              calendar={content.calendar}
              reels={content.reels}
              carousels={content.carousels?.carousels ?? []}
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
  const adsTotal =
    (content.meta_ads?.reels.length ?? 0) +
    (content.meta_ads?.posts.length ?? 0)
  const items: Array<{ key: Tab; label: string; count: number; hint: string }> = [
    {
      key: 'reels',
      label: 'Reels orgánicos',
      count: content.reels.length,
      hint: 'Reels con guion narrativo de 1 minuto listo para grabar.',
    },
    {
      key: 'ads',
      label: 'Anuncios Meta',
      count: adsTotal,
      hint: 'Set de 3 anuncios vídeo + 3 anuncios imagen, con segmentación y A/B.',
    },
    {
      key: 'carousels',
      label: 'Carruseles',
      count: content.carousels?.carousels.length ?? 0,
      hint: '3 carruseles complementarios a los reels (Instagram/LinkedIn).',
    },
    {
      key: 'calendar',
      label: 'Calendario',
      count: content.calendar?.days.length ?? 0,
      hint: 'Plan en formato calendario, días alternos, 80% reels / 20% carruseles.',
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
        boxShadow: '0 8px 28px -10px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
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
              backgroundColor: active ? SALVAJE_DEEP : 'transparent',
              color: active ? '#FFFFFF' : SALVAJE_DEEP,
            }}
          >
            <span>{it.label}</span>
            <span
              className="rounded-full px-1.5 py-0.5 text-[10px]"
              style={{
                backgroundColor: active
                  ? 'rgba(255,255,255,0.18)'
                  : 'rgba(36, 75, 75,0.08)',
                color: active ? '#FFFFFF' : SALVAJE_DEEP,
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

/* ─── Bloque Reels orgánicos ─────────────────────────────────────── */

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
        boxShadow: '0 8px 28px -10px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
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
            backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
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
                backgroundColor: 'rgba(36, 75, 75,0.08)',
                color: SALVAJE_DEEP,
              }}
            >
              {reel.duration_seconds}s · 1 minuto
            </span>
          </div>
          <h3
            className="mt-1.5"
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              fontSize: '17px',
              color: SALVAJE_DEEP,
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
            color: SALVAJE_DEEP,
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
          <SubHeading>Guion (≈ 1 minuto)</SubHeading>
          <p
            className="mt-2 whitespace-pre-line rounded-lg p-4"
            style={{
              fontFamily: fontSans,
              fontSize: '14.5px',
              color: '#2A1F1B',
              lineHeight: 1.7,
              background: 'rgba(253, 250, 247, 0.40)',
              backdropFilter: 'blur(12px) saturate(160%)',
              WebkitBackdropFilter: 'blur(12px) saturate(160%)',
              border: '1px solid rgba(255,255,255,0.40)',
            }}
          >
            {reel.script}
          </p>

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
                    backgroundColor: 'rgba(36, 75, 75,0.06)',
                    color: SALVAJE_DEEP,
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

          <div className="mt-5 flex items-center justify-end">
            <button
              type="button"
              onClick={onRegen}
              disabled={busy}
              className="rounded-md px-3 py-2 text-[12px] font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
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

/* ─── Bloque Anuncios Meta (Reels + Posts) ────────────────────────── */

function AdsBlock({
  launchId,
  reelAds,
  postAds,
  onUpdate,
}: {
  launchId: string
  reelAds: ReelAd[]
  postAds: PostAd[]
  onUpdate: (c: CaptacionV2Content) => void
}) {
  const [pending, startTransition] = useTransition()
  const [subTab, setSubTab] = useState<'reels' | 'posts'>('reels')

  if (reelAds.length === 0 && postAds.length === 0) {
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          <SubTab
            label={`Reels (${reelAds.length})`}
            active={subTab === 'reels'}
            onClick={() => setSubTab('reels')}
          />
          <SubTab
            label={`Posts (${postAds.length})`}
            active={subTab === 'posts'}
            onClick={() => setSubTab('posts')}
          />
        </div>
        <button
          type="button"
          onClick={handleRegen}
          disabled={pending}
          className="rounded-md px-3 py-2 text-[12px] font-semibold"
          style={{
            backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
            color: '#FFFFFF',
            opacity: pending ? 0.6 : 1,
          }}
        >
          {pending ? 'Regenerando…' : '↻ Regenerar set completo'}
        </button>
      </div>

      {subTab === 'reels' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {reelAds.map((ad, i) => (
            <ReelAdCard key={i} ad={ad} index={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {postAds.map((ad, i) => (
            <PostAdCard key={i} ad={ad} index={i} />
          ))}
        </div>
      )}
    </div>
  )
}

function SubTab({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-md px-3 py-1.5 text-[12.5px] font-semibold transition-colors"
      style={{
        backgroundColor: active ? SALVAJE_DEEP : 'transparent',
        color: active ? '#FFFFFF' : SALVAJE_DEEP,
        border: active
          ? '1px solid transparent'
          : '1px solid rgba(36, 75, 75,0.12)',
      }}
    >
      {label}
    </button>
  )
}

function ReelAdCard({ ad, index }: { ad: ReelAd; index: number }) {
  return (
    <article
      style={{
        background: 'rgba(253, 250, 247, 0.62)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: '1px solid rgba(255,255,255,0.45)',
        boxShadow: '0 8px 28px -10px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
        borderRadius: '14px',
        padding: '20px',
      }}
    >
      <span
        className="inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.10em]"
        style={{
          backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
          color: '#FFFFFF',
        }}
      >
        Reel ad {index + 1}
      </span>

      <h3
        className="mt-3"
        style={{
          fontFamily: fontSerif,
          fontWeight: 700,
          fontSize: '18px',
          color: SALVAJE_DEEP,
          lineHeight: 1.2,
          letterSpacing: '-0.01em',
        }}
      >
        {ad.headline}
      </h3>

      <SubHeading className="mt-4">Texto del feed</SubHeading>
      <p
        className="mt-1.5 whitespace-pre-line"
        style={{
          fontFamily: fontSans,
          fontSize: '13.5px',
          color: '#2A1F1B',
          lineHeight: 1.6,
        }}
      >
        {ad.primary_text}
      </p>

      <SubHeading className="mt-4">Guion del vídeo (1 minuto)</SubHeading>
      <p
        className="mt-1.5 whitespace-pre-line rounded-lg p-3"
        style={{
          fontFamily: fontSans,
          fontSize: '13px',
          color: '#2A1F1B',
          lineHeight: 1.65,
          background: 'rgba(253, 250, 247, 0.40)',
          backdropFilter: 'blur(12px) saturate(160%)',
          WebkitBackdropFilter: 'blur(12px) saturate(160%)',
          border: '1px solid rgba(255,255,255,0.40)',
        }}
      >
        {ad.script}
      </p>

      <SubHeading className="mt-4">Notas de grabación</SubHeading>
      <p
        className="mt-1.5"
        style={{
          fontSize: '12.5px',
          color: SUBTITLE_GRAY,
          lineHeight: 1.55,
        }}
      >
        {ad.filming_notes}
      </p>

      <div
        className="mt-4 inline-block rounded-md px-3 py-1.5 text-[12px] font-bold"
        style={{ backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)', color: '#FFFFFF' }}
      >
        {ad.cta_text}
      </div>

      <SegmentationBlock seg={ad.segmentation} />
    </article>
  )
}

function PostAdCard({ ad, index }: { ad: PostAd; index: number }) {
  return (
    <article
      style={{
        background: 'rgba(253, 250, 247, 0.62)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: '1px solid rgba(255,255,255,0.45)',
        boxShadow: '0 8px 28px -10px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
        borderRadius: '14px',
        padding: '20px',
      }}
    >
      <span
        className="inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.10em]"
        style={{ backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)', color: '#FFFFFF' }}
      >
        Post ad {index + 1}
      </span>

      <h3
        className="mt-3"
        style={{
          fontFamily: fontSerif,
          fontWeight: 700,
          fontSize: '18px',
          color: SALVAJE_DEEP,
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

      <div
        className="mt-3 inline-block rounded-md px-3 py-1.5 text-[12px] font-bold"
        style={{ backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)', color: '#FFFFFF' }}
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
        <SubHeading>Imagen</SubHeading>
        {ad.image_url && (
          <div
            className="mt-2 overflow-hidden rounded-lg"
            style={{
              border: '1px solid rgba(255,255,255,0.5)',
              boxShadow: '0 4px 18px -6px rgba(36, 75, 75,0.18)',
              aspectRatio: '1 / 1',
            }}
          >
            <img
              src={ad.image_url}
              alt={`Imagen del post ad ${index + 1}`}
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
          {ad.image_brief}
        </p>
      </div>

      <SegmentationBlock seg={ad.segmentation} />
    </article>
  )
}

function SegmentationBlock({ seg }: { seg: PostAd['segmentation'] }) {
  return (
    <div className="mt-3 space-y-1.5 text-[12px]">
      <div>
        <strong style={{ color: SALVAJE_DEEP }}>Edad:</strong>{' '}
        {seg.edad_min}-{seg.edad_max} · {seg.generos.join(', ')}
      </div>
      <div>
        <strong style={{ color: SALVAJE_DEEP }}>Intereses:</strong>{' '}
        <span style={{ color: SUBTITLE_GRAY }}>
          {seg.intereses.join(' · ')}
        </span>
      </div>
      {seg.comportamientos.length > 0 && (
        <div>
          <strong style={{ color: SALVAJE_DEEP }}>Comportamientos:</strong>{' '}
          <span style={{ color: SUBTITLE_GRAY }}>
            {seg.comportamientos.join(' · ')}
          </span>
        </div>
      )}
      {seg.advantage_plus && (
        <div
          className="inline-block rounded px-2 py-0.5 text-[11px] font-bold"
          style={{
            backgroundColor: 'rgba(90, 154, 154,0.12)',
            color: SALVAJE_ROSE,
          }}
        >
          Usa Advantage+ Audience
        </div>
      )}
    </div>
  )
}

/* ─── Bloque Carruseles ───────────────────────────────────────────── */

function CarouselsBlock({
  launchId,
  carousels,
  onUpdate,
}: {
  launchId: string
  carousels: Carousel[]
  onUpdate: (c: CaptacionV2Content) => void
}) {
  const [pending, startTransition] = useTransition()
  const [open, setOpen] = useState<number | null>(0)

  if (carousels.length === 0) {
    return <Empty label="Aún no hay carruseles generados." />
  }

  function handleRegen() {
    startTransition(async () => {
      const res = await regenerateCarousels(launchId)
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
            backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
            color: '#FFFFFF',
            opacity: pending ? 0.6 : 1,
          }}
        >
          {pending ? 'Regenerando…' : '↻ Regenerar carruseles'}
        </button>
      </div>
      {carousels.map((c, i) => (
        <CarouselCard
          key={i}
          carousel={c}
          index={i}
          isOpen={open === i}
          onToggle={() => setOpen(open === i ? null : i)}
        />
      ))}
    </div>
  )
}

function CarouselCard({
  carousel,
  index,
  isOpen,
  onToggle,
}: {
  carousel: Carousel
  index: number
  isOpen: boolean
  onToggle: () => void
}) {
  return (
    <article
      style={{
        background: 'rgba(253, 250, 247, 0.62)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: '1px solid rgba(255,255,255,0.45)',
        boxShadow: '0 8px 28px -10px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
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
            backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
            color: '#FFFFFF',
            fontFamily: fontSerif,
            fontWeight: 700,
            fontSize: '14px',
          }}
        >
          C{index + 1}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.10em]"
              style={{
                backgroundColor: 'rgba(36, 75, 75,0.08)',
                color: SALVAJE_DEEP,
              }}
            >
              {carousel.slides.length} slides
            </span>
          </div>
          <h3
            className="mt-1.5"
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              fontSize: '17px',
              color: SALVAJE_DEEP,
              lineHeight: 1.25,
              letterSpacing: '-0.01em',
            }}
          >
            {carousel.hook.text}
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
            {carousel.topic}
          </p>
        </div>
        <span
          style={{
            color: SALVAJE_DEEP,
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
          <SubHeading>Slides</SubHeading>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {carousel.slides.map((s, i) => (
              <div
                key={i}
                className="rounded-lg p-3"
                style={{
                  background: 'rgba(253, 250, 247, 0.40)',
                  backdropFilter: 'blur(12px) saturate(160%)',
                  WebkitBackdropFilter: 'blur(12px) saturate(160%)',
                  border: '1px solid rgba(255,255,255,0.40)',
                  aspectRatio: '4 / 5',
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em]"
                    style={{
                      backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
                      color: '#FFFFFF',
                    }}
                  >
                    {i + 1}/{carousel.slides.length}
                  </span>
                  <span
                    className="text-[9px] uppercase tracking-[0.08em]"
                    style={{ color: SUBTITLE_GRAY, fontFamily: fontSans }}
                  >
                    {s.role}
                  </span>
                </div>
                <h4
                  className="mt-2"
                  style={{
                    fontFamily: fontSerif,
                    fontWeight: 700,
                    fontSize: '15px',
                    color: SALVAJE_DEEP,
                    lineHeight: 1.2,
                  }}
                >
                  {s.headline}
                </h4>
                {s.body && (
                  <p
                    className="mt-1.5"
                    style={{
                      fontSize: '11.5px',
                      color: '#2A1F1B',
                      lineHeight: 1.5,
                    }}
                  >
                    {s.body}
                  </p>
                )}
                <p
                  className="mt-2 text-[10.5px]"
                  style={{
                    color: SUBTITLE_GRAY,
                    fontStyle: 'italic',
                    lineHeight: 1.45,
                  }}
                >
                  Visual: {s.visual_note}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card title="CTA" body={carousel.cta} />
            <Card title="Caption" body={carousel.caption} mono />
          </div>

          <div className="mt-4">
            <SubHeading>Hashtags</SubHeading>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {carousel.hashtags.map((h) => (
                <span
                  key={h}
                  className="rounded-md px-2 py-0.5 text-[12px]"
                  style={{
                    backgroundColor: 'rgba(36, 75, 75,0.06)',
                    color: SALVAJE_DEEP,
                    fontFamily: fontSans,
                  }}
                >
                  #{h.replace(/^#/, '')}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </article>
  )
}

/* ─── Bloque Calendar (formato grid visual con días alternos) ─────── */

function CalendarBlock({
  launchId,
  calendar,
  reels,
  carousels,
  onUpdate,
}: {
  launchId: string
  calendar: CaptacionV2Content['calendar']
  reels: Reel[]
  carousels: Carousel[]
  onUpdate: (c: CaptacionV2Content) => void
}) {
  const [pending, startTransition] = useTransition()
  const [openKey, setOpenKey] = useState<number | null>(null)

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
    bofu: '#244B4B',
  }

  // Mapa día → entrada del plan + pieza real (el reel o carrusel que se
  // generó para ese día, en el mismo orden de aparición en el calendario).
  type PieceRef =
    | { kind: 'reel'; index: number; reel: Reel | null }
    | { kind: 'carrusel'; index: number; carousel: Carousel | null }
  const byDay = new Map<
    number,
    { entry: (typeof calendar.days)[number]; piece: PieceRef }
  >()
  let reelCursor = 0
  let carouselCursor = 0
  for (const d of calendar.days) {
    let piece: PieceRef
    if (d.format === 'reel') {
      const idx = reelCursor++
      piece = { kind: 'reel', index: idx, reel: reels[idx] ?? null }
    } else {
      const idx = carouselCursor++
      piece = {
        kind: 'carrusel',
        index: idx,
        carousel: carousels[idx] ?? null,
      }
    }
    byDay.set(d.day, { entry: d, piece })
  }

  return (
    <div className="space-y-3">
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"
        style={{
          background: 'rgba(253, 250, 247, 0.62)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.45)',
          boxShadow: '0 8px 28px -10px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
        }}
      >
        <div className="flex flex-wrap items-center gap-4 text-[12px]">
          <span>
            <strong style={{ color: SALVAJE_DEEP }}>{calendar.total_days}</strong>{' '}
            días totales
          </span>
          <span>
            <strong style={{ color: SALVAJE_DEEP }}>{calendar.days.length}</strong>{' '}
            publicaciones (día sí / día no)
          </span>
          <span style={{ color: '#1E7A3B' }}>
            <strong>{calendar.tofu_count}</strong> TOFU
          </span>
          <span style={{ color: '#A65D00' }}>
            <strong>{calendar.mofu_count}</strong> MOFU
          </span>
          <span style={{ color: '#244B4B' }}>
            <strong>{calendar.bofu_count}</strong> BOFU
          </span>
          <span style={{ color: SUBTITLE_GRAY }}>
            <strong>{calendar.reels_count}</strong> reels ·{' '}
            <strong>{calendar.carruseles_count}</strong> carruseles
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-neutral-500">Ventana:</span>
          {[7, 10, 14, 21].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleRegen(n as 7 | 10 | 14 | 21)}
              disabled={pending}
              className="rounded-md px-2.5 py-1 text-[11.5px] font-semibold transition-colors"
              style={{
                backgroundColor:
                  calendar.total_days === n ? SALVAJE_DEEP : '#FFFFFF',
                color: calendar.total_days === n ? '#FFFFFF' : SALVAJE_DEEP,
                border: '1px solid rgba(36, 75, 75,0.12)',
                opacity: pending ? 0.6 : 1,
              }}
            >
              {n}d
            </button>
          ))}
        </div>
      </div>

      {/* Grid visual de calendario: 7 columnas */}
      <div
        className="rounded-xl p-4"
        style={{
          background: 'rgba(253, 250, 247, 0.62)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.45)',
          boxShadow: '0 8px 28px -10px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
        }}
      >
        <div
          className="grid gap-2"
          style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}
        >
          {Array.from({ length: calendar.total_days }, (_, idx) => {
            const dayNum = idx + 1
            const slot = byDay.get(dayNum)
            const entry = slot?.entry
            const isPublishing = !!entry
            const isOpen = openKey === dayNum
            const displayTitle =
              slot?.piece.kind === 'reel'
                ? slot.piece.reel?.hook.text ?? entry?.topic
                : slot?.piece.carousel?.hook.text ?? entry?.topic
            return (
              <button
                key={dayNum}
                type="button"
                onClick={() =>
                  isPublishing ? setOpenKey(isOpen ? null : dayNum) : null
                }
                disabled={!isPublishing}
                className="text-left transition-transform"
                style={{
                  background: isPublishing
                    ? entry?.format === 'carrusel'
                      ? 'linear-gradient(160deg, rgba(90, 154, 154,0.18), rgba(90, 154, 154,0.06))'
                      : 'linear-gradient(160deg, rgba(36, 75, 75,0.16), rgba(36, 75, 75,0.04))'
                    : 'rgba(110,98,88,0.06)',
                  border: isPublishing
                    ? `1.5px solid ${
                        entry?.format === 'carrusel'
                          ? 'rgba(90, 154, 154,0.45)'
                          : 'rgba(36, 75, 75,0.40)'
                      }`
                    : '1px dashed rgba(110,98,88,0.18)',
                  borderRadius: '10px',
                  padding: '10px 8px',
                  minHeight: '108px',
                  cursor: isPublishing ? 'pointer' : 'default',
                  transform: isOpen ? 'scale(1.02)' : 'scale(1)',
                }}
              >
                <div
                  className="flex items-center justify-between"
                  style={{
                    fontFamily: fontSans,
                    fontSize: '11px',
                    fontWeight: 700,
                    color: isPublishing ? SALVAJE_DEEP : SUBTITLE_GRAY,
                  }}
                >
                  <span>Día {dayNum}</span>
                  {isPublishing && entry && (
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[9px]"
                      style={{
                        backgroundColor:
                          funnelColor[entry.funnel_stage] ?? SALVAJE_DEEP,
                        color: '#FFFFFF',
                      }}
                    >
                      {entry.funnel_stage.toUpperCase()}
                    </span>
                  )}
                </div>
                {isPublishing && entry ? (
                  <>
                    <div
                      className="mt-2"
                      style={{
                        fontFamily: fontSerif,
                        fontWeight: 700,
                        fontSize: '11.5px',
                        color: SALVAJE_DEEP,
                        lineHeight: 1.25,
                      }}
                    >
                      {entry.format === 'carrusel' ? '🗂' : '🎬'}{' '}
                      {displayTitle}
                    </div>
                    <div
                      className="mt-1 text-[10px]"
                      style={{ color: SUBTITLE_GRAY, lineHeight: 1.4 }}
                    >
                      {entry.objective}
                    </div>
                  </>
                ) : (
                  <div
                    className="mt-3 text-center text-[10px]"
                    style={{ color: SUBTITLE_GRAY, fontStyle: 'italic' }}
                  >
                    descanso
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Detalle del día abierto — muestra la PIEZA REAL (reel o
          carrusel) generada para ese día, no una sugerencia. */}
      {openKey !== null && byDay.get(openKey) && (
        <div
          className="rounded-xl p-5"
          style={{
            background: 'rgba(253, 250, 247, 0.62)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
            border: '1px solid rgba(255,255,255,0.45)',
            boxShadow: '0 8px 28px -10px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
          }}
        >
          {(() => {
            const slot = byDay.get(openKey)!
            const d = slot.entry
            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    style={{
                      fontFamily: fontSerif,
                      fontWeight: 700,
                      fontSize: '17px',
                      color: SALVAJE_DEEP,
                      letterSpacing: '-0.01em',
                    }}
                  >
                    Día {d.day} ·{' '}
                    {slot.piece.kind === 'reel'
                      ? slot.piece.reel?.hook.text ?? d.topic
                      : slot.piece.carousel?.hook.text ?? d.topic}
                  </h3>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span
                      className="rounded-full px-2 py-0.5 font-bold uppercase tracking-[0.08em]"
                      style={{
                        backgroundColor:
                          funnelColor[d.funnel_stage] ?? SALVAJE_DEEP,
                        color: '#FFFFFF',
                      }}
                    >
                      {d.funnel_stage}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 font-bold uppercase tracking-[0.08em]"
                      style={{
                        backgroundColor: 'rgba(36, 75, 75,0.08)',
                        color: SALVAJE_DEEP,
                      }}
                    >
                      {d.format === 'carrusel'
                        ? `🗂 Carrusel ${slot.piece.kind === 'carrusel' ? slot.piece.index + 1 : ''}`
                        : `🎬 Reel ${slot.piece.kind === 'reel' ? slot.piece.index + 1 : ''}`}
                    </span>
                    <span
                      className="text-[10px]"
                      style={{ color: SUBTITLE_GRAY }}
                    >
                      faltan {d.days_to_event}d al evento
                    </span>
                  </div>
                </div>

                {/* Pieza real: reel → script de 1 min. Carrusel → slides. */}
                {slot.piece.kind === 'reel' && slot.piece.reel && (
                  <CalendarReelDetail reel={slot.piece.reel} />
                )}
                {slot.piece.kind === 'carrusel' && slot.piece.carousel && (
                  <CalendarCarouselDetail carousel={slot.piece.carousel} />
                )}

                {/* Fallback si la pieza aún no se generó */}
                {((slot.piece.kind === 'reel' && !slot.piece.reel) ||
                  (slot.piece.kind === 'carrusel' &&
                    !slot.piece.carousel)) && (
                  <div
                    className="mt-3 rounded-md p-3 text-[12.5px]"
                    style={{
                      color: SUBTITLE_GRAY,
                      backgroundColor: 'rgba(110,98,88,0.08)',
                      border: '1px dashed rgba(110,98,88,0.18)',
                    }}
                  >
                    La pieza concreta de este día aún no se ha generado.
                    Pulsa "Regenerar calendario" arriba para sincronizar
                    los reels y carruseles con el plan.
                  </div>
                )}

                <p
                  className="mt-3 text-[11.5px]"
                  style={{ color: SUBTITLE_GRAY }}
                >
                  Objetivo: <strong>{d.objective}</strong> · Pilar narrativo:{' '}
                  <strong>{d.pillar}</strong>
                </p>
              </>
            )
          })()}
        </div>
      )}
    </div>
  )
}

/** Detalle de un Reel desde la vista del calendario. */
function CalendarReelDetail({ reel }: { reel: Reel }) {
  return (
    <>
      <SubHeading className="mt-4">Guion (≈ 1 minuto)</SubHeading>
      <p
        className="mt-2 whitespace-pre-line rounded-lg p-4"
        style={{
          fontFamily: fontSans,
          fontSize: '14px',
          color: '#2A1F1B',
          lineHeight: 1.7,
          background: 'rgba(253, 250, 247, 0.40)',
          backdropFilter: 'blur(12px) saturate(160%)',
          WebkitBackdropFilter: 'blur(12px) saturate(160%)',
          border: '1px solid rgba(255,255,255,0.40)',
        }}
      >
        {reel.script}
      </p>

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
                backgroundColor: 'rgba(36, 75, 75,0.06)',
                color: SALVAJE_DEEP,
                fontFamily: fontSans,
              }}
            >
              #{h.replace(/^#/, '')}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}

/** Detalle de un Carrusel desde la vista del calendario. */
function CalendarCarouselDetail({ carousel }: { carousel: Carousel }) {
  return (
    <>
      <SubHeading className="mt-4">Slides</SubHeading>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {carousel.slides.map((s, i) => (
          <div
            key={i}
            className="rounded-lg p-3"
            style={{
              background: 'rgba(253, 250, 247, 0.40)',
              backdropFilter: 'blur(12px) saturate(160%)',
              WebkitBackdropFilter: 'blur(12px) saturate(160%)',
              border: '1px solid rgba(255,255,255,0.40)',
              aspectRatio: '4 / 5',
            }}
          >
            <span
              className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em]"
              style={{ backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)', color: '#FFFFFF' }}
            >
              {i + 1}/{carousel.slides.length}
            </span>
            <h4
              className="mt-2"
              style={{
                fontFamily: fontSerif,
                fontWeight: 700,
                fontSize: '15px',
                color: SALVAJE_DEEP,
                lineHeight: 1.2,
              }}
            >
              {s.headline}
            </h4>
            {s.body && (
              <p
                className="mt-1.5"
                style={{
                  fontSize: '11.5px',
                  color: '#2A1F1B',
                  lineHeight: 1.5,
                }}
              >
                {s.body}
              </p>
            )}
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card title="CTA" body={carousel.cta} />
        <Card title="Caption" body={carousel.caption} mono />
      </div>
    </>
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
          boxShadow: '0 8px 28px -10px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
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
              color: SALVAJE_DEEP,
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
              color: SALVAJE_DEEP,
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
            backgroundColor: SALVAJE_DEEP,
              backgroundImage: 'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
              boxShadow: 'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -2px 5px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(199,155,74,0.22), 0 1px 3px rgba(10,10,11,0.22)',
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
              boxShadow: '0 8px 28px -10px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
              borderRadius: '12px',
              padding: '16px',
            }}
          >
            <p
              style={{
                fontFamily: fontSerif,
                fontWeight: 700,
                fontSize: '17px',
                color: SALVAJE_DEEP,
                lineHeight: 1.25,
                letterSpacing: '-0.01em',
              }}
            >
              &ldquo;{h.text}&rdquo;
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
        color: SALVAJE_DEEP,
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
        border: '1px dashed rgba(36, 75, 75,0.15)',
        color: SUBTITLE_GRAY,
        fontSize: '13px',
      }}
    >
      {label}
    </div>
  )
}
