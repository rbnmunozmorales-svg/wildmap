'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { regenerateAvatarBlock } from '../services/avatarService'
import type { ClienteIdeal } from '../prompts'

interface Props {
  launchId: string
  data: ClienteIdeal | null
}

/**
 * Cliente ideal — header oscuro salvaje-deep con identidad (Laura) y body claro
 * con 6 columnas de bullets (Dolores · Objeciones · Miedos · Sueños · Dónde
 * está · Palabras que usa), mismo lenguaje visual que TuAutoridadCard.
 */
export function ClienteIdealCard({ launchId, data }: Props) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)

  function regenerate() {
    setError(null)
    startTransition(async () => {
      const res = await regenerateAvatarBlock(launchId, 'cliente_ideal')
      if (!res.success) {
        setError(res.error ?? 'Error al regenerar')
        return
      }
      // Se refresca en sitio, sin recargar la página entera. Una
      // recarga apaga y vuelve a encender la pantalla, se lleva por
      // delante el sitio donde estabas y tarda el doble.
      router.refresh()
    })
  }

  if (!data) {
    return (
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">1</span>
            <span className="block-name">Cliente ideal</span>
          </div>
          <span className="block-pill">Pendiente</span>
        </header>
        <div className="block-body">
          <p className="text-[13px] italic text-neutral-500">
            Aún no generado. Pulsa <span className="font-bold text-salvaje-deep">✦ Regenerar con IA</span> abajo.
          </p>
        </div>
        <footer className="block-foot">
          <button
            type="button"
            onClick={regenerate}
            disabled={isPending}
            className="act-btn act-btn-ai"
          >
            {isPending ? 'Generando…' : '✦ Regenerar con IA'}
          </button>
        </footer>
      </article>
    )
  }

  const initial = (data.nombre_ficticio || '?').charAt(0).toUpperCase()

  return (
    <article className="overflow-hidden rounded-[14px] border border-neutral-200 bg-cream shadow-[0_1px_3px_rgba(36, 75, 75,0.04)]">
      {/* Identidad — bloque oscuro salvaje-deep */}
      <div className="flex items-start gap-4 bg-salvaje-deep px-6 pt-6 pb-5">
        <div
          className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full border-2 text-[22px] font-black"
          style={{
            background: 'rgba(253,250,247,0.18)',
            borderColor: 'rgba(253,250,247,0.45)',
            color: '#FDFAF7',
          }}
        >
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div
                className="text-[10px] font-bold uppercase tracking-[0.14em]"
                style={{ color: '#C5DCDC' }}
              >
                Cliente ideal — una persona concreta
              </div>
              <div
                className="mt-1 text-[20px] font-black"
                style={{ color: '#FDFAF7' }}
              >
                {data.nombre_ficticio}
              </div>
            </div>
            <button
              type="button"
              onClick={regenerate}
              disabled={isPending}
              className="flex-shrink-0 rounded-md border px-3 py-1.5 text-[11px] font-bold transition-colors disabled:opacity-50"
              style={{
                background: 'rgba(253,250,247,0.14)',
                borderColor: 'rgba(253,250,247,0.40)',
                color: '#FDFAF7',
              }}
            >
              {isPending ? 'Generando…' : '✦ Regenerar'}
            </button>
          </div>
          <p
            className="mt-2 max-w-2xl text-[13.5px] leading-[1.65]"
            style={{ color: '#FDFAF7' }}
          >
            {data.contexto}
          </p>
        </div>
      </div>

      {/* Body claro — 6 columnas estilo TuAutoridad */}
      <div className="grid grid-cols-1 gap-x-8 gap-y-6 bg-cream px-6 py-7 sm:grid-cols-2">
        <BulletColumn label="Dolores" tone="red" items={data.dolores} />
        <BulletColumn label="Objeciones" tone="orange" items={data.objeciones} />
        <BulletColumn label="Miedos" tone="orange" items={data.miedos} />
        <BulletColumn label="Sueños" tone="green" items={data.sueños} />
        <BulletColumn label="Dónde está" tone="blue" items={data.dónde_está} />
        <BulletColumn label="Palabras que usa" tone="salvaje" items={data.palabras_que_usa} />
      </div>

      {error && (
        <div className="border-t border-neutral-200 bg-status-red-bg px-6 py-2 text-[12px] text-status-red">
          {error}
        </div>
      )}
    </article>
  )
}

type Tone = 'red' | 'orange' | 'green' | 'blue' | 'salvaje'

function BulletColumn({
  label,
  tone,
  items,
}: {
  label: string
  tone: Tone
  items: string[]
}) {
  const headerCls = {
    red: 'text-status-red',
    orange: 'text-status-orange',
    green: 'text-status-green',
    blue: 'text-status-blue',
    salvaje: 'text-salvaje-deep',
  }[tone]
  const dotCls = {
    red: 'bg-status-red',
    orange: 'bg-status-orange',
    green: 'bg-status-green',
    blue: 'bg-status-blue',
    salvaje: 'bg-salvaje-deep',
  }[tone]

  return (
    <div>
      <div
        className={`mb-2.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-upper ${headerCls}`}
      >
        <span className={`block h-1.5 w-1.5 rounded-full ${dotCls}`} />
        {label}
      </div>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li
            key={i}
            className="flex items-start gap-2 text-[13px] leading-[1.55] text-neutral-900"
          >
            <span className="mt-1.5 block h-1 w-1 flex-shrink-0 rounded-full bg-neutral-300" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
