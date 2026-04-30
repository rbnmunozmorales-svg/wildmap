'use client'

import { useEffect, useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ColorPicker } from './ColorPicker'
import { FontPicker } from './FontPicker'
import { LogoBlock } from './blocks/LogoBlock'
import { CreatorPhotosBlock } from './blocks/CreatorPhotosBlock'
import { EventoBlock } from './blocks/EventoBlock'
import { SlideTemplateBlock } from './blocks/SlideTemplateBlock'
import {
  finalizarOnboarding,
  type FinalizarOnboardingInput,
} from '../services/finalizarOnboarding'
import { generateProductNames } from '../services/generateNames'
import type { SlideTemplate } from '@/features/slides/types'

interface PrefillData {
  product_tipo?: FinalizarOnboardingInput['product_tipo']
  product_nombre?: string
  product_resultado_prometido?: string
  product_para_quien?: string
  product_que_incluye?: string
  color_primario?: string
  color_secundario?: string
  logo_url?: string | null
  creator_photo_close_url?: string | null
  creator_photo_medium_url?: string | null
  creator_photo_full_url?: string | null
  event_name?: string
  event_promise?: string
  event_date?: string | null
  event_time?: string | null
  event_duration_days?: number
  event_modality?: 'presencial' | 'online' | 'hibrido'
  event_seats?: number | null
  cart_open_days?: number
  price_final?: number | null
  price_early_bird?: number | null
  slide_template?: SlideTemplate
  /** V6 (2026-04-30) — id del nuevo sistema de temas visuales. */
  theme_id?: import('@/features/slides/themes').ThemeId
  tono?: FinalizarOnboardingInput['tono']
  tipografia?: string
  /** Pre-filled desde la propuesta del Soñador (solo lectura visual). */
  nicho?: string
}

interface Props {
  launchId: string
  prefill?: PrefillData
}

const TIPOS_PRODUCTO = [
  {
    key: 'formacion_curso',
    label: 'Curso · formación',
    icon: '🎓',
    description: 'Contenido grabado en módulos que el alumno consume a su ritmo',
  },
  {
    key: 'masterclass_taller',
    label: 'Masterclass · taller',
    icon: '🎯',
    description: 'Sesión en directo de 1 a 3 horas con contenido concentrado',
  },
  {
    key: 'membresia_suscripcion',
    label: 'Membresía',
    icon: '🔁',
    description: 'Acceso recurrente con pago mensual o anual, contenido continuo',
  },
  {
    key: 'mentoria_consultoria',
    label: 'Mentoría · consultoría',
    icon: '🧭',
    description: 'Acompañamiento personalizado 1:1 o en grupo con sesiones en directo',
  },
  {
    key: 'descargable',
    label: 'Descargable',
    icon: '📦',
    description: 'Ebook, plantillas, recursos o herramientas en PDF o formato digital',
  },
  {
    key: 'programa_resultados',
    label: 'Programa de resultados',
    icon: '🚀',
    description: 'Proceso intensivo con promesa de resultado concreto y seguimiento',
  },
  {
    key: 'comunidad_privada',
    label: 'Comunidad',
    icon: '🤝',
    description: 'Espacio privado con interacción entre miembros y contenido exclusivo',
  },
] as const

const TONOS = [
  { key: 'cercano_divertido', label: 'Cercano y divertido' },
  { key: 'profesional_directo', label: 'Profesional y directo' },
  { key: 'inspirador_motivador', label: 'Inspirador y motivador' },
  { key: 'mistico', label: 'Místico y profundo' },
  { key: 'agresivo', label: 'Agresivo y directo' },
] as const

export function OnboardingFinalizarForm({ launchId, prefill = {} }: Props) {
  const [step, setStep] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, startSubmit] = useTransition()

  // Estado del formulario
  const [productTipo, setProductTipo] = useState<FinalizarOnboardingInput['product_tipo']>(
    prefill.product_tipo ?? 'formacion_curso'
  )
  const [productNombre, setProductNombre] = useState(prefill.product_nombre ?? '')
  const [productResultado, setProductResultado] = useState(prefill.product_resultado_prometido ?? '')
  const [productParaQuien, setProductParaQuien] = useState(prefill.product_para_quien ?? '')
  const [productQueIncluye, setProductQueIncluye] = useState(prefill.product_que_incluye ?? '')

  const [colorPrimario, setColorPrimario] = useState(prefill.color_primario ?? '#7A1F2B')
  const [colorSecundario, setColorSecundario] = useState(prefill.color_secundario ?? '#F1E8DC')

  const [logoUrl, setLogoUrl] = useState<string | null>(prefill.logo_url ?? null)
  const [photoClose, setPhotoClose] = useState<string | null>(prefill.creator_photo_close_url ?? null)
  const [photoMedium, setPhotoMedium] = useState<string | null>(prefill.creator_photo_medium_url ?? null)
  const [photoFull, setPhotoFull] = useState<string | null>(prefill.creator_photo_full_url ?? null)

  const [evento, setEvento] = useState({
    event_name: prefill.event_name ?? '',
    event_promise: prefill.event_promise ?? '',
    event_date: prefill.event_date ?? null,
    event_time: prefill.event_time ?? null,
    event_duration_days: prefill.event_duration_days ?? 3,
    event_modality: prefill.event_modality ?? 'online',
    event_seats: prefill.event_seats ?? null,
    cart_open_days: prefill.cart_open_days ?? 5,
    price_final: prefill.price_final ?? null,
    price_early_bird: prefill.price_early_bird ?? null,
  })

  const [slideTemplate, setSlideTemplate] = useState<SlideTemplate | null>(
    prefill.slide_template ?? 'minimalist_light'
  )
  /**
   * V6 — Tema visual del nuevo sistema (Elegante Cálido, Dark Luxury, etc.).
   * Convive con `slideTemplate` legacy: en step 3 el renderer preferirá
   * theme_id cuando esté presente. Si el usuario no elige, default
   * 'natural_sereno' (tema cremoso elegante — buena base universal).
   */
  const [themeId, setThemeId] = useState<
    import('@/features/slides/themes').ThemeId
  >(prefill.theme_id ?? 'natural_sereno')

  const [tono, setTono] = useState<FinalizarOnboardingInput['tono']>(
    prefill.tono ?? 'cercano_divertido'
  )
  const [tipografia, setTipografia] = useState<string>(prefill.tipografia ?? 'Inter')

  // ─── Validación por bloque ─────────────────────────────────────────────
  const blocks = [
    {
      key: 'producto',
      title: 'Tu producto',
      subtitle: 'Qué vendes y a quién',
      valid:
        productNombre.trim().length >= 2 &&
        productResultado.trim().length >= 10 &&
        productParaQuien.trim().length >= 10 &&
        productQueIncluye.trim().length >= 10,
    },
    {
      key: 'colores',
      title: 'Identidad de marca · colores',
      subtitle: 'Tu paleta principal',
      valid: /^#[0-9A-Fa-f]{6}$/.test(colorPrimario) && /^#[0-9A-Fa-f]{6}$/.test(colorSecundario),
    },
    { key: 'logo', title: 'Logo', subtitle: 'Sube el tuyo o genera con IA', valid: true },
    {
      key: 'tipografia',
      title: 'Tipografía',
      subtitle: 'Pareja de fuentes para landing, emails y slides',
      valid: !!tipografia && tipografia.trim().length > 0,
    },
    { key: 'fotos', title: 'Fotos del creador', subtitle: 'Opcional', valid: true },
    {
      key: 'evento',
      title: 'Información del evento',
      subtitle: 'Fecha, formato y precios',
      valid: evento.event_name.trim().length >= 2 && evento.event_promise.trim().length >= 10,
    },
    {
      key: 'slides',
      title: 'Estilo visual de slides',
      subtitle: 'Plantilla del deck',
      valid: !!slideTemplate,
    },
    { key: 'tono', title: 'Tono y estilo', subtitle: 'Cómo te comunicas', valid: !!tono },
  ]

  const totalSteps = blocks.length
  const canAdvance = blocks[step].valid
  const isLast = step === totalSteps - 1

  function next() {
    if (!canAdvance) return
    setError(null)
    if (isLast) {
      submit()
      return
    }
    setStep((s) => Math.min(s + 1, totalSteps - 1))
  }

  function back() {
    setError(null)
    setStep((s) => Math.max(s - 1, 0))
  }

  function submit() {
    if (!slideTemplate) {
      setError('Debes elegir una plantilla de slides')
      return
    }
    startSubmit(async () => {
      try {
        await finalizarOnboarding(launchId, {
          product_tipo: productTipo,
          product_nombre: productNombre,
          product_resultado_prometido: productResultado,
          product_para_quien: productParaQuien,
          product_que_incluye: productQueIncluye,
          color_primario: colorPrimario,
          color_secundario: colorSecundario,
          logo_url: logoUrl,
          creator_photo_close_url: photoClose,
          creator_photo_medium_url: photoMedium,
          creator_photo_full_url: photoFull,
          event_name: evento.event_name,
          event_promise: evento.event_promise,
          event_date: evento.event_date,
          event_time: evento.event_time,
          event_duration_days: evento.event_duration_days,
          event_modality: evento.event_modality,
          event_seats: evento.event_seats,
          cart_open_days: evento.cart_open_days,
          price_final: evento.price_final,
          price_early_bird: evento.price_early_bird,
          slide_template: slideTemplate,
          theme_id: themeId,
          tono,
          tipografia,
        })
      } catch (e) {
        if (e instanceof Error && e.message === 'NEXT_REDIRECT') return
        setError(e instanceof Error ? e.message : 'Error guardando')
      }
    })
  }

  const progress = ((step + 1) / totalSteps) * 100
  const currentBlock = blocks[step]

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-500">
          <span>{currentBlock.title} · Paso {step + 1} de {totalSteps}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
          <motion.div
            className="h-full bg-garnet"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentBlock.key}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.25 }}
          className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-soft sm:p-8"
        >
          {currentBlock.key === 'producto' && (
            <ProductoBlock
              tipo={productTipo}
              nombre={productNombre}
              resultado={productResultado}
              paraQuien={productParaQuien}
              queIncluye={productQueIncluye}
              onTipo={setProductTipo}
              onNombre={setProductNombre}
              onResultado={setProductResultado}
              onParaQuien={setProductParaQuien}
              onQueIncluye={setProductQueIncluye}
            />
          )}

          {currentBlock.key === 'colores' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-xl font-bold text-neutral-900">
                  Tu identidad de marca · colores
                </h3>
                <p className="mt-1 text-sm text-neutral-600">
                  Estos colores se usarán en tu landing, emails, slides y firma.
                </p>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-700">
                    Color primario
                  </label>
                  <ColorPicker value={colorPrimario} onChange={setColorPrimario} />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-700">
                    Color secundario
                  </label>
                  <ColorPicker value={colorSecundario} onChange={setColorSecundario} />
                </div>
              </div>
            </div>
          )}

          {currentBlock.key === 'logo' && (
            <LogoBlock
              launchId={launchId}
              productName={productNombre || 'Mi marca'}
              nicho={prefill.nicho ?? productParaQuien ?? ''}
              primaryColor={colorPrimario}
              secondaryColor={colorSecundario}
              tone={tono}
              resultadoPrometido={productResultado}
              initialLogoUrl={logoUrl}
              onChange={setLogoUrl}
            />
          )}

          {currentBlock.key === 'tipografia' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-xl font-bold text-neutral-900">
                  Tipografía de tu marca
                </h3>
                <p className="mt-1 text-sm text-neutral-600">
                  Se aplicará en tu landing, emails y slides del evento. Busca por
                  nombre o filtra por categoría.
                </p>
              </div>
              <FontPicker value={tipografia} onChange={setTipografia} />
              {/* Preview en vivo con los colores ya elegidos */}
              <div
                className="overflow-hidden rounded-lg border-2 border-neutral-200"
                style={{ fontFamily: `'${tipografia}', sans-serif` }}
              >
                <div
                  className="px-6 py-8 text-center"
                  style={{ background: colorPrimario, color: 'white' }}
                >
                  <div className="text-[11px] uppercase tracking-wider opacity-70">
                    · Preview ·
                  </div>
                  <div className="mt-2 text-2xl font-bold">
                    {productNombre || 'Tu marca'}
                  </div>
                  <button
                    type="button"
                    className="mt-4 rounded-md px-6 py-2 text-sm font-bold"
                    style={{ background: colorSecundario, color: colorPrimario }}
                  >
                    Reserva tu plaza
                  </button>
                </div>
                <div className="bg-white px-6 py-4 text-[12px] text-neutral-700">
                  Así se verá tu <strong>landing</strong>, los <strong>emails</strong> y
                  las <strong>slides del evento</strong> con la tipografía elegida.
                </div>
              </div>
            </div>
          )}

          {currentBlock.key === 'fotos' && (
            <CreatorPhotosBlock
              launchId={launchId}
              initialClose={photoClose}
              initialMedium={photoMedium}
              initialFull={photoFull}
              onChange={(slot, url) => {
                if (slot === 'close') setPhotoClose(url)
                if (slot === 'medium') setPhotoMedium(url)
                if (slot === 'full') setPhotoFull(url)
              }}
              onSkip={() => next()}
            />
          )}

          {currentBlock.key === 'evento' && (
            <EventoBlock value={evento} onChange={setEvento} />
          )}

          {currentBlock.key === 'slides' && (
            <SlideTemplateBlock
              value={themeId}
              onChange={setThemeId}
              brandPrimary={colorPrimario}
              brandSecondary={colorSecundario}
            />
          )}

          {currentBlock.key === 'tono' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold text-neutral-900">
                  Tono y estilo de comunicación
                </h3>
                <p className="mt-1 text-sm text-neutral-600">
                  Cómo te diriges a tu audiencia. Se aplicará en todos los textos generados.
                </p>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {TONOS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTono(t.key)}
                    className={`rounded-lg border-2 px-4 py-3 text-left transition ${
                      tono === t.key
                        ? 'border-garnet bg-garnet-faint/30 ring-2 ring-garnet/20'
                        : 'border-neutral-200 bg-white hover:border-garnet/40'
                    }`}
                  >
                    <div className="text-sm font-bold text-neutral-900">{t.label}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {error && (
        <div className="mt-4 rounded-lg border border-status-red bg-status-red-bg p-3 text-sm text-status-red">
          {error}
        </div>
      )}

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={back}
          disabled={step === 0 || isSubmitting}
          className="text-sm font-bold text-neutral-500 underline-offset-2 hover:text-garnet hover:underline disabled:cursor-not-allowed disabled:text-neutral-300 disabled:no-underline"
        >
          ← Atrás
        </button>
        <button
          type="button"
          onClick={next}
          disabled={!canAdvance || isSubmitting}
          className="rounded-full bg-garnet-deep px-8 py-3 text-sm font-bold text-cream shadow-md transition hover:bg-garnet-mid disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500"
        >
          {isSubmitting
            ? 'Guardando…'
            : isLast
              ? '✦ Finalizar y construir lanzamiento'
              : 'Continuar →'}
        </button>
      </div>
    </div>
  )
}

function ProductoBlock({
  tipo,
  nombre,
  resultado,
  paraQuien,
  queIncluye,
  onTipo,
  onNombre,
  onResultado,
  onParaQuien,
  onQueIncluye,
}: {
  tipo: FinalizarOnboardingInput['product_tipo']
  nombre: string
  resultado: string
  paraQuien: string
  queIncluye: string
  onTipo: (t: FinalizarOnboardingInput['product_tipo']) => void
  onNombre: (s: string) => void
  onResultado: (s: string) => void
  onParaQuien: (s: string) => void
  onQueIncluye: (s: string) => void
}) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-display text-xl font-bold text-neutral-900">
          ¿Qué vendes en tu lanzamiento?
        </h3>
        <p className="mt-1 text-sm text-neutral-600">
          Define el producto que se compra al final del evento.
        </p>
      </div>

      <div>
        <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-700">
          Tipo de producto *
        </label>
        <div className="grid gap-2 sm:grid-cols-2">
          {TIPOS_PRODUCTO.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => onTipo(t.key)}
              className={`flex items-start gap-3 rounded-lg border-2 px-3 py-3 text-left transition ${
                tipo === t.key
                  ? 'border-garnet bg-garnet-faint/30'
                  : 'border-neutral-200 bg-white hover:border-garnet/40'
              }`}
            >
              <span className="mt-0.5 text-lg">{t.icon}</span>
              <span className="flex-1">
                <span className="block text-sm font-bold text-neutral-900">{t.label}</span>
                <span className="mt-0.5 block text-xs leading-snug text-neutral-500">
                  {t.description}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <NombreProductoField
        nombre={nombre}
        onNombre={onNombre}
        productType={tipo}
        resultadoPrometido={resultado}
        paraQuien={paraQuien}
      />

      <Field label="Resultado prometido *" hint="¿Qué consigue tu cliente al terminar? Sé concreto.">
        <textarea
          rows={2}
          value={resultado}
          onChange={(e) => onResultado(e.target.value)}
          placeholder="Ej. Tu mensaje de marca clarísimo y tu primera oferta validada en 21 días."
          className="block w-full resize-none rounded-lg border border-neutral-300 px-3 py-2 text-sm shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
        />
      </Field>

      <Field label="Para quién es *" hint="Describe a tu cliente ideal en una frase.">
        <textarea
          rows={2}
          value={paraQuien}
          onChange={(e) => onParaQuien(e.target.value)}
          placeholder="Ej. Mujeres entre 35 y 50 que dejaron su carrera corporativa y quieren reinventarse pero no saben por dónde empezar."
          className="block w-full resize-none rounded-lg border border-neutral-300 px-3 py-2 text-sm shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
        />
      </Field>

      <Field label="Qué incluye *" hint="Sesiones, módulos, materiales, soporte…">
        <textarea
          rows={3}
          value={queIncluye}
          onChange={(e) => onQueIncluye(e.target.value)}
          placeholder="Ej. 8 sesiones live · 4 módulos grabados · grupo de WhatsApp privado · plantillas + auditoría 1:1."
          className="block w-full resize-none rounded-lg border border-neutral-300 px-3 py-2 text-sm shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
        />
      </Field>
    </div>
  )
}

/**
 * Campo "Nombre del producto" con asistente IA:
 *  · Botón "✦ Generar nombre corto con IA" SIEMPRE visible (proactivo)
 *  · Debounce 800ms detecta >3 palabras → CTA pasa a destacarse y reemplaza
 *    el aviso de texto que había antes
 *  · Click → 3 propuestas como chips clicables
 *  · "Generar otras 3" hasta 3 intentos máximo
 *  · Click chip → setea el nombre y oculta los chips
 */
function NombreProductoField({
  nombre,
  onNombre,
  productType,
  resultadoPrometido,
  paraQuien,
}: {
  nombre: string
  onNombre: (s: string) => void
  productType: FinalizarOnboardingInput['product_tipo']
  resultadoPrometido: string
  paraQuien: string
}) {
  const [debouncedNombre, setDebouncedNombre] = useState(nombre)
  const [propuestas, setPropuestas] = useState<string[]>([])
  const [intentos, setIntentos] = useState(0)
  const [isLoading, startLoading] = useTransition()
  const [error, setError] = useState<string | null>(null)

  // Debounce 800ms desde el último cambio de input para evaluar el largo
  useEffect(() => {
    const t = setTimeout(() => setDebouncedNombre(nombre), 800)
    return () => clearTimeout(t)
  }, [nombre])

  const debouncedWords =
    debouncedNombre.trim() === '' ? 0 : debouncedNombre.trim().split(/\s+/).length
  const isTooLong = debouncedWords > 3
  const MAX_INTENTOS = 3

  function handleGenerate() {
    if (intentos >= MAX_INTENTOS) return
    setError(null)
    startLoading(async () => {
      const res = await generateProductNames({
        rawName: nombre,
        productType,
        resultadoPrometido,
        paraQuien,
      })
      if (res.error || res.names.length === 0) {
        setError(res.error ?? 'No se pudieron generar nombres')
        return
      }
      setPropuestas(res.names)
      setIntentos((n) => n + 1)
    })
  }

  function handlePick(name: string) {
    onNombre(name)
    setDebouncedNombre(name)
    setPropuestas([])
    setError(null)
  }

  return (
    <label className="block">
      <div className="mb-1 text-xs font-bold uppercase tracking-wider text-neutral-700">
        Nombre del producto *
      </div>
      <p className="mb-1 text-xs text-neutral-500">
        Máximo 3 palabras. Corto y memorable.
      </p>
      <input
        type="text"
        required
        value={nombre}
        onChange={(e) => onNombre(e.target.value)}
        placeholder="ej: Diosas, Automatube, Método Salvaje"
        className={`block w-full rounded-lg border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 ${
          isTooLong
            ? 'border-status-orange focus:border-status-orange focus:ring-status-orange'
            : 'border-neutral-300 focus:border-garnet focus:ring-garnet'
        }`}
      />

      {/* CTA IA — siempre visible, se enfatiza si hay >3 palabras */}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={isLoading || intentos >= MAX_INTENTOS}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            isTooLong
              ? 'bg-garnet-deep text-cream shadow hover:bg-garnet-mid'
              : 'border border-garnet/40 bg-white text-garnet hover:bg-garnet-faint'
          }`}
        >
          <span>✦</span>
          <span>{isLoading ? 'Generando…' : 'Generar nombre corto con IA'}</span>
        </button>
        {isTooLong && (
          <span className="text-xs text-status-orange">
            llevas {debouncedWords} palabras
          </span>
        )}
      </div>

      {/* Chips de propuestas */}
      {propuestas.length > 0 && (
        <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
            Propuestas IA · click para usar
          </div>
          <div className="flex flex-wrap gap-2">
            {propuestas.map((p, i) => (
              <button
                key={`${intentos}-${i}-${p}`}
                type="button"
                onClick={() => handlePick(p)}
                className="rounded-full border-2 border-garnet/40 bg-white px-3 py-1.5 text-sm font-bold text-garnet-deep transition hover:border-garnet hover:bg-garnet-faint"
              >
                {p}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-500">
            <span>Intento {intentos}/{MAX_INTENTOS}</span>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isLoading || intentos >= MAX_INTENTOS}
              className="font-bold text-garnet hover:underline disabled:cursor-not-allowed disabled:text-neutral-400 disabled:no-underline"
            >
              {intentos >= MAX_INTENTOS ? 'Sin más intentos' : '↻ Generar otras 3'}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-1 text-xs text-status-red">{error}</p>
      )}
    </label>
  )
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <div className="mb-1 text-xs font-bold uppercase tracking-wider text-neutral-700">
        {label}
      </div>
      {hint && <p className="mb-1 text-xs text-neutral-500">{hint}</p>}
      {children}
    </label>
  )
}
