import Link from 'next/link'
import { HomeFaq } from '@/features/marketing/components/HomeFaq'
import { FEATURE_ICONS } from '@/features/marketing/components/FeatureIcons'
import {
  AmbientBlobs,
  Accent,
  BentoCard,
  CTAHaloButton,
  Eyebrow,
  MarqueeRow,
  PALETTE,
  SectionTitle,
  StatCounter,
  FONT_SERIF,
  FONT_SANS,
} from '@/features/marketing/components/MarketingPrimitives'

/**
 * Landing pública v3 — jun 2026.
 *
 * Pivote estético: pasa de "monótona profesional" a "lujo silencioso
 * con energía salvaje" siguiendo docs/Design/DESIGN_SYSTEM.md.
 *
 * Palancas aplicadas:
 *   1. Hero oscuro (granate profundo) con ambient blobs animados y
 *      tipografía Playfair muy grande.
 *   2. Stat strip con 3 números grandes en Playfair.
 *   3. Marquee horizontal con las herramientas que sustituye.
 *   4. Bento grid asimétrico de 8 features (en vez de grid uniforme).
 *   5. Frankenstein con layout split asimétrico.
 *   6. Pricing alternado (Starter claro / Professional dark inverso).
 *   7. CTA final con halo cálido sobre dark.
 *   8. Motion sutil con framer-motion en cada sección (whileInView).
 *
 * Mantiene paleta de marca (crema + granate) — NO se introducen nuevos
 * colores acento. Tipografías: Playfair para titulares/números, Inter
 * para body. Sin Caveat. Sin emojis decorativos.
 */

const STACK_TOOLS = [
  { name: 'Notion', cost: 12 },
  { name: 'Canva Pro', cost: 13 },
  { name: 'Webflow', cost: 39 },
  { name: 'ConvertKit', cost: 49 },
  { name: 'ManyChat', cost: 25 },
  { name: 'Pipedrive', cost: 49 },
  { name: 'Hootsuite', cost: 99 },
  { name: 'ChatGPT Plus', cost: 20 },
  { name: 'Mixpanel', cost: 28 },
  { name: 'Zapier', cost: 49 },
] as const
const STACK_TOTAL = STACK_TOOLS.reduce((sum, t) => sum + t.cost, 0)

const STATS = [
  { value: '10', label: 'Herramientas en 1' },
  { value: STACK_TOTAL + '€', label: 'Lo que ahorras al mes' },
  { value: '30d', label: 'Gratis sin tarjeta cobrada' },
  { value: '<1h', label: 'Para tu primer lanzamiento' },
] as const

const FAQ = [
  {
    q: '¿La prueba de 30 días es realmente gratis?',
    a: 'Sí. Te registras con tu tarjeta y tienes 30 días de acceso completo sin coste. No se realiza ningún cargo durante el periodo de prueba. Si decides que no encaja, cancelas con un clic desde tu panel antes del día 30 y no se te factura nada.',
  },
  {
    q: '¿Cómo accedo a Emprendimiento Salvaje?',
    a: 'Pulsa "Empezar 30 días gratis" arriba, regístrate con tu email o con Google en menos de un minuto y entras directo al onboarding guiado.',
  },
  {
    q: '¿Necesito conocimientos técnicos?',
    a: 'No. Emprendimiento Salvaje está pensada para creadores, coaches y expertos sin background técnico. La IA realiza el trabajo pesado y tú solo respondes preguntas sobre tu negocio.',
  },
  {
    q: '¿Puedo cancelar en cualquier momento?',
    a: 'Sí. Cancelas con un clic desde tu panel. Sin permanencias ni penalizaciones. Si cancelas, conservas el acceso hasta el final del periodo ya facturado.',
  },
  {
    q: '¿Qué tipo de negocios pueden usar Emprendimiento Salvaje?',
    a: 'Cualquier negocio que venda conocimiento: cursos, mentorías, formaciones, programas, comunidades, ebooks y membresías. Si monetizas lo que sabes, Emprendimiento Salvaje encaja.',
  },
  {
    q: '¿Mis datos están seguros?',
    a: 'Sí. La infraestructura usa cifrado en tránsito y en reposo, autenticación con Google OAuth y Row-Level Security en la base de datos. No vendemos ni compartimos los datos.',
  },
  {
    q: '¿Puedo importar mi marca actual?',
    a: 'Sí. Si ya tienes logo, colores y tipografía, los subes en el onboarding. Si no los tienes, la IA te genera cinco propuestas y eliges la que prefieras.',
  },
  {
    q: '¿Y si necesito ayuda personalizada?',
    a: 'El plan Professional incluye soporte prioritario por email. Escríbenos a hola@wildslaunch.com y respondemos en 24 horas laborables.',
  },
]

/* ───────────────────────────────────────────────────────────────────
 * Productos para el pricing — Card Starter clara, Professional dark.
 * ─────────────────────────────────────────────────────────────────── */

interface PricingPlan {
  name: string
  price: string
  tagline: string
  features: { label: string; emphasized?: boolean }[]
  cta: string
  variant: 'cream' | 'dark'
}

const PRICING: PricingPlan[] = [
  {
    name: 'Starter',
    price: '97€',
    tagline: 'Lo esencial para lanzar tu primer producto digital.',
    features: [
      { label: '1 lanzamiento activo' },
      { label: 'Avatar y oferta con IA' },
      { label: 'Landings de captación y venta' },
      { label: 'Marca y logo generados con IA' },
      { label: 'Slides del evento' },
      { label: 'Email marketing básico' },
      { label: 'CRM de leads' },
    ],
    cta: 'Empezar 30 días gratis',
    variant: 'cream',
  },
  {
    name: 'Professional',
    price: '147€',
    tagline:
      'Para creadores que ya venden y quieren escalar varios lanzamientos.',
    features: [
      { label: 'Todo lo de Starter, y además:' },
      { label: '3 lanzamientos simultáneos', emphasized: true },
      {
        label: 'Captación en redes con IA (reels, ads, calendario)',
        emphasized: true,
      },
      {
        label: 'Calentamiento WhatsApp (encuestas y secuencia)',
        emphasized: true,
      },
      { label: 'Métricas avanzadas y tests A/B', emphasized: true },
      { label: 'Soporte prioritario por email' },
    ],
    cta: 'Empezar 30 días gratis',
    variant: 'dark',
  },
]

/* ───────────────────────────────────────────────────────────────────
 * Mockup abstracto del producto para el hero (SVG inline)
 * ─────────────────────────────────────────────────────────────────── */

function ProductMockup() {
  return (
    <div
      style={{
        borderRadius: '18px',
        border: `1px solid ${PALETTE.hairlineDark}`,
        background:
          'linear-gradient(180deg, rgba(240,235,225,0.10) 0%, rgba(240,235,225,0.04) 100%)',
        padding: '14px',
        boxShadow:
          '0 60px 120px -40px rgba(0,0,0,0.65), 0 30px 60px -30px rgba(90, 154, 154,0.40)',
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        style={{
          borderRadius: '12px',
          background: PALETTE.pageBg,
          border: `1px solid ${PALETTE.hairline}`,
          height: 'clamp(280px, 38vw, 460px)',
          position: 'relative',
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: '180px 1fr',
        }}
      >
        {/* Sidebar mock */}
        <div
          style={{
            backgroundColor: PALETTE.cardCream,
            borderRight: `1px solid ${PALETTE.hairline}`,
            padding: '20px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              fontFamily: FONT_SERIF,
              fontSize: '15px',
              fontWeight: 700,
              color: PALETTE.salvajeDeep,
              marginBottom: '12px',
              letterSpacing: '-0.01em',
            }}
          >
            Emprendimiento Salvaje
          </div>
          {[
            'Dashboard',
            'Mi Lanzamiento',
            'Landings',
            'Calentamiento',
            'Email',
            'CRM',
            'Slides',
          ].map((label, i) => (
            <div
              key={i}
              style={{
                fontFamily: FONT_SANS,
                fontSize: '12px',
                color:
                  i === 1
                    ? PALETTE.salvajeDeep
                    : PALETTE.subtitleGray,
                fontWeight: i === 1 ? 700 : 500,
                background:
                  i === 1
                    ? 'rgba(36, 75, 75,0.10)'
                    : 'transparent',
                padding: '6px 10px',
                borderRadius: '6px',
              }}
            >
              {label}
            </div>
          ))}
        </div>
        {/* Main area mock */}
        <div style={{ padding: '24px 24px 0 24px' }}>
          <div
            style={{
              fontFamily: FONT_SERIF,
              fontSize: '20px',
              fontWeight: 700,
              color: PALETTE.salvajeDeep,
              letterSpacing: '-0.015em',
            }}
          >
            Mi Lanzamiento
          </div>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: '12px',
              color: PALETTE.subtitleGray,
              marginTop: '4px',
            }}
          >
            Día 1 — La Oportunidad · 14 bloques generados
          </div>
          <div
            style={{
              marginTop: '20px',
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '10px',
            }}
          >
            {[
              { t: 'Avatar', v: '✓' },
              { t: 'Oferta', v: '✓' },
              { t: 'Captación', v: '↻' },
              { t: 'Calentamiento', v: '↻' },
              { t: 'Evento', v: '○' },
              { t: 'Ventas', v: '○' },
            ].map((b, i) => (
              <div
                key={i}
                style={{
                  background: '#FFFFFF',
                  border: `1px solid ${PALETTE.hairlineSoft}`,
                  borderRadius: '8px',
                  padding: '10px 12px',
                }}
              >
                <div
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: '10px',
                    fontWeight: 700,
                    color: PALETTE.salvajeDeep,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                  }}
                >
                  {b.t}
                </div>
                <div
                  style={{
                    marginTop: '4px',
                    fontFamily: FONT_SERIF,
                    fontSize: '22px',
                    fontWeight: 700,
                    color:
                      b.v === '✓'
                        ? '#1E7A3B'
                        : b.v === '↻'
                          ? PALETTE.salvajeRose
                          : PALETTE.subtitleGray,
                  }}
                >
                  {b.v}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ───────────────────────────────────────────────────────────────────
 * Página
 * ─────────────────────────────────────────────────────────────────── */

export default function Home() {
  return (
    <div
      data-ob-canvas
      style={{
        backgroundColor: PALETTE.pageBg,
        fontFamily: FONT_SANS,
        color: PALETTE.salvajeInk,
      }}
    >
      {/* ── NAVBAR ───────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-50"
        style={{
          borderBottom: `1px solid ${PALETTE.hairlineSoft}`,
          backgroundColor: 'rgba(240,235,225,0.78)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            style={{
              fontFamily: FONT_SERIF,
              fontWeight: 600,
              fontSize: '20px',
              color: PALETTE.salvajeDeep,
              letterSpacing: '-0.015em',
              textDecoration: 'none',
            }}
          >
            Emprendimiento Salvaje
          </Link>
          <div className="hidden items-center gap-8 sm:flex">
            <a href="#features" className="nav-link">
              Producto
            </a>
            <a href="#pricing" className="nav-link">
              Precios
            </a>
            <a href="#faq" className="nav-link">
              FAQ
            </a>
            <Link href="/login" className="nav-link">
              Acceder
            </Link>
          </div>
          <Link
            href="/signup"
            className="rounded-md px-4 py-2 text-[13px] font-semibold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: PALETTE.salvajeDeep,
              color: '#FFFFFF',
              textDecoration: 'none',
              letterSpacing: '-0.005em',
            }}
          >
            Empezar gratis
          </Link>
        </nav>
        <style>{`
          .nav-link {
            font-size: 13.5px;
            font-weight: 500;
            color: ${PALETTE.subtitleGray};
            text-decoration: none;
            transition: color 0.15s ease;
          }
          .nav-link:hover { color: ${PALETTE.salvajeDeep}; }
        `}</style>
      </header>

      {/* ── HERO DARK ────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden"
        style={{
          background: `linear-gradient(180deg, ${PALETTE.darkSalvaje} 0%, ${PALETTE.darkSalvajeSoft} 100%)`,
          color: PALETTE.pageBg,
          paddingTop: '92px',
          paddingBottom: '72px',
        }}
      >
        <AmbientBlobs variant="dark" />
        <div className="relative mx-auto max-w-5xl px-6 text-center" style={{ zIndex: 1 }}>
          <Eyebrow inverted withSparkle>
            La plataforma para lanzamientos digitales
          </Eyebrow>
          <h1
            className="mt-6"
            style={{
              fontFamily: FONT_SERIF,
              fontWeight: 600,
              color: PALETTE.pageBg,
              fontSize: 'clamp(2.8rem, 7vw, 5.4rem)',
              lineHeight: 1.02,
              letterSpacing: '-0.03em',
            }}
          >
            Tu lanzamiento digital,
            <br />
            <Accent inverted>de principio a fin.</Accent>
          </h1>
          <p
            className="mx-auto mt-8 max-w-xl"
            style={{
              fontFamily: FONT_SANS,
              fontSize: '17px',
              lineHeight: 1.6,
              color: 'rgba(240,235,225,0.78)',
            }}
          >
            Avatar, oferta, marca, slides, landings, captación, WhatsApp,
            emails y CRM. Generado con IA desde un onboarding guiado y
            listo para vender.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <CTAHaloButton href="/api/checkout?plan=professional" size="lg" inverted>
              Empezar 30 días gratis
            </CTAHaloButton>
            <CTAHaloButton href="#pricing" variant="outline" size="lg" inverted>
              Ver precios
            </CTAHaloButton>
          </div>
          <p
            className="mt-6 text-[12.5px]"
            style={{
              color: 'rgba(240,235,225,0.55)',
              fontFamily: FONT_SANS,
            }}
          >
            Sin coste durante 30 días · Cancela en un clic · Soporte en español
          </p>
        </div>

        {/* Product mockup */}
        <div className="relative mx-auto mt-14 max-w-5xl px-6" style={{ zIndex: 1 }}>
          <ProductMockup />
        </div>
      </section>

      {/* ── STAT STRIP claro ────────────────────────────────────── */}
      <section
        style={{
          backgroundColor: PALETTE.pageBg,
          borderBottom: `1px solid ${PALETTE.hairline}`,
          paddingTop: '64px',
          paddingBottom: '64px',
        }}
      >
        <div className="mx-auto grid max-w-5xl gap-8 px-6 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((s) => (
            <StatCounter key={s.label} value={s.value} label={s.label} />
          ))}
        </div>
      </section>

      {/* ── MARQUEE: sustituye estas herramientas ─────────────────── */}
      <section
        style={{
          backgroundColor: PALETTE.sectionAlt,
          paddingTop: '36px',
          paddingBottom: '36px',
        }}
      >
        <div className="mx-auto mb-5 max-w-5xl px-6 text-center">
          <Eyebrow>Reemplaza este stack</Eyebrow>
        </div>
        <MarqueeRow
          items={STACK_TOOLS.map((t) => t.name)}
          duration={42}
        />
      </section>

      {/* ── BENTO GRID DE FEATURES ─────────────────────────────────── */}
      <section
        id="features"
        className="px-6 py-24"
        style={{ backgroundColor: PALETTE.pageBg }}
      >
        <div className="mx-auto max-w-6xl">
          <header className="mb-14 max-w-2xl">
            <Eyebrow>Producto</Eyebrow>
            <SectionTitle size="lg" className="mt-3">
              Todo lo que necesitas para un lanzamiento,{' '}
              <Accent>en una sola plataforma.</Accent>
            </SectionTitle>
            <p
              className="mt-5 max-w-xl"
              style={{
                fontFamily: FONT_SANS,
                fontSize: '15.5px',
                lineHeight: 1.55,
                color: PALETTE.subtitleGray,
              }}
            >
              Cada módulo conectado a los demás, alimentado por la misma
              IA que conoce tu marca, tu avatar y tu oferta.
            </p>
          </header>

          {/* Bento asimétrico */}
          <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <BentoCard
              span="wide"
              variant="dark"
              icon={<FEATURE_ICONS.target size={20} color={PALETTE.pageBg} />}
              title="Avatar y oferta con IA"
              description="Define tu cliente ideal y tu propuesta. La IA escribe los 7 bloques de la oferta listos para usar."
              visual={
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {[
                    'Headline',
                    'Problema',
                    'Solución',
                    'Incluye',
                    'Garantía',
                    'CTA',
                  ].map((t) => (
                    <span
                      key={t}
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '4px 9px',
                        border: `1px solid ${PALETTE.hairlineDark}`,
                        borderRadius: '6px',
                        color: 'rgba(240,235,225,0.78)',
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              }
            />
            <BentoCard
              icon={<FEATURE_ICONS.palette size={20} color={PALETTE.salvajeDeep} />}
              title="Marca y logo"
              description="Paleta, tipografía y moodboard generados en minutos."
            />
            <BentoCard
              icon={<FEATURE_ICONS.presentation size={20} color={PALETTE.salvajeDeep} />}
              title="Slides del evento"
              description="Diapositivas profesionales adaptadas a tu marca."
            />
            <BentoCard
              icon={<FEATURE_ICONS.layout size={20} color={PALETTE.salvajeDeep} />}
              title="Landings"
              description="Páginas de captación y venta optimizadas para conversión."
            />
            <BentoCard
              icon={<FEATURE_ICONS.megaphone size={20} color={PALETTE.salvajeDeep} />}
              title="Captación en redes"
              description="5 reels, 3 anuncios y un calendario semanal listo para publicar."
            />
            <BentoCard
              icon={<FEATURE_ICONS.chat size={20} color={PALETTE.salvajeDeep} />}
              title="WhatsApp"
              description="Encuestas pre-evento y secuencia de mensajes con copy listo."
            />
            <BentoCard
              variant="rose"
              icon={<FEATURE_ICONS.mail size={20} color={PALETTE.salvajeDeep} />}
              title="Email marketing"
              description="Secuencias automáticas para vender después del evento."
            />
            <BentoCard
              icon={<FEATURE_ICONS.chart size={20} color={PALETTE.salvajeDeep} />}
              title="CRM y métricas"
              description="Leads y pipeline en un único panel conectado."
            />
          </div>
        </div>
      </section>

      {/* ── FRANKENSTEIN (asimétrico) ─────────────────────────────── */}
      <section
        className="px-6 py-24"
        style={{ backgroundColor: PALETTE.sectionAlt }}
      >
        <div className="mx-auto max-w-6xl">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
            <div>
              <Eyebrow>El problema del stack</Eyebrow>
              <SectionTitle size="lg" className="mt-3">
                Dejas de pagar diez herramientas.{' '}
                <Accent>Usas una sola.</Accent>
              </SectionTitle>
              <div
                className="mt-6 space-y-4"
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: '15.5px',
                  lineHeight: 1.65,
                  color: PALETTE.subtitleGray,
                }}
              >
                <p>
                  Una herramienta para emails, otra para landings, otra
                  para vender, otra para tu base de datos. No tienes un
                  negocio: tienes infraestructura fragmentada.
                </p>
                <p>
                  Emprendimiento Salvaje reemplaza el stack con una única plataforma
                  pensada para lanzar y escalar productos digitales.
                </p>
              </div>
            </div>

            {/* Visual: comparativa de stack */}
            <div
              className="grid items-center gap-4"
              style={{
                gridTemplateColumns: '1fr auto 1fr',
              }}
            >
              <div
                className="rounded-2xl p-5"
                style={{
                  background: 'rgba(253, 250, 247, 0.62)',
                  backdropFilter: 'blur(20px) saturate(180%)',
                  WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                  border: '1px solid rgba(255,255,255,0.45)',
                  boxShadow:
                    '0 12px 36px -14px rgba(36, 75, 75,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
                }}
              >
                <div
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: '10.5px',
                    fontWeight: 700,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: PALETTE.subtitleGray,
                  }}
                >
                  Antes
                </div>
                <div
                  className="mt-2"
                  style={{
                    fontFamily: FONT_SERIF,
                    fontSize: 'clamp(1.8rem, 3.4vw, 2.4rem)',
                    fontWeight: 700,
                    letterSpacing: '-0.025em',
                    color: PALETTE.subtitleGray,
                    textDecoration: 'line-through',
                    textDecorationThickness: '2px',
                    textDecorationColor: 'rgba(36, 75, 75,0.4)',
                  }}
                >
                  {STACK_TOTAL}€
                </div>
                <ul
                  className="mt-3 space-y-1"
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: '11.5px',
                    lineHeight: 1.5,
                    color: PALETTE.subtitleGray,
                    listStyle: 'none',
                    padding: 0,
                  }}
                >
                  {STACK_TOOLS.slice(0, 6).map((t) => (
                    <li key={t.name}>· {t.name}</li>
                  ))}
                  <li style={{ opacity: 0.6 }}>+ 4 más…</li>
                </ul>
              </div>
              <div
                className="hidden text-center sm:block"
                style={{ color: PALETTE.salvajeDeep, fontSize: '24px' }}
              >
                →
              </div>
              <div
                className="rounded-2xl p-5"
                style={{
                  background: 'rgba(31, 14, 14, 0.78)',
                  backdropFilter: 'blur(22px) saturate(180%)',
                  WebkitBackdropFilter: 'blur(22px) saturate(180%)',
                  color: PALETTE.pageBg,
                  border: '1px solid rgba(255,235,210,0.18)',
                  boxShadow:
                    '0 18px 48px -16px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,235,210,0.22)',
                }}
              >
                <div
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: '10.5px',
                    fontWeight: 700,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: 'rgba(240,235,225,0.7)',
                  }}
                >
                  Ahora
                </div>
                <div
                  className="mt-2"
                  style={{
                    fontFamily: FONT_SERIF,
                    fontSize: 'clamp(1.8rem, 3.4vw, 2.4rem)',
                    fontWeight: 700,
                    letterSpacing: '-0.025em',
                    color: PALETTE.pageBg,
                  }}
                >
                  97€
                </div>
                <p
                  className="mt-3"
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: '12px',
                    lineHeight: 1.55,
                    color: 'rgba(240,235,225,0.75)',
                  }}
                >
                  Una sola plataforma con todo conectado y tu marca
                  aplicada automáticamente.
                </p>
                <div
                  className="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5"
                  style={{
                    backgroundColor: 'rgba(255,235,210,0.12)',
                    fontFamily: FONT_SANS,
                    fontSize: '11.5px',
                    fontWeight: 700,
                    letterSpacing: '0.02em',
                    color: PALETTE.pageBg,
                  }}
                >
                  ↓ Ahorras {STACK_TOTAL - 97}€/mes
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PRICING ──────────────────────────────────────────────── */}
      <section
        id="pricing"
        className="px-6 py-24"
        style={{ backgroundColor: PALETTE.pageBg }}
      >
        <div className="mx-auto max-w-6xl">
          <header className="mb-14 text-center">
            <Eyebrow>Precios</Eyebrow>
            <SectionTitle size="lg" className="mt-3">
              Un precio. <Accent>Todo incluido.</Accent>
            </SectionTitle>
            <p
              className="mx-auto mt-5 max-w-md"
              style={{
                fontFamily: FONT_SANS,
                fontSize: '15.5px',
                lineHeight: 1.55,
                color: PALETTE.subtitleGray,
              }}
            >
              Prueba 30 días sin coste. Cancela cuando quieras.
              Si decides que no encaja, no se realiza ningún cargo.
            </p>
          </header>

          <div className="mx-auto grid max-w-4xl items-stretch gap-6 md:grid-cols-2">
            {PRICING.map((p) => {
              const isDark = p.variant === 'dark'
              // Liquid Glass pricing cards
              const bg = isDark
                ? 'rgba(31, 14, 14, 0.82)'
                : 'rgba(253, 250, 247, 0.68)'
              const text = isDark ? PALETTE.pageBg : PALETTE.salvajeInk
              const muted = isDark
                ? 'rgba(240,235,225,0.72)'
                : PALETTE.subtitleGray
              const accent = isDark ? PALETTE.pageBg : PALETTE.salvajeDeep
              const divider = isDark
                ? PALETTE.hairlineDark
                : PALETTE.hairlineSoft
              const cardBorder = isDark
                ? '1px solid rgba(255,235,210,0.20)'
                : '1px solid rgba(255,255,255,0.55)'
              return (
                <div
                  key={p.name}
                  className="relative flex flex-col"
                  style={{
                    background: bg,
                    backdropFilter: 'blur(24px) saturate(180%)',
                    WebkitBackdropFilter: 'blur(24px) saturate(180%)',
                    border: cardBorder,
                    borderRadius: '20px',
                    padding: '34px 32px 30px',
                    boxShadow: isDark
                      ? `0 40px 80px -32px rgba(0,0,0,0.55), 0 16px 40px -20px ${PALETTE.warmGlow}`
                      : '0 2px 0 rgba(36, 75, 75,0.04)',
                    color: text,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3
                        style={{
                          fontFamily: FONT_SERIF,
                          fontWeight: 600,
                          color: accent,
                          fontSize: '23px',
                          lineHeight: 1,
                          letterSpacing: '-0.01em',
                        }}
                      >
                        {p.name}
                      </h3>
                      <p
                        className="mt-2"
                        style={{
                          fontFamily: FONT_SANS,
                          fontSize: '13.5px',
                          lineHeight: 1.5,
                          color: muted,
                          maxWidth: '28ch',
                        }}
                      >
                        {p.tagline}
                      </p>
                    </div>
                    {isDark && (
                      <span
                        className="rounded-full px-2.5 py-1"
                        style={{
                          backgroundColor: PALETTE.pageBg,
                          color: PALETTE.salvajeDeep,
                          fontFamily: FONT_SANS,
                          fontSize: '10px',
                          fontWeight: 700,
                          letterSpacing: '0.10em',
                          textTransform: 'uppercase',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Recomendado
                      </span>
                    )}
                  </div>

                  <div className="mt-7 flex items-baseline gap-1.5">
                    <span
                      style={{
                        fontFamily: FONT_SERIF,
                        fontWeight: 700,
                        fontSize: '56px',
                        lineHeight: 1,
                        letterSpacing: '-0.03em',
                        color: accent,
                      }}
                    >
                      {p.price}
                    </span>
                    <span
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: '15px',
                        color: muted,
                      }}
                    >
                      /mes
                    </span>
                  </div>
                  <p
                    className="mt-2"
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: '12.5px',
                      color: muted,
                    }}
                  >
                    Facturación mensual · Sin permanencia
                  </p>

                  <div className="mt-7">
                    <a
                      href={`/api/checkout?plan=${p.name.toLowerCase()}`}
                      className="block w-full rounded-md px-5 py-3 text-center text-[14px] font-semibold transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: isDark
                          ? PALETTE.pageBg
                          : PALETTE.salvajeDeep,
                        color: isDark
                          ? PALETTE.salvajeDeep
                          : '#FFFFFF',
                        textDecoration: 'none',
                        letterSpacing: '-0.005em',
                        boxShadow: isDark
                          ? `0 16px 30px -16px ${PALETTE.warmGlow}`
                          : '0 14px 26px -16px rgba(36, 75, 75,0.55)',
                      }}
                    >
                      {p.cta}
                    </a>
                    <p
                      className="mt-2.5 text-center"
                      style={{
                        fontSize: '11.5px',
                        color: muted,
                      }}
                    >
                      30 días gratis · No se cobra hasta el día 31
                    </p>
                  </div>

                  <div
                    className="my-7"
                    style={{ borderTop: `1px solid ${divider}` }}
                  />

                  <ul
                    className="space-y-2.5"
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: '13.5px',
                      color: text,
                      listStyle: 'none',
                      padding: 0,
                      margin: 0,
                      lineHeight: 1.5,
                    }}
                  >
                    {p.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke={accent}
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                          style={{
                            marginTop: '3px',
                            flexShrink: 0,
                            opacity: f.emphasized ? 1 : 0.85,
                          }}
                        >
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                        <span
                          style={{
                            fontWeight: f.emphasized ? 600 : 400,
                            color: text,
                            opacity: f.emphasized ? 1 : 0.92,
                          }}
                        >
                          {f.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>

          {/* Trust row sutil */}
          <div
            className="mx-auto mt-12 flex max-w-4xl flex-wrap items-center justify-center gap-x-8 gap-y-3 text-center"
            style={{
              fontFamily: FONT_SANS,
              fontSize: '12.5px',
              color: PALETTE.subtitleGray,
            }}
          >
            <span>✓ 30 días sin coste</span>
            <span>✓ Cancela en un clic</span>
            <span>✓ Pago seguro Polar (PCI-DSS)</span>
            <span>✓ Facturación en la UE</span>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────── */}
      <section
        id="faq"
        className="px-6 py-24"
        style={{ backgroundColor: PALETTE.sectionAlt }}
      >
        <div className="mx-auto max-w-3xl">
          <header className="mb-12 text-center">
            <Eyebrow>FAQ</Eyebrow>
            <SectionTitle size="lg" className="mt-3">
              Preguntas frecuentes
            </SectionTitle>
            <p
              className="mx-auto mt-4 max-w-md"
              style={{
                fontFamily: FONT_SANS,
                fontSize: '14px',
                lineHeight: 1.6,
                color: PALETTE.subtitleGray,
              }}
            >
              ¿No encuentras lo que buscas? Escríbenos a{' '}
              <a
                href="mailto:hola@wildslaunch.com"
                style={{
                  color: PALETTE.salvajeDeep,
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                hola@wildslaunch.com
              </a>
              .
            </p>
          </header>
          <HomeFaq items={FAQ} />
        </div>
      </section>

      {/* ── CTA FINAL DARK CON HALO ─────────────────────────────── */}
      <section
        className="relative overflow-hidden px-6 py-28"
        style={{
          background: `linear-gradient(180deg, ${PALETTE.darkSalvajeSoft} 0%, ${PALETTE.darkSalvaje} 100%)`,
          color: PALETTE.pageBg,
        }}
      >
        <AmbientBlobs variant="dark" />
        <div className="relative mx-auto max-w-3xl text-center" style={{ zIndex: 1 }}>
          <SectionTitle size="xl" inverted>
            Tu próximo lanzamiento empieza <Accent inverted>hoy.</Accent>
          </SectionTitle>
          <p
            className="mx-auto mt-6 max-w-md"
            style={{
              fontFamily: FONT_SANS,
              fontSize: '16px',
              lineHeight: 1.6,
              color: 'rgba(240,235,225,0.78)',
            }}
          >
            Regístrate en menos de un minuto. Genera tu primer
            lanzamiento en menos de una hora.
          </p>
          <div className="mt-10">
            <CTAHaloButton
              href="/api/checkout?plan=professional"
              size="xl"
              inverted
            >
              Empezar 30 días gratis
            </CTAHaloButton>
          </div>
          <p
            className="mt-5 text-[12.5px]"
            style={{ color: 'rgba(240,235,225,0.55)' }}
          >
            Sin tarjeta cargada · Cancela cuando quieras
          </p>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────── */}
      <footer
        className="px-6 py-12"
        style={{
          backgroundColor: PALETTE.pageBg,
          borderTop: `1px solid ${PALETTE.hairlineSoft}`,
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <Link
              href="/"
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 600,
                fontSize: '17px',
                color: PALETTE.salvajeDeep,
                letterSpacing: '-0.015em',
                textDecoration: 'none',
              }}
            >
              Emprendimiento Salvaje
            </Link>
            <p
              className="mt-1"
              style={{
                fontSize: '12px',
                color: PALETTE.subtitleGray,
              }}
            >
              © 2026 Emprendimiento Salvaje. Todos los derechos reservados.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <a href="#features" className="footer-link">
              Producto
            </a>
            <a href="#pricing" className="footer-link">
              Precios
            </a>
            <a href="#faq" className="footer-link">
              FAQ
            </a>
            <Link href="/login" className="footer-link">
              Acceder
            </Link>
            <a href="mailto:hola@wildslaunch.com" className="footer-link">
              Contacto
            </a>
          </div>
        </div>
        <style>{`
          .footer-link {
            font-size: 12.5px;
            color: ${PALETTE.subtitleGray};
            text-decoration: none;
            transition: color 0.15s ease;
          }
          .footer-link:hover { color: ${PALETTE.salvajeDeep}; }
        `}</style>
      </footer>
    </div>
  )
}
