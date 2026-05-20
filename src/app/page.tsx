import Link from 'next/link'
import { HomeFaq } from '@/features/marketing/components/HomeFaq'
import { HomeFeatureCard } from '@/features/marketing/components/HomeFeatureCard'
import type { FeatureIconKey } from '@/features/marketing/components/FeatureIcons'

/**
 * Landing pública profesional en `/`.
 *
 * Pivote estético (2026-05-20): se eliminan emojis, Caveat script,
 * estrellas decorativas y copy infantil. Aesthetic objetivo: Linear,
 * Vercel, Mercury, Attio. Paleta crema #F0EBE1 + granate #6B1A1A
 * intacta, pero rosa garnet usado con cuentagotas. Tipografía:
 * Playfair Display (con italic, no Caveat) para titulares; Inter
 * para body. Iconos SVG line-art monocromáticos. Tarjetas con
 * border 1px y radio sutil (12-14px, no 20+).
 *
 * CTA principal: "Empieza gratis 30 días" — modelo A (tarjeta en
 * signup, cobro automático día 31 si no cancela).
 */

const PAGE_BG = '#F0EBE1'
const SECTION_BG_ALT = '#EAE3D2' // ligeramente más oscuro para alternar
const GARNET_DEEP = '#6B1A1A'
const GARNET_INK = '#2A1F1B'
const HAIRLINE = 'rgba(107,26,26,0.12)'
const HAIRLINE_SOFT = 'rgba(107,26,26,0.08)'
const SUBTITLE_GRAY = '#5C5249'

const fontSerif = "'Playfair Display', Georgia, serif"
const fontSans = "'Inter', system-ui, sans-serif"

interface Feature {
  iconKey: FeatureIconKey
  title: string
  description: string
}

const FEATURES: Feature[] = [
  {
    iconKey: 'target',
    title: 'Avatar y oferta',
    description:
      'Define tu cliente ideal y tu propuesta. La IA escribe los 7 bloques de la oferta listos para usar.',
  },
  {
    iconKey: 'palette',
    title: 'Marca y logo',
    description:
      'Logo, paleta, tipografía y moodboard generados en minutos. Coherentes con tu posicionamiento.',
  },
  {
    iconKey: 'presentation',
    title: 'Slides del evento',
    description:
      'Diapositivas profesionales para tu evento gratuito: gancho, contenido, oferta y CTA.',
  },
  {
    iconKey: 'layout',
    title: 'Landings de captación y venta',
    description:
      'Páginas optimizadas para conversión generadas automáticamente con tu marca y oferta.',
  },
  {
    iconKey: 'megaphone',
    title: 'Captación en redes',
    description:
      '5 reels guionizados, 3 anuncios para Meta Ads y calendario semanal adaptado a tu avatar.',
  },
  {
    iconKey: 'chat',
    title: 'Calentamiento WhatsApp',
    description:
      'Encuestas y secuencia de mensajes para pre-evento, evento, carrito y cierre. Copy listo.',
  },
  {
    iconKey: 'mail',
    title: 'Email marketing',
    description:
      'Secuencias automáticas para captar leads y vender después del evento, con templates probados.',
  },
  {
    iconKey: 'chart',
    title: 'CRM y métricas',
    description:
      'Leads, pipeline de venta y métricas de lanzamiento centralizados en un único panel.',
  },
]

interface PricingPlan {
  name: string
  price: string
  period: string
  highlight: boolean
  tagline: string
  features: {
    label: string
    emphasized?: boolean
  }[]
  cta: string
}

const PRICING: PricingPlan[] = [
  {
    name: 'Starter',
    price: '97€',
    period: '/mes',
    highlight: false,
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
  },
  {
    name: 'Professional',
    price: '147€',
    period: '/mes',
    highlight: true,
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
  },
]

/** Stack de herramientas que sustituye WildsLaunch — usado para el
 *  anchor de precio "vs la suma del stack tradicional". Suma ≈ 580€/mes. */
const STACK_TOOLS = [
  { name: 'Notion', use: 'Avatar / docs', cost: 12 },
  { name: 'Canva Pro', use: 'Marca / slides', cost: 13 },
  { name: 'Webflow', use: 'Landings', cost: 39 },
  { name: 'ConvertKit', use: 'Email marketing', cost: 49 },
  { name: 'ManyChat', use: 'WhatsApp', cost: 25 },
  { name: 'Pipedrive', use: 'CRM', cost: 49 },
  { name: 'Hootsuite', use: 'Redes sociales', cost: 99 },
  { name: 'ChatGPT Plus', use: 'IA copy', cost: 20 },
  { name: 'Mixpanel', use: 'Métricas', cost: 28 },
  { name: 'Zapier', use: 'Automatización', cost: 49 },
] as const
const STACK_TOTAL = STACK_TOOLS.reduce((sum, t) => sum + t.cost, 0)

const FAQ = [
  {
    q: '¿La prueba de 30 días es realmente gratis?',
    a: 'Sí. Te registras con tu tarjeta y tienes 30 días de acceso completo sin coste. No se realiza ningún cargo durante el periodo de prueba. Si decides que no encaja, cancelas con un clic desde tu panel antes del día 30 y no se te factura nada.',
  },
  {
    q: '¿Cómo accedo a WildsLaunch?',
    a: 'Pulsa "Empezar 30 días gratis" arriba, regístrate con tu email o con Google en menos de un minuto y entras directo al onboarding guiado.',
  },
  {
    q: '¿Necesito conocimientos técnicos?',
    a: 'No. WildsLaunch está pensada para creadores, coaches y expertos sin background técnico. La IA realiza el trabajo pesado y tú solo respondes preguntas sobre tu negocio.',
  },
  {
    q: '¿Puedo cancelar en cualquier momento?',
    a: 'Sí. Cancelas con un clic desde tu panel. Sin permanencias ni penalizaciones. Si cancelas, conservas el acceso hasta el final del periodo ya facturado.',
  },
  {
    q: '¿Qué tipo de negocios pueden usar WildsLaunch?',
    a: 'Cualquier negocio que venda conocimiento: cursos, mentorías, formaciones, programas, comunidades, ebooks y membresías. Si monetizas lo que sabes, WildsLaunch encaja.',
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

/* ─── Atomos de estilo reutilizables ────────────────────────────── */

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontFamily: fontSans,
        fontSize: '11px',
        fontWeight: 600,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color: GARNET_DEEP,
        opacity: 0.7,
      }}
    >
      {children}
    </p>
  )
}

function SectionTitle({
  children,
  size = 'lg',
}: {
  children: React.ReactNode
  size?: 'md' | 'lg' | 'xl'
}) {
  const sizes = {
    md: 'clamp(1.7rem, 3.4vw, 2.3rem)',
    lg: 'clamp(2rem, 4vw, 2.8rem)',
    xl: 'clamp(2.4rem, 5.4vw, 4rem)',
  }
  return (
    <h2
      style={{
        fontFamily: fontSerif,
        fontWeight: 600,
        color: GARNET_DEEP,
        fontSize: sizes[size],
        lineHeight: 1.1,
        letterSpacing: '-0.02em',
      }}
    >
      {children}
    </h2>
  )
}

/** Palabra-acento: Playfair italic mismo tamaño que el resto.
 *  Se usa con moderación (no más de una por titular) para dar voz
 *  sin caer en script tipo Caveat. */
function Accent({ children }: { children: React.ReactNode }) {
  return (
    <em
      style={{
        fontFamily: fontSerif,
        fontStyle: 'italic',
        fontWeight: 500,
        color: GARNET_DEEP,
      }}
    >
      {children}
    </em>
  )
}

/* ─── Página ────────────────────────────────────────────────────── */

export default function Home() {
  return (
    <div
      data-ob-canvas
      style={{
        backgroundColor: PAGE_BG,
        fontFamily: fontSans,
        color: GARNET_INK,
      }}
    >
      {/* ── NAVBAR ───────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-50"
        style={{
          borderBottom: `1px solid ${HAIRLINE_SOFT}`,
          backgroundColor: 'rgba(240,235,225,0.78)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            style={{
              fontFamily: fontSerif,
              fontWeight: 600,
              fontSize: '20px',
              color: GARNET_DEEP,
              letterSpacing: '-0.015em',
              textDecoration: 'none',
            }}
          >
            WildsLaunch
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
              backgroundColor: GARNET_DEEP,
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
            color: ${SUBTITLE_GRAY};
            text-decoration: none;
            transition: color 0.15s ease;
          }
          .nav-link:hover { color: ${GARNET_DEEP}; }
        `}</style>
      </header>

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section className="px-6 pb-20 pt-24 sm:pb-28 sm:pt-32">
        <div className="mx-auto max-w-4xl text-center">
          <Eyebrow>La plataforma para lanzamientos digitales</Eyebrow>
          <h1
            className="mt-5"
            style={{
              fontFamily: fontSerif,
              fontWeight: 600,
              color: GARNET_DEEP,
              fontSize: 'clamp(2.6rem, 6vw, 4.6rem)',
              lineHeight: 1.02,
              letterSpacing: '-0.025em',
            }}
          >
            Tu lanzamiento digital,
            <br />
            <Accent>de principio a fin.</Accent>
          </h1>
          <p
            className="mx-auto mt-7 max-w-xl"
            style={{
              fontFamily: fontSans,
              fontSize: '16.5px',
              lineHeight: 1.55,
              color: SUBTITLE_GRAY,
            }}
          >
            Avatar, oferta, marca, slides, landings, captación, WhatsApp,
            emails y CRM. Generado con IA desde un onboarding guiado y
            listo para vender.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/api/checkout?plan=professional"
              className="inline-flex items-center justify-center rounded-md px-6 py-3 text-[14px] font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: GARNET_DEEP,
                color: '#FFFFFF',
                textDecoration: 'none',
                letterSpacing: '-0.005em',
              }}
            >
              Empezar 30 días gratis
            </Link>
            <Link
              href="#pricing"
              className="inline-flex items-center justify-center rounded-md px-6 py-3 text-[14px] font-semibold transition-colors"
              style={{
                background: 'transparent',
                border: `1px solid ${HAIRLINE}`,
                color: GARNET_DEEP,
                textDecoration: 'none',
                letterSpacing: '-0.005em',
              }}
            >
              Ver precios
            </Link>
          </div>
          <p
            className="mt-5"
            style={{
              fontFamily: fontSans,
              fontSize: '12.5px',
              color: SUBTITLE_GRAY,
              opacity: 0.85,
            }}
          >
            Sin coste durante 30 días · Cancela en un clic · Soporte en
            español
          </p>
        </div>

        {/* Tarjeta de "snapshot" del producto (placeholder visual sobrio).
            Sustituye al espacio en blanco entre hero y features. */}
        <div className="mx-auto mt-16 max-w-5xl">
          <div
            style={{
              borderRadius: '16px',
              border: `1px solid ${HAIRLINE}`,
              background: 'linear-gradient(180deg, #FFFFFF 0%, #F8F2E5 100%)',
              padding: '8px',
              boxShadow:
                '0 30px 60px -30px rgba(107,26,26,0.18), 0 12px 22px -12px rgba(107,26,26,0.10)',
            }}
          >
            <div
              style={{
                borderRadius: '10px',
                background: '#FFFFFF',
                border: `1px solid ${HAIRLINE_SOFT}`,
                height: 'clamp(220px, 32vw, 380px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: SUBTITLE_GRAY,
                fontSize: '13px',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                fontWeight: 600,
              }}
            >
              Vista previa del producto
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES GRID ─────────────────────────────────────────── */}
      <section
        id="features"
        className="px-6 py-24"
        style={{ backgroundColor: SECTION_BG_ALT }}
      >
        <div className="mx-auto max-w-6xl">
          <header className="mb-14 max-w-2xl">
            <Eyebrow>Producto</Eyebrow>
            <h2
              className="mt-3"
              style={{
                fontFamily: fontSerif,
                fontWeight: 600,
                color: GARNET_DEEP,
                fontSize: 'clamp(1.9rem, 4vw, 2.6rem)',
                lineHeight: 1.12,
                letterSpacing: '-0.02em',
              }}
            >
              Todo lo que necesitas para un lanzamiento,{' '}
              <Accent>en una sola plataforma.</Accent>
            </h2>
            <p
              className="mt-4 max-w-xl"
              style={{
                fontFamily: fontSans,
                fontSize: '15px',
                lineHeight: 1.55,
                color: SUBTITLE_GRAY,
              }}
            >
              Sustituye 10 herramientas distintas por un único producto.
              Sin desarrollos externos ni coste técnico adicional.
            </p>
          </header>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <HomeFeatureCard
                key={f.title}
                iconKey={f.iconKey}
                title={f.title}
                description={f.description}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── PUNTO DE DOLOR / "FRANKENSTEIN" ──────────────────────── */}
      <section className="px-6 py-24">
        <div className="mx-auto max-w-3xl">
          <div
            style={{
              borderTop: `1px solid ${HAIRLINE}`,
              borderBottom: `1px solid ${HAIRLINE}`,
              padding: '48px 0',
            }}
          >
            <SectionTitle size="md">
              Dejas de pagar diez herramientas distintas.{' '}
              <Accent>Usas una sola.</Accent>
            </SectionTitle>
            <div
              className="mt-6 grid gap-5 sm:grid-cols-2"
              style={{
                fontFamily: fontSans,
                fontSize: '15px',
                lineHeight: 1.65,
                color: SUBTITLE_GRAY,
              }}
            >
              <p>
                Si tienes una herramienta para los emails, otra para tus
                landings, otra para vender, otra para organizar a tus
                alumnos o clientes y otra para tu base de datos, no
                tienes un negocio: tienes infraestructura fragmentada.
              </p>
              <p>
                WildsLaunch reemplaza ese stack con una única plataforma
                pensada para lanzar y escalar productos digitales.
                Migración guiada, datos exportables y soporte en
                español.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── PRICING ──────────────────────────────────────────────── */}
      <section
        id="pricing"
        className="px-6 py-24"
        style={{ backgroundColor: SECTION_BG_ALT }}
      >
        <div className="mx-auto max-w-6xl">
          {/* Header */}
          <header className="mb-14 text-center">
            <Eyebrow>Precios</Eyebrow>
            <h2
              className="mt-3"
              style={{
                fontFamily: fontSerif,
                fontWeight: 600,
                color: GARNET_DEEP,
                fontSize: 'clamp(2.1rem, 4.4vw, 3rem)',
                lineHeight: 1.08,
                letterSpacing: '-0.025em',
              }}
            >
              Un precio. <Accent>Todo incluido.</Accent>
            </h2>
            <p
              className="mx-auto mt-5 max-w-lg"
              style={{
                fontFamily: fontSans,
                fontSize: '15.5px',
                lineHeight: 1.55,
                color: SUBTITLE_GRAY,
              }}
            >
              Sustituye 10 herramientas que costarían{' '}
              <strong style={{ color: GARNET_DEEP }}>
                {STACK_TOTAL}€/mes
              </strong>{' '}
              por separado. WildsLaunch lo unifica todo. Empieza con 30
              días de prueba sin coste.
            </p>
          </header>

          {/* Tarjetas */}
          <div className="mx-auto grid max-w-4xl items-stretch gap-6 md:grid-cols-2">
            {PRICING.map((p) => {
              const isHi = p.highlight
              const bg = isHi ? GARNET_DEEP : '#FFFFFF'
              const text = isHi ? '#FFFFFF' : GARNET_INK
              const muted = isHi ? 'rgba(255,255,255,0.72)' : SUBTITLE_GRAY
              const divider = isHi
                ? 'rgba(255,255,255,0.16)'
                : HAIRLINE_SOFT
              return (
                <div
                  key={p.name}
                  className="relative flex flex-col"
                  style={{
                    backgroundColor: bg,
                    border: isHi
                      ? '1px solid transparent'
                      : `1px solid ${HAIRLINE}`,
                    borderRadius: '16px',
                    padding: '34px 30px 30px',
                    boxShadow: isHi
                      ? '0 32px 60px -28px rgba(107,26,26,0.45), 0 12px 30px -16px rgba(107,26,26,0.20)'
                      : '0 1px 0 rgba(107,26,26,0.04)',
                    color: text,
                  }}
                >
                  {/* Header del card */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3
                        style={{
                          fontFamily: fontSerif,
                          fontWeight: 600,
                          color: isHi ? '#FFFFFF' : GARNET_DEEP,
                          fontSize: '22px',
                          lineHeight: 1,
                          letterSpacing: '-0.01em',
                        }}
                      >
                        {p.name}
                      </h3>
                      <p
                        className="mt-2"
                        style={{
                          fontFamily: fontSans,
                          fontSize: '13.5px',
                          lineHeight: 1.5,
                          color: muted,
                          maxWidth: '28ch',
                        }}
                      >
                        {p.tagline}
                      </p>
                    </div>
                    {isHi && (
                      <span
                        className="rounded-full px-2.5 py-1"
                        style={{
                          backgroundColor: '#FFFFFF',
                          color: GARNET_DEEP,
                          fontFamily: fontSans,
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

                  {/* Precio */}
                  <div className="mt-7 flex items-baseline gap-1.5">
                    <span
                      style={{
                        fontFamily: fontSerif,
                        fontWeight: 600,
                        fontSize: '52px',
                        lineHeight: 1,
                        letterSpacing: '-0.03em',
                        color: isHi ? '#FFFFFF' : GARNET_DEEP,
                      }}
                    >
                      {p.price}
                    </span>
                    <span
                      style={{
                        fontFamily: fontSans,
                        fontSize: '15px',
                        color: muted,
                      }}
                    >
                      {p.period}
                    </span>
                  </div>
                  <p
                    className="mt-2"
                    style={{
                      fontFamily: fontSans,
                      fontSize: '12.5px',
                      color: muted,
                    }}
                  >
                    Facturación mensual · Sin permanencia
                  </p>

                  {/* CTA arriba (decisión rápida) */}
                  <div className="mt-7">
                    <Link
                      href={`/api/checkout?plan=${p.name.toLowerCase()}`}
                      className="block w-full rounded-md px-5 py-3 text-center text-[14px] font-semibold transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: isHi ? '#FFFFFF' : GARNET_DEEP,
                        color: isHi ? GARNET_DEEP : '#FFFFFF',
                        textDecoration: 'none',
                        letterSpacing: '-0.005em',
                      }}
                    >
                      {p.cta}
                    </Link>
                    <p
                      className="mt-2.5 text-center"
                      style={{
                        fontSize: '11.5px',
                        color: muted,
                        letterSpacing: '0.01em',
                      }}
                    >
                      30 días gratis · No se cobra hasta el día 31
                    </p>
                  </div>

                  {/* Divider */}
                  <div
                    className="my-7"
                    style={{ borderTop: `1px solid ${divider}` }}
                  />

                  {/* Features */}
                  <ul
                    className="space-y-2.5"
                    style={{
                      fontFamily: fontSans,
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
                          stroke={isHi ? '#FFFFFF' : GARNET_DEEP}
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

          {/* Trust row */}
          <div
            className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-4"
            style={{
              fontFamily: fontSans,
              fontSize: '12.5px',
              color: SUBTITLE_GRAY,
              lineHeight: 1.4,
            }}
          >
            {[
              {
                title: '30 días sin coste',
                subtitle: 'Cancela y no facturamos nada.',
                icon: (
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                ),
              },
              {
                title: 'Cancela en un clic',
                subtitle: 'Sin llamadas ni formularios.',
                icon: (
                  <>
                    <circle cx="12" cy="12" r="9" />
                    <path d="m9 12 2 2 4-4" />
                  </>
                ),
              },
              {
                title: 'Pago seguro',
                subtitle: 'Procesado por Polar (PCI-DSS).',
                icon: (
                  <>
                    <rect x="3" y="6" width="18" height="13" rx="2" />
                    <path d="M3 10h18" />
                  </>
                ),
              },
              {
                title: 'Facturación en la UE',
                subtitle: 'IVA gestionado, factura legal.',
                icon: (
                  <>
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <path d="M14 2v6h6" />
                  </>
                ),
              },
            ].map((b, i) => (
              <div
                key={i}
                className="flex items-start gap-3 rounded-lg p-3"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.5)',
                  border: `1px solid ${HAIRLINE_SOFT}`,
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={GARNET_DEEP}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                  style={{ flexShrink: 0, marginTop: '1px' }}
                >
                  {b.icon}
                </svg>
                <div>
                  <div
                    style={{
                      fontWeight: 600,
                      color: GARNET_DEEP,
                      fontSize: '13px',
                    }}
                  >
                    {b.title}
                  </div>
                  <div className="mt-0.5">{b.subtitle}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Stack comparison */}
          <div
            className="mx-auto mt-12 max-w-4xl rounded-2xl p-8"
            style={{
              backgroundColor: '#FFFFFF',
              border: `1px solid ${HAIRLINE}`,
            }}
          >
            <div className="grid items-start gap-8 md:grid-cols-[1fr_auto_1fr]">
              <div>
                <Eyebrow>Stack tradicional</Eyebrow>
                <p
                  className="mt-2"
                  style={{
                    fontFamily: fontSerif,
                    fontWeight: 600,
                    color: GARNET_DEEP,
                    fontSize: '20px',
                    lineHeight: 1.15,
                    letterSpacing: '-0.015em',
                  }}
                >
                  10 herramientas distintas
                </p>
                <p
                  className="mt-1"
                  style={{
                    fontFamily: fontSerif,
                    fontWeight: 600,
                    color: SUBTITLE_GRAY,
                    fontSize: '30px',
                    letterSpacing: '-0.025em',
                    textDecoration: 'line-through',
                    textDecorationThickness: '2px',
                    textDecorationColor: 'rgba(107,26,26,0.4)',
                    opacity: 0.85,
                  }}
                >
                  {STACK_TOTAL}€/mes
                </p>
                <ul
                  className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5"
                  style={{
                    fontFamily: fontSans,
                    fontSize: '12px',
                    color: SUBTITLE_GRAY,
                    lineHeight: 1.4,
                    listStyle: 'none',
                    padding: 0,
                  }}
                >
                  {STACK_TOOLS.map((t) => (
                    <li key={t.name} className="flex justify-between gap-2">
                      <span style={{ color: GARNET_INK, fontWeight: 500 }}>
                        {t.name}
                      </span>
                      <span>{t.cost}€</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Arrow */}
              <div className="hidden md:flex items-center justify-center pt-12">
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={GARNET_DEEP}
                  strokeWidth={1.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </div>

              <div>
                <Eyebrow>WildsLaunch</Eyebrow>
                <p
                  className="mt-2"
                  style={{
                    fontFamily: fontSerif,
                    fontWeight: 600,
                    color: GARNET_DEEP,
                    fontSize: '20px',
                    lineHeight: 1.15,
                    letterSpacing: '-0.015em',
                  }}
                >
                  Una sola plataforma
                </p>
                <p
                  className="mt-1"
                  style={{
                    fontFamily: fontSerif,
                    fontWeight: 600,
                    color: GARNET_DEEP,
                    fontSize: '38px',
                    letterSpacing: '-0.03em',
                    lineHeight: 1,
                  }}
                >
                  desde 97€<span style={{ fontSize: '18px', color: SUBTITLE_GRAY, fontWeight: 500 }}>/mes</span>
                </p>
                <p
                  className="mt-3"
                  style={{
                    fontFamily: fontSans,
                    fontSize: '14px',
                    color: SUBTITLE_GRAY,
                    lineHeight: 1.55,
                  }}
                >
                  Avatar, oferta, marca, slides, landings, captación,
                  WhatsApp, email y CRM — unificados, conectados y
                  generados con IA.
                </p>
                <div
                  className="mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5"
                  style={{
                    backgroundColor: 'rgba(107,26,26,0.08)',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: GARNET_DEEP,
                    letterSpacing: '-0.005em',
                  }}
                >
                  <span style={{ fontSize: '14px' }}>↓</span>
                  Ahorras {STACK_TOTAL - 97}€/mes
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────── */}
      <section id="faq" className="px-6 py-24">
        <div className="mx-auto max-w-3xl">
          <header className="mb-12 text-center">
            <Eyebrow>FAQ</Eyebrow>
            <h2
              className="mt-3"
              style={{
                fontFamily: fontSerif,
                fontWeight: 600,
                color: GARNET_DEEP,
                fontSize: 'clamp(1.9rem, 4vw, 2.6rem)',
                lineHeight: 1.12,
                letterSpacing: '-0.02em',
              }}
            >
              Preguntas frecuentes
            </h2>
            <p
              className="mx-auto mt-4 max-w-md"
              style={{
                fontFamily: fontSans,
                fontSize: '14px',
                lineHeight: 1.6,
                color: SUBTITLE_GRAY,
              }}
            >
              ¿No encuentras lo que buscas? Escríbenos a{' '}
              <a
                href="mailto:hola@wildslaunch.com"
                style={{
                  color: GARNET_DEEP,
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

      {/* ── CTA FINAL ────────────────────────────────────────────── */}
      <section
        className="px-6 py-24"
        style={{ backgroundColor: SECTION_BG_ALT }}
      >
        <div className="mx-auto max-w-3xl text-center">
          <SectionTitle size="lg">
            Tu próximo lanzamiento empieza <Accent>hoy.</Accent>
          </SectionTitle>
          <p
            className="mx-auto mt-5 max-w-xl"
            style={{
              fontFamily: fontSans,
              fontSize: '15.5px',
              lineHeight: 1.6,
              color: SUBTITLE_GRAY,
            }}
          >
            Regístrate en menos de un minuto. Genera tu primer
            lanzamiento en menos de una hora.
          </p>
          <div className="mt-9">
            <Link
              href="/api/checkout?plan=professional"
              className="inline-flex items-center justify-center rounded-md px-6 py-3 text-[14px] font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: GARNET_DEEP,
                color: '#FFFFFF',
                textDecoration: 'none',
                letterSpacing: '-0.005em',
              }}
            >
              Empezar 30 días gratis
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────── */}
      <footer
        className="px-6 py-12"
        style={{ borderTop: `1px solid ${HAIRLINE_SOFT}` }}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <Link
              href="/"
              style={{
                fontFamily: fontSerif,
                fontWeight: 600,
                fontSize: '17px',
                color: GARNET_DEEP,
                letterSpacing: '-0.015em',
                textDecoration: 'none',
              }}
            >
              WildsLaunch
            </Link>
            <p
              className="mt-1"
              style={{
                fontSize: '12px',
                color: SUBTITLE_GRAY,
              }}
            >
              © 2026 WildsLaunch. Todos los derechos reservados.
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
            color: ${SUBTITLE_GRAY};
            text-decoration: none;
            transition: color 0.15s ease;
          }
          .footer-link:hover { color: ${GARNET_DEEP}; }
        `}</style>
      </footer>
    </div>
  )
}
