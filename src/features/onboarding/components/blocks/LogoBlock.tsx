'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { saveLogoSvg, uploadManualLogo } from '../../services/generateLogos'
import { generateTaglines } from '../../services/generateNames'
import {
  buildLogoVariants,
  svgToDataUrl,
  type LogoVariant,
} from '../../services/logoGenerator'

interface Props {
  launchId: string
  productName: string
  nicho: string
  primaryColor: string
  secondaryColor: string
  tone: string
  /** Opcional — si está, se usa para generar 3 taglines de la variante 1. */
  resultadoPrometido?: string
  initialLogoUrl: string | null
  onChange: (url: string | null) => void
}

export function LogoBlock({
  launchId,
  productName,
  nicho,
  primaryColor,
  secondaryColor,
  tone,
  resultadoPrometido,
  initialLogoUrl,
  onChange,
}: Props) {
  const [logoUrl, setLogoUrl] = useState<string | null>(initialLogoUrl)
  const [error, setError] = useState<string | null>(null)
  const [taglineIdx, setTaglineIdx] = useState(0)
  const [taglines, setTaglines] = useState<string[]>([])
  const [isUp, startUp] = useTransition()
  const [isSaving, startSave] = useTransition()
  const [isTagLoading, startTagLoading] = useTransition()

  // Generar las 3 variantes SVG cada vez que cambian inputs relevantes.
  const variants = useMemo<LogoVariant[]>(() => {
    if (!productName.trim()) return []
    return buildLogoVariants({
      productName: productName.trim(),
      primaryColor,
      secondaryColor,
      tagline: taglines[taglineIdx],
    })
  }, [productName, primaryColor, secondaryColor, taglines, taglineIdx])

  // Pedir taglines a la IA en cuanto haya nombre + color (una sola vez por nombre).
  useEffect(() => {
    if (!productName.trim() || taglines.length > 0) return
    const t = setTimeout(() => {
      startTagLoading(async () => {
        const res = await generateTaglines({
          productName: productName.trim(),
          resultadoPrometido,
          tono: tone,
        })
        if (res.taglines.length > 0) setTaglines(res.taglines)
      })
    }, 600) // pequeño debounce para no llamar mientras teclea
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productName])

  function clear() {
    setLogoUrl(null)
    onChange(null)
  }

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    const fd = new FormData()
    fd.append('file', file)
    startUp(async () => {
      const res = await uploadManualLogo(launchId, fd)
      if (res.error || !res.url) {
        setError(res.error ?? 'Error subiendo logo')
        return
      }
      setLogoUrl(res.url)
      onChange(res.url)
    })
  }

  function handlePickVariant(v: LogoVariant) {
    setError(null)
    startSave(async () => {
      const res = await saveLogoSvg(launchId, v.svg)
      if (res.error || !res.url) {
        setError(res.error ?? 'No se pudo guardar el logo')
        return
      }
      setLogoUrl(res.url)
      onChange(res.url)
    })
  }

  const noName = !productName.trim()

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl font-bold text-neutral-900">¿Tienes logo?</h3>
        {logoUrl && (
          <button
            type="button"
            onClick={clear}
            className="text-xs font-bold text-status-red hover:underline"
          >
            Quitar logo
          </button>
        )}
      </div>

      {logoUrl && (
        <div className="flex items-center gap-4 rounded-xl border border-neutral-200 bg-white p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl}
            alt="Logo"
            className="h-24 w-24 rounded border border-neutral-100 bg-neutral-50 object-contain p-2"
          />
          <div className="flex-1">
            <div className="text-xs font-bold uppercase tracking-wider text-status-green">
              ✓ Logo configurado
            </div>
            <p className="mt-1 text-sm text-neutral-600">
              Cambia con los botones de abajo si quieres.
            </p>
          </div>
        </div>
      )}

      {/* Sección 1: Subir logo manual */}
      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-700">
          Opción A · Subir mi logo
        </div>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-neutral-300 bg-white p-4 transition hover:border-garnet/40">
          <span className="text-2xl">📤</span>
          <div className="flex-1">
            <div className="text-sm font-bold text-neutral-900">Subir archivo</div>
            <div className="text-xs text-neutral-500">PNG, JPG, WEBP o SVG · 10 MB máx.</div>
          </div>
          <span className="text-xs font-bold text-garnet">
            {isUp ? 'Subiendo…' : 'Elegir archivo'}
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            disabled={isUp}
            onChange={handleUpload}
          />
        </label>
      </div>

      {/* Sección 2: Plantillas tipográficas */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-700">
            Opción B · Plantilla tipográfica
          </span>
          {taglines.length > 1 && (
            <button
              type="button"
              onClick={() => setTaglineIdx((i) => (i + 1) % taglines.length)}
              className="text-[11px] font-bold text-garnet hover:underline"
              disabled={isTagLoading}
            >
              ↻ Otro tagline
            </button>
          )}
        </div>
        {noName ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-4 text-center text-xs text-neutral-500">
            Escribe primero el nombre del producto para previsualizar las plantillas.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {variants.map((v) => (
              <button
                key={v.key}
                type="button"
                onClick={() => handlePickVariant(v)}
                disabled={isSaving}
                className="group relative rounded-xl border-2 border-neutral-200 bg-white p-3 transition hover:border-garnet/60 disabled:opacity-50"
              >
                <div
                  className="aspect-[3/2] w-full overflow-hidden rounded-md border border-neutral-100"
                  // SVG se inserta directamente — son strings construidos a mano
                  // por logoGenerator.ts (sin user-input crudo, los textos se
                  // pasan por escapeXml). Seguro.
                  dangerouslySetInnerHTML={{ __html: v.svg }}
                />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-neutral-700">
                    {v.label}
                  </span>
                  <span className="text-[11px] font-bold text-garnet group-hover:underline">
                    Elegir
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
        {isTagLoading && (
          <div className="mt-1 text-[11px] text-neutral-500">
            ✦ Generando taglines con IA…
          </div>
        )}
      </div>

      {error && (
        <div className="rounded border border-status-red bg-status-red-bg p-3 text-sm text-status-red">
          {error}
        </div>
      )}

      {/* Hint visual: dataURL queda disponible si luego queremos descargar */}
      {variants.length > 0 && false && (
        // (placeholder por si añadimos un "ver más grande" — variants[i] tiene svg)
        <a href={svgToDataUrl(variants[0].svg)}>preview</a>
      )}
    </div>
  )
}
