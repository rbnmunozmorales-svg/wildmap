'use client'

import { useState, useTransition } from 'react'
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
import { MicButton } from './MicButton'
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

// V6 (2026-05-02): 4 tipos. La descripción de Formación cambia para
// reflejar que es un PROGRAMA COMPLETO (academia + sesiones en directo
// + acompañamiento). Curso grabado se separa como tipo propio: solo
// contenido grabado a ritmo del alumno. Lead magnet entra como gancho
// gratuito. Los 4 tipos legacy (masterclass_taller, mentoria_consultoria,
// programa_resultados, comunidad_privada) siguen aceptados por la BD
// pero ya no son elegibles desde la UI — el page.tsx los remapea.
const TIPOS_PRODUCTO = [
  {
    key: 'formacion_curso',
    label: 'Formación',
    icon: '🎓',
    description:
      'Programa completo con academia, sesiones en directo y acompañamiento.',
  },
  {
    key: 'membresia_suscripcion',
    label: 'Membresía',
    icon: '♻️',
    description:
      'Acceso recurrente con contenido continuo y comunidad privada.',
  },
  {
    key: 'curso_grabado',
    label: 'Curso grabado',
    icon: '🎬',
    description:
      'Contenido grabado en módulos que el alumno consume a su ritmo.',
  },
  {
    key: 'lead_magnet',
    label: 'Lead magnet',
    icon: '🧲',
    description:
      'Recurso gratuito de alto valor para atraer a tu cliente ideal.',
  },
] as const

const QUE_INCLUYE_CHIPS = [
  'Módulos grabados',
  'Sesiones en directo',
  'Comunidad privada',
  'Plantillas',
  'Acompañamiento semanal',
  'Casos prácticos',
  'Soporte por chat',
  'Certificado',
] as const

/**
 * Parsea un texto libre y extrae qué chips conocidos contiene + el resto.
 * Permite pre-rellenar desde la propuesta del Soñador (que_vende texto
 * libre coma-separado) sin perder información: lo que matchea va a chips,
 * el resto se queda en el textarea de extras.
 */
function splitQueIncluye(raw: string): {
  chips: string[]
  extra: string
} {
  if (!raw) return { chips: [], extra: '' }
  const parts = raw
    .split(/[·,]\s*/)
    .map((p) => p.trim())
    .filter(Boolean)
  const chipsLower = QUE_INCLUYE_CHIPS.map((c) => c.toLowerCase())
  const matched: string[] = []
  const rest: string[] = []
  for (const part of parts) {
    const idx = chipsLower.indexOf(part.toLowerCase())
    if (idx >= 0) {
      matched.push(QUE_INCLUYE_CHIPS[idx])
    } else {
      rest.push(part)
    }
  }
  return { chips: matched, extra: rest.join(', ') }
}

function joinQueIncluye(chips: string[], extra: string): string {
  const all = [...chips, ...(extra.trim() ? [extra.trim()] : [])]
  return all.join(' · ')
}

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

  // QUÉ INCLUYE: chips + textarea de extras. Si la prefill viene de la
  // propuesta del Soñador (que_vende), `splitQueIncluye` extrae chips
  // conocidos (Módulos grabados, Plantillas…) y deja el resto como extra.
  const initialIncluye = splitQueIncluye(prefill.product_que_incluye ?? '')
  const [incluyeChips, setIncluyeChips] = useState<string[]>(initialIncluye.chips)
  const [incluyeExtra, setIncluyeExtra] = useState<string>(initialIncluye.extra)
  const productQueIncluye = joinQueIncluye(incluyeChips, incluyeExtra)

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
    <>
      {/* CABECERA EDITORIAL — flota sobre el fondo crema de la página,
          fuera de la tarjeta de contenido. */}
      <BlockHeader blockKey={currentBlock.key} />

      {/* TARJETA DE CONTENIDO — surface diferenciada (sandier) que
          contiene la barra de progreso + el bloque interactivo +
          botones de navegación. Igual que OnboardingShell para que
          la composición sea consistente en todo el onboarding. */}
      <div className="pb-16">
        <div
          className="ob-card"
          style={{
            backgroundColor: '#DCCFB4',
            border: '1px solid rgba(107,26,26,0.08)',
            borderRadius: '20px',
            boxShadow:
              '0 2px 0 rgba(107,26,26,0.05), 0 18px 40px -22px rgba(107,26,26,0.22)',
          }}
        >
          {/* Barra de progreso — DENTRO de la tarjeta */}
          <div className="mb-6">
            <div className="ob-progress-label mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-500">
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
            >
          {currentBlock.key === 'producto' && (
            <ProductoBlock
              tipo={productTipo}
              nombre={productNombre}
              resultado={productResultado}
              paraQuien={productParaQuien}
              incluyeChips={incluyeChips}
              incluyeExtra={incluyeExtra}
              onTipo={setProductTipo}
              onNombre={setProductNombre}
              onResultado={setProductResultado}
              onParaQuien={setProductParaQuien}
              onToggleChip={(chip) =>
                setIncluyeChips((cur) =>
                  cur.includes(chip)
                    ? cur.filter((c) => c !== chip)
                    : [...cur, chip]
                )
              }
              onIncluyeExtra={setIncluyeExtra}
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

          <div className="ob-nav-buttons mt-6">
            <button
              type="button"
              onClick={back}
              disabled={step === 0 || isSubmitting}
              className="ob-btn-back text-sm font-bold text-neutral-500 underline-offset-2 hover:text-garnet hover:underline disabled:cursor-not-allowed disabled:text-neutral-300 disabled:no-underline"
            >
              ← Atrás
            </button>
            <button
              type="button"
              onClick={next}
              disabled={!canAdvance || isSubmitting}
              className="ob-btn-primary rounded-full bg-garnet-deep px-8 py-3 text-sm font-bold text-cream shadow-md transition hover:bg-garnet-mid disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500"
            >
              {isSubmitting
                ? 'Guardando…'
                : isLast
                  ? '✦ Finalizar y construir lanzamiento'
                  : 'Continuar →'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

function ProductoBlock({
  tipo,
  nombre,
  resultado,
  paraQuien,
  incluyeChips,
  incluyeExtra,
  onTipo,
  onNombre,
  onResultado,
  onParaQuien,
  onToggleChip,
  onIncluyeExtra,
}: {
  tipo: FinalizarOnboardingInput['product_tipo']
  nombre: string
  resultado: string
  paraQuien: string
  incluyeChips: string[]
  incluyeExtra: string
  onTipo: (t: FinalizarOnboardingInput['product_tipo']) => void
  onNombre: (s: string) => void
  onResultado: (s: string) => void
  onParaQuien: (s: string) => void
  onToggleChip: (chip: string) => void
  onIncluyeExtra: (s: string) => void
}) {
  return (
    <div className="space-y-7">
      {/* BLOQUE 1 — TIPO DE PRODUCTO (4 tarjetas en 2×2 desktop/tablet,
          1 col mobile — vía .ob-cards-grid-2 + media query global) */}
      <div>
        <FieldLabel>Tipo de producto</FieldLabel>
        <div className="ob-cards-grid ob-cards-grid-2 mt-3">
          {TIPOS_PRODUCTO.map((t) => {
            const active = tipo === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => onTipo(t.key)}
                className="flex h-full flex-col items-start text-left transition-all"
                style={{
                  backgroundColor: active ? '#F5EDE6' : '#FFFFFF',
                  border: active
                    ? '2px solid #6B1A1A'
                    : '1.5px solid #7B2D2D',
                  borderRadius: '14px',
                  padding: '18px 16px',
                  boxShadow: active
                    ? '0 6px 18px -10px rgba(107,26,26,0.45)'
                    : 'none',
                  margin: active ? '-0.5px' : 0,
                }}
              >
                <span style={{ fontSize: '26px', lineHeight: 1 }}>
                  {t.icon}
                </span>
                <span
                  className="mt-3"
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontWeight: 700,
                    fontSize: '16px',
                    color: '#6B1A1A',
                  }}
                >
                  {t.label}
                </span>
                <span
                  className="mt-1.5"
                  style={{
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: '12px',
                    fontWeight: 400,
                    color: '#3D2A24',
                    lineHeight: 1.5,
                  }}
                >
                  {t.description}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* BLOQUE 2 — NOMBRE DEL PRODUCTO */}
      <NombreProductoField
        nombre={nombre}
        onNombre={onNombre}
        productType={tipo}
        resultadoPrometido={resultado}
        paraQuien={paraQuien}
      />

      {/* BLOQUE 3 — RESULTADO PROMETIDO
          La fórmula interna "Ayudo a [avatar] a [destino] en [tiempo]
          aunque [objeción]" es un constraint que aplica la IA, no se
          revela al usuario. El hint pide los 4 componentes en lenguaje
          natural para que el usuario los exprese sin sentir que rellena
          una plantilla. */}
      <FieldRow
        label="Resultado prometido"
        hint="Describe a quién ayudas, qué resultado consigue, en cuánto tiempo y cuál es la mayor objeción que suelen tener. Cuanto más concreto, mejor copy generará la IA."
      >
        <div className="relative">
          <textarea
            rows={3}
            value={resultado}
            onChange={(e) => onResultado(e.target.value)}
            placeholder="Ej: Dueños de perros nerviosos consiguen paseos tranquilos en 60 días, aunque ahora no puedan ni cruzar la calle sin que el perro tire de la correa."
            className="block w-full resize-none focus:outline-none"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #7B2D2D',
              borderRadius: '12px',
              padding: '14px 16px 48px',
              fontSize: '14px',
              lineHeight: 1.55,
              fontFamily: "'Inter', system-ui, sans-serif",
              color: '#2A1F1B',
            }}
          />
          <MicButton value={resultado} onChange={onResultado} />
        </div>
        <ResultadoFormulaHint value={resultado} />
      </FieldRow>

      {/* BLOQUE 4 — PARA QUIÉN ES (campo libre, sin fórmula) */}
      <FieldRow
        label="Para quién es"
        hint="Describe a tu cliente ideal en una frase. Cuanto más específico, mejor convierte."
      >
        <div className="relative">
          <textarea
            rows={3}
            value={paraQuien}
            onChange={(e) => onParaQuien(e.target.value)}
            placeholder="Ej: Dueños primerizos de perros rescatados o razas nerviosas, 25-45 años, que sienten vergüenza y estrés cada vez que salen a pasear porque su perro reacciona mal ante otros perros o personas."
            className="block w-full resize-none focus:outline-none"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #7B2D2D',
              borderRadius: '12px',
              padding: '14px 16px 48px',
              fontSize: '14px',
              lineHeight: 1.55,
              fontFamily: "'Inter', system-ui, sans-serif",
              color: '#2A1F1B',
            }}
          />
          <MicButton value={paraQuien} onChange={onParaQuien} />
        </div>
      </FieldRow>

      {/* BLOQUE 5 — QUÉ INCLUYE (chips + textarea) */}
      <FieldRow
        label="Qué incluye"
        hint="Selecciona los elementos que ya tienes en mente y añade detalles."
      >
        <div className="flex flex-wrap gap-2">
          {QUE_INCLUYE_CHIPS.map((chip) => {
            const active = incluyeChips.includes(chip)
            return (
              <button
                key={chip}
                type="button"
                onClick={() => onToggleChip(chip)}
                className="transition-all"
                style={{
                  fontFamily: "'Inter', system-ui, sans-serif",
                  fontSize: '12.5px',
                  fontWeight: 500,
                  padding: '8px 14px',
                  borderRadius: '999px',
                  backgroundColor: active ? '#6B1A1A' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#6B1A1A',
                  border: active
                    ? '1.5px solid #6B1A1A'
                    : '1.5px solid #7B2D2D',
                  cursor: 'pointer',
                  letterSpacing: '0.005em',
                }}
              >
                {active ? '✓ ' : ''}
                {chip}
              </button>
            )
          })}
        </div>
        <div className="relative mt-3">
          <textarea
            rows={2}
            value={incluyeExtra}
            onChange={(e) => onIncluyeExtra(e.target.value)}
            placeholder="Añade detalles o elementos extra…"
            className="block w-full resize-none focus:outline-none"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #7B2D2D',
              borderRadius: '12px',
              padding: '12px 16px 46px',
              fontSize: '13.5px',
              lineHeight: 1.55,
              fontFamily: "'Inter', system-ui, sans-serif",
              color: '#2A1F1B',
            }}
          />
          <MicButton value={incluyeExtra} onChange={onIncluyeExtra} />
        </div>
      </FieldRow>
    </div>
  )
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        fontFamily: "'Inter', system-ui, sans-serif",
        fontSize: '10.5px',
        fontWeight: 700,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color: '#6B1A1A',
        opacity: 0.9,
      }}
    >
      {children}
    </div>
  )
}

/**
 * Sugerencia silenciosa bajo el textarea de "Resultado prometido" —
 * si el texto no contiene los marcadores mínimos de la fórmula
 * ("ayudo a" y "aunque"), aparece debajo en granate rosado #A85565
 * sugerente, NO bloqueante. El usuario puede ignorarla y avanzar
 * igualmente.
 *
 * No se muestra si:
 *   · el campo está vacío (el placeholder ya guía)
 *   · el texto sí cumple ambos marcadores
 */
/**
 * Hint dinámico que ayuda al usuario a redondear la promesa sin
 * revelarle la fórmula interna (que aplica la IA por debajo).
 *
 * Detecta qué componentes faltan en lo que escribió:
 *   - avatar (a quién)
 *   - destino (qué consigue)
 *   - tiempo
 *   - objeción
 *
 * Y le sugiere lo que falta de forma natural. La fórmula
 * "Ayudo a X a Y en Z aunque W" nunca se cita explícitamente.
 */
function ResultadoFormulaHint({ value }: { value: string }) {
  const v = (value ?? '').toLowerCase().trim()
  if (v.length === 0) return null
  // Heurísticas suaves: si el texto ya es razonablemente largo y
  // contiene un marcador temporal y una concesión, lo damos por OK.
  const hasTimeMarker = /(d[íi]a|semana|mes|hora|min|sesi[óo]n|año|jornada)/.test(v)
  const hasConcesion = /(aunque|sin que|incluso si|por mucho que|por más que)/.test(v)
  const longEnough = v.length >= 60
  if (longEnough && hasTimeMarker && hasConcesion) return null

  const missing: string[] = []
  if (!hasTimeMarker) missing.push('un plazo concreto (días, semanas, meses…)')
  if (!hasConcesion) missing.push('la principal objeción o resistencia que suele tener')
  if (!longEnough) missing.push('algo más de detalle del resultado que consigue')

  return (
    <p
      className="mt-2"
      style={{
        fontFamily: "'Lato', system-ui, sans-serif",
        fontStyle: 'italic',
        fontSize: '12.5px',
        lineHeight: 1.5,
        color: '#A85565',
      }}
    >
      💡 Tu promesa será más fuerte si añades {missing.join(' y ')}.
    </p>
  )
}

function FieldRow({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      {hint && (
        <p
          className="mt-1.5"
          style={{
            fontFamily: "'Inter', system-ui, sans-serif",
            fontSize: '12.5px',
            fontWeight: 400,
            color: '#6E6258',
            lineHeight: 1.55,
          }}
        >
          {hint}
        </p>
      )}
      <div className="mt-3">{children}</div>
    </div>
  )
}

/**
 * Campo "Nombre del producto" — V5 (2026-05-01):
 *  · Hint: "Máximo 4 palabras. Tiene que sonar a resultado, no a proceso."
 *  · Botón "✦ Generar con IA" inline a la derecha del input
 *  · Contador de palabras en tiempo real (verde ≤4, ámbar 5-6, rojo >6)
 *  · Click → 3 propuestas como chips clicables (hasta 3 intentos)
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
  const [propuestas, setPropuestas] = useState<string[]>([])
  const [intentos, setIntentos] = useState(0)
  const [isLoading, startLoading] = useTransition()
  const [genError, setGenError] = useState<string | null>(null)

  const wordCount =
    nombre.trim() === '' ? 0 : nombre.trim().split(/\s+/).length
  const counterColor =
    wordCount === 0
      ? '#9A8C82'
      : wordCount <= 4
        ? '#1F8A4E' // verde
        : wordCount <= 6
          ? '#D08B17' // ámbar
          : '#C0392B' // rojo

  const MAX_INTENTOS = 3

  function handleGenerate() {
    if (intentos >= MAX_INTENTOS) return
    setGenError(null)
    startLoading(async () => {
      const res = await generateProductNames({
        rawName: nombre,
        productType,
        resultadoPrometido,
        paraQuien,
      })
      if (res.error || res.names.length === 0) {
        setGenError(res.error ?? 'No se pudieron generar nombres')
        return
      }
      setPropuestas(res.names)
      setIntentos((n) => n + 1)
    })
  }

  function handlePick(name: string) {
    onNombre(name)
    setPropuestas([])
    setGenError(null)
  }

  return (
    <div>
      <FieldLabel>Nombre del producto</FieldLabel>
      <p
        className="mt-1.5"
        style={{
          fontFamily: "'Inter', system-ui, sans-serif",
          fontSize: '12.5px',
          fontWeight: 400,
          color: '#6E6258',
          lineHeight: 1.55,
        }}
      >
        Máximo 4 palabras. Tiene que sonar a resultado, no a proceso.
      </p>

      {/* Input + botón inline a la derecha */}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <div className="relative w-full">
          <input
            type="text"
            required
            value={nombre}
            onChange={(e) => onNombre(e.target.value)}
            placeholder="Ej: De cero a adiestrador"
            className="block w-full focus:outline-none"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #7B2D2D',
              borderRadius: '12px',
              // pr extra para que el botón de micrófono no tape el texto
              padding: '13px 50px 13px 16px',
              fontSize: '14px',
              fontFamily: "'Inter', system-ui, sans-serif",
              color: '#2A1F1B',
            }}
          />
          <MicButton
            value={nombre}
            onChange={onNombre}
            // Centrado vertical (input de una sola línea)
            style={{
              top: '50%',
              bottom: 'auto',
              right: '8px',
              transform: 'translateY(-50%)',
            }}
          />
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={isLoading || intentos >= MAX_INTENTOS}
          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all"
          style={{
            backgroundColor: '#A85565',
            color: '#FFFFFF',
            fontFamily: "'Inter', system-ui, sans-serif",
            fontWeight: 600,
            fontSize: '13px',
            padding: '12px 22px',
            borderRadius: '999px',
            border: 'none',
            opacity: isLoading || intentos >= MAX_INTENTOS ? 0.45 : 1,
            cursor:
              isLoading || intentos >= MAX_INTENTOS ? 'not-allowed' : 'pointer',
            boxShadow:
              isLoading || intentos >= MAX_INTENTOS
                ? 'none'
                : '0 4px 12px -6px rgba(168,85,101,0.55)',
          }}
        >
          {isLoading ? 'Generando…' : '✦ Generar con IA'}
        </button>
      </div>

      {/* Contador de palabras */}
      <div
        className="mt-2 flex items-center justify-end gap-1.5"
        style={{
          fontFamily: "'Inter', system-ui, sans-serif",
          fontSize: '11.5px',
          fontWeight: 500,
          color: counterColor,
          letterSpacing: '0.01em',
        }}
      >
        <span
          aria-hidden
          style={{
            display: 'inline-block',
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            backgroundColor: counterColor,
          }}
        />
        {wordCount === 0
          ? 'Empieza a escribir tu nombre…'
          : `${wordCount} ${wordCount === 1 ? 'palabra' : 'palabras'}${
              wordCount > 4 ? ' · acórtalo' : ''
            }`}
      </div>

      {/* Chips de propuestas IA */}
      {propuestas.length > 0 && (
        <div
          className="mt-4 rounded-xl p-4"
          style={{
            backgroundColor: '#FAF4EB',
            border: '1px dashed #7B2D2D',
          }}
        >
          <div
            className="mb-2.5"
            style={{
              fontFamily: "'Inter', system-ui, sans-serif",
              fontSize: '10.5px',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#6B1A1A',
              opacity: 0.85,
            }}
          >
            Elige uno · click para usar
          </div>
          <div className="flex flex-wrap gap-2">
            {propuestas.map((p, i) => (
              <button
                key={`${intentos}-${i}-${p}`}
                type="button"
                onClick={() => handlePick(p)}
                className="transition-all"
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#6B1A1A',
                  padding: '8px 16px',
                  borderRadius: '999px',
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #6B1A1A',
                  cursor: 'pointer',
                }}
              >
                {p}
              </button>
            ))}
          </div>
          <div
            className="mt-3 flex items-center justify-between"
            style={{
              fontFamily: "'Inter', system-ui, sans-serif",
              fontSize: '11px',
              color: '#6E6258',
            }}
          >
            <span>
              Intento {intentos}/{MAX_INTENTOS}
            </span>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isLoading || intentos >= MAX_INTENTOS}
              style={{
                fontWeight: 600,
                color: '#6B1A1A',
                background: 'transparent',
                border: 'none',
                cursor:
                  isLoading || intentos >= MAX_INTENTOS
                    ? 'not-allowed'
                    : 'pointer',
                opacity: isLoading || intentos >= MAX_INTENTOS ? 0.4 : 1,
              }}
            >
              {intentos >= MAX_INTENTOS ? 'Sin más intentos' : '↻ Otras 3'}
            </button>
          </div>
        </div>
      )}

      {genError && (
        <p
          className="mt-2"
          style={{
            fontFamily: "'Inter', system-ui, sans-serif",
            fontSize: '12px',
            color: '#B53B2E',
          }}
        >
          {genError}
        </p>
      )}
    </div>
  )
}

// ─── Cabecera editorial por bloque ────────────────────────────────────
//
// El header cambia copy por paso del onboarding. Estructura común:
//   · Línea 1: serif Playfair bold + UNA palabra en Caveat italic
//   · Línea 2: serif Playfair bold (continuación)
//   · Subtítulo: Inter 400 gris
//   · Nota italic Playfair muy fina (opcional)
//
// Regla de tono: nunca mencionar IA, avatar, landing, funnel, CRM,
// oferta, automation, slides, emails. Habla del resultado/sensación,
// no del mecanismo.

interface BlockHeaderCopy {
  /** Primera parte de la línea 1 — serif bold. */
  line1Pre: string
  /** Palabra italic-color que cierra la línea 1 (opcional). */
  line1Script?: string
  /** Palabra italic-color al inicio de la línea 2 (opcional). */
  line2Script?: string
  /** Línea 2 — serif bold. */
  line2: string
  /** Subtítulo gris fino. */
  subtitle: string
  /** Nota italic muy fina (opcional). */
  italicNote?: string
}

const BLOCK_HEADERS: Record<string, BlockHeaderCopy> = {
  producto: {
    // Salto de línea forzado:
    //   Línea 1 → "Ya tienes tu idea."
    //   Línea 2 → "Ahora vamos a construirla." (Ahora en italic+color)
    line1Pre: 'Ya tienes tu idea.',
    line2Script: 'Ahora',
    line2: 'vamos a construirla.',
    subtitle:
      'Unos minutos más y tendrás todo lo que necesitas para lanzarte. Nosotros nos encargamos del resto.',
    italicNote:
      'Puedes editar todo esto más adelante. No tiene que ser perfecto, tiene que ser tuyo.',
  },
  colores: {
    line1Pre: 'Tu marca empieza',
    line1Script: 'aquí.',
    line2: 'Elige los colores que van a representarte.',
    subtitle:
      'Los colores que elijas ahora van a estar en todo lo que crees. Tómate un momento para elegir los que de verdad te representen.',
    italicNote: 'Podrás cambiarlos más adelante cuando quieras.',
  },
}

function BlockHeader({ blockKey }: { blockKey: string }) {
  // `producto` y `colores` tienen copy editorial específico. Para los
  // bloques 3-8 (logo, tipografia, fotos, evento, slides, tono) usamos
  // el copy del bloque producto como fallback — mantiene la pantalla
  // visualmente idéntica al deploy anterior. Cuando se rediseñe cada
  // uno, se añade su entrada a BLOCK_HEADERS.
  const copy = BLOCK_HEADERS[blockKey] ?? BLOCK_HEADERS.producto

  // Tamaños distintos para línea 1 vs línea 2 (la 2 es ligeramente
  // más pequeña, como pide el spec del bloque colores).
  const line1Size =
    blockKey === 'colores'
      ? 'clamp(1.9rem, 4.4vw, 3.2rem)'
      : 'clamp(2rem, 4.6vw, 3.4rem)'
  const line2Size =
    blockKey === 'colores'
      ? 'clamp(1.4rem, 3vw, 2.1rem)'
      : 'clamp(2rem, 4.6vw, 3.4rem)'

  return (
    <header
      className="px-6 pt-12 pb-8 text-center sm:px-10 sm:pt-16 sm:pb-10"
      style={{
        fontFamily: "'Inter', system-ui, sans-serif",
        // Cabecera al 100% del ancho de la página, no constreñida al
        // ancho de la tarjeta del formulario.
        width: '100%',
        maxWidth: '100%',
      }}
    >
      <div>
        <h1
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontWeight: 700,
            color: '#6B1A1A',
            lineHeight: 1.12,
            letterSpacing: '-0.01em',
          }}
        >
          <span
            className="block"
            style={{ fontSize: line1Size }}
          >
            {copy.line1Pre}
            {copy.line1Script && (
              <>
                {' '}
                <span
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontWeight: 700,
                    fontStyle: 'italic',
                    color: '#A85565',
                  }}
                >
                  {copy.line1Script}
                </span>
              </>
            )}
          </span>
          <span
            className="block"
            style={{
              fontSize: line2Size,
              fontWeight: 700,
              marginTop: blockKey === 'colores' ? '0.4em' : 0,
            }}
          >
            {copy.line2Script && (
              <>
                <span
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontWeight: 700,
                    fontStyle: 'italic',
                    color: '#A85565',
                  }}
                >
                  {copy.line2Script}
                </span>{' '}
              </>
            )}
            {copy.line2}
          </span>
        </h1>

        <p
          className="mx-auto mt-6 max-w-2xl"
          style={{
            fontFamily: "'Inter', system-ui, sans-serif",
            fontWeight: 400,
            color: '#6E6258',
            fontSize: '15.5px',
            lineHeight: 1.6,
          }}
        >
          {copy.subtitle}
        </p>

        {copy.italicNote && (
          <p
            className="mx-auto mt-3 max-w-xl"
            style={{
              fontFamily: "'Lato', system-ui, sans-serif",
              fontStyle: 'italic',
              fontWeight: 400,
              color: '#6E6258',
              opacity: 0.85,
              fontSize: '13.5px',
              lineHeight: 1.55,
            }}
          >
            {copy.italicNote}
          </p>
        )}
      </div>
    </header>
  )
}
