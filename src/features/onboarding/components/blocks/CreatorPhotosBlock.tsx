'use client'

import { useState, useTransition } from 'react'
import {
  uploadCreatorPhoto,
  clearCreatorPhoto,
  type CreatorPhotoSlot,
} from '../../services/uploadCreatorPhoto'

interface Props {
  launchId: string
  initialClose: string | null
  initialMedium: string | null
  initialFull: string | null
  onChange: (slot: CreatorPhotoSlot, url: string | null) => void
  onSkip?: () => void
}

const SLOTS: Array<{
  key: CreatorPhotoSlot
  title: string
  description: string
  icon: string
}> = [
  {
    key: 'close',
    title: 'Foto 1: Primer plano',
    description: 'Rostro claramente visible. Buena iluminación natural.',
    icon: '👤',
  },
  {
    key: 'medium',
    title: 'Foto 2: Medio plano',
    description: 'De cintura para arriba. Postura natural.',
    icon: '🧍',
  },
  {
    key: 'full',
    title: 'Foto 3: Plano general',
    description: 'Cuerpo completo o en contexto (oficina, naturaleza…).',
    icon: '🌍',
  },
]

export function CreatorPhotosBlock({
  launchId,
  initialClose,
  initialMedium,
  initialFull,
  onChange,
  onSkip,
}: Props) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-xl font-bold text-neutral-900">
          Sube tus fotos para personalizar tu lanzamiento
        </h3>
        <p className="mt-1 text-sm text-neutral-600">
          La IA usará estas fotos para generar imágenes tuyas en la landing, emails y slides.
          Necesitamos 3 fotos:
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {SLOTS.map((slot) => (
          <PhotoSlot
            key={slot.key}
            launchId={launchId}
            slot={slot.key}
            title={slot.title}
            description={slot.description}
            icon={slot.icon}
            initialUrl={
              slot.key === 'close' ? initialClose :
              slot.key === 'medium' ? initialMedium :
              initialFull
            }
            onChange={(url) => onChange(slot.key, url)}
          />
        ))}
      </div>

      {onSkip && (
        <div className="text-right">
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-bold text-neutral-500 underline hover:text-salvaje"
          >
            Omitir por ahora →
          </button>
        </div>
      )}
    </div>
  )
}

function PhotoSlot({
  launchId,
  slot,
  title,
  description,
  icon,
  initialUrl,
  onChange,
}: {
  launchId: string
  slot: CreatorPhotoSlot
  title: string
  description: string
  icon: string
  initialUrl: string | null
  onChange: (url: string | null) => void
}) {
  const [url, setUrl] = useState<string | null>(initialUrl)
  const [error, setError] = useState<string | null>(null)
  const [isUp, startUp] = useTransition()
  const [isClear, startClear] = useTransition()

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    const fd = new FormData()
    fd.append('file', file)
    startUp(async () => {
      const res = await uploadCreatorPhoto(launchId, slot, fd)
      if (res.error || !res.url) {
        setError(res.error ?? 'Error subiendo foto')
        return
      }
      setUrl(res.url)
      onChange(res.url)
    })
  }

  function handleClear() {
    startClear(async () => {
      await clearCreatorPhoto(launchId, slot)
      setUrl(null)
      onChange(null)
    })
  }

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
      {url ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={title} className="aspect-[3/4] w-full object-cover" />
          <button
            type="button"
            onClick={handleClear}
            disabled={isClear}
            className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold uppercase text-white hover:bg-status-red"
          >
            ✕ Quitar
          </button>
        </div>
      ) : (
        <label className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center bg-neutral-50 p-4 text-center transition hover:bg-salvaje-faint/40">
          <span className="text-3xl">{icon}</span>
          <span className="mt-2 text-xs font-bold uppercase tracking-wide text-salvaje">
            {isUp ? 'Subiendo…' : 'Subir foto'}
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            disabled={isUp}
            onChange={handleFile}
          />
        </label>
      )}
      <div className="border-t border-neutral-100 p-3">
        <h4 className="text-sm font-bold text-neutral-900">{title}</h4>
        <p className="mt-0.5 text-xs text-neutral-500">{description}</p>
        {error && <p className="mt-1 text-xs text-status-red">{error}</p>}
      </div>
    </div>
  )
}
