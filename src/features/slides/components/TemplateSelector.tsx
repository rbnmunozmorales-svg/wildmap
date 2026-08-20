'use client'

import { TEMPLATES, type SlideTemplate, type TemplateMeta } from '../types'

interface Props {
  value: SlideTemplate
  onChange: (next: SlideTemplate) => void
  /**
   * Color de marca del lanzamiento (read-only). Solo se usa para pintar las
   * miniaturas con el acento correcto — NO se modifica al elegir plantilla.
   * La elección se persiste en `slide_decks.template`, sin tocar
   * `brand_identity` ni el resto de la app.
   */
  brandAccent?: string
}

/**
 * Paso 1 del wizard. 6 plantillas con miniatura visual real (no solo texto):
 * cada miniatura es un mini-slide con el estilo aplicado.
 */
export function TemplateSelector({ value, onChange, brandAccent }: Props) {
  return (
    <div>
      <header className="mb-5">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
          Paso 1 / 3
        </p>
        <h2 className="mt-0.5 text-[24px] font-black text-salvaje-deep">
          Elige tu plantilla
        </h2>
        <p className="mt-1 text-[13px] text-neutral-500">
          La paleta de marca de tu lanzamiento se aplica automáticamente.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((tpl) => {
          const accent = brandAccent ?? tpl.theme.accent
          const selected = tpl.key === value
          return (
            <button
              key={tpl.key}
              type="button"
              onClick={() => onChange(tpl.key)}
              className={`group flex flex-col overflow-hidden rounded-[14px] border bg-cream text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(36, 75, 75,0.12)] ${
                selected
                  ? 'border-salvaje-deep shadow-[0_4px_16px_rgba(36, 75, 75,0.18)] ring-2 ring-salvaje-deep/30'
                  : 'border-neutral-200'
              }`}
            >
              {/* Miniatura */}
              <TemplatePreview tpl={tpl} accent={accent} />
              {/* Info */}
              <div className="border-t border-neutral-200 px-4 py-3">
                <h3 className="text-[14px] font-black text-salvaje-deep">{tpl.label}</h3>
                <p className="mt-0.5 text-[11.5px] text-neutral-500">{tpl.description}</p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Miniatura ───────────────────────────────────────────────────────────────

function TemplatePreview({ tpl, accent }: { tpl: TemplateMeta; accent: string }) {
  const t = tpl.theme

  switch (tpl.key) {
    case 'minimalist_light':
      return (
        <div className="aspect-[16/9] flex flex-col justify-center px-6" style={{ background: t.background }}>
          <p className="text-[8px] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>
            Despegue
          </p>
          <h4 className="mt-1 text-[18px] font-black leading-tight" style={{ color: t.title }}>
            Bienvenida a tu evento
          </h4>
          <p className="mt-1 text-[10px]" style={{ color: t.body }}>3 días para transformar tu negocio.</p>
          <div className="mt-3 h-[2px] w-12" style={{ background: accent }} />
        </div>
      )

    case 'dark_accent':
      return (
        <div className="aspect-[16/9] flex flex-col justify-center px-6" style={{ background: t.background }}>
          <p className="text-[8px] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>
            Vuelo · Clave 1
          </p>
          <h4 className="mt-1 text-[20px] font-black leading-tight" style={{ color: accent }}>
            Cambia tu paradigma
          </h4>
          <p className="mt-1 text-[10px]" style={{ color: t.body }}>El viejo modelo ya no funciona.</p>
        </div>
      )

    case 'corporate':
      return (
        <div className="aspect-[16/9] flex flex-col" style={{ background: t.background }}>
          <div className="px-5 py-2" style={{ background: accent }}>
            <p className="text-[9px] font-bold uppercase tracking-[0.14em]" style={{ color: t.title }}>
              Aterrizaje · Programa
            </p>
          </div>
          <div className="flex flex-1 flex-col justify-center px-5">
            <h4 className="text-[16px] font-black" style={{ color: t.body }}>
              Qué incluye tu programa
            </h4>
            <ul className="mt-1.5 space-y-0.5 text-[9.5px]" style={{ color: t.body }}>
              <li>· 6 sesiones live</li>
              <li>· Comunidad privada</li>
              <li>· Garantía 14 días</li>
            </ul>
          </div>
        </div>
      )

    case 'modern_geometric':
      return (
        <div className="relative aspect-[16/9] overflow-hidden" style={{ background: t.background }}>
          <div
            className="absolute -right-6 -top-6 h-20 w-20 rounded-full"
            style={{ background: accent, opacity: 0.18 }}
          />
          <div
            className="absolute bottom-2 left-2 h-10 w-10"
            style={{ background: accent, transform: 'rotate(45deg)' }}
          />
          <div className="relative z-10 flex h-full flex-col justify-center px-6">
            <p className="text-[8px] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>
              Cierre · CTA
            </p>
            <h4 className="mt-1 text-[18px] font-black leading-tight" style={{ color: t.title }}>
              Hoy es el momento
            </h4>
          </div>
        </div>
      )

    case 'warm_textured':
      return (
        <div
          className="aspect-[16/9] flex flex-col justify-center px-6"
          style={{
            background:
              `linear-gradient(135deg, ${t.background} 0%, #E5D9C8 100%)`,
          }}
        >
          <p className="text-[8px] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>
            Despegue · Tu historia
          </p>
          <h4
            className="mt-1 text-[18px] leading-tight"
            style={{ color: t.title, fontFamily: 'Georgia, serif', fontWeight: 700 }}
          >
            Antes de todo esto…
          </h4>
          <p
            className="mt-1 text-[10px] italic"
            style={{ color: t.body, fontFamily: 'Georgia, serif' }}
          >
            Era diciembre. Tenía 28 años.
          </p>
        </div>
      )

    case 'bold_impact':
      return (
        <div className="aspect-[16/9] flex flex-col items-center justify-center px-6" style={{ background: t.background }}>
          <h4
            className="text-center font-black leading-[0.95]"
            style={{ color: t.title, fontSize: 28, letterSpacing: '-0.02em' }}
          >
            CIERRA HOY.
          </h4>
          <div className="mt-2 h-1 w-12" style={{ background: accent }} />
        </div>
      )
  }
}
