import Link from 'next/link'
import { HomeFaq } from '@/features/marketing/components/HomeFaq'
import { HomeFeatureCard } from '@/features/marketing/components/HomeFeatureCard'

/**
 * Landing pública en `/` — pantalla de entrada para nuevos usuarios.
 *
 * Inspirada en el ejemplo de Polaris (carpeta "EJEMPLO WEB ENTRADA")
 * pero adaptada al brandbook WildsLaunch: fondo crema #F0EBE1, granate
 * profundo #6B1A1A, Playfair Display para titulares + Caveat italic
 * para palabras clave, Lato para body. CTA principal: "Empieza gratis"
 * con 30 días del plan Pro sin tarjeta.
 */

const PAGE_BG = '#F0EBE1'
const GARNET_DEEP = '#6B1A1A'
const GARNET_BORDER = '#7B2D2D'
const GARNET_ROSE = '#A85565'
const CARD_BG = '#DCCFB4'
const SUBTITLE_GRAY = '#6E6258'

const fontSerif = "'Playfair Display', Georgia, serif"
const fontScript = "'Caveat', 'Pacifico', cursive"
const fontSans = "'Inter', 'Lato', system-ui, sans-serif"

const FEATURES = [
  {
    icon: '🎯',
    title: 'Avatar + Oferta',
    description:
      'Define a quién le vendes y qué prometes. La IA escribe la oferta completa en 7 bloques listos.',
  },
  {
    icon: '🖼️',
    title: 'Brandbook + Logo',
    description:
      'Logo, paleta, tipografía y moodboard generados con IA en minutos. Listo para usar en redes.',
  },
  {
    icon: '🎬',
    title: 'Slides del Evento',
    description:
      'Diapositivas para tu evento gratuito completas — gancho, contenido, oferta y CTA.',
  },
  {
    icon: '📄',
    title: 'Landings de captación y venta',
    description:
      'Páginas web profesionales generadas automáticamente con tu marca y tu oferta.',
  },
  {
    icon: '📲',
    title: 'Captación en redes',
    description:
      '5 reels con guion, 3 anuncios para Meta Ads y calendario de 7 días — todo adaptado a tu avatar.',
  },
  {
    icon: '💬',
    title: 'Calentamiento WhatsApp',
    description:
      '7 encuestas + secuencia de mensajes pre-evento, evento, carrito y cierre. Copy listo para enviar.',
  },
  {
    icon: '📧',
    title: 'Email Marketing',
    description:
      'Secuencias automáticas de email para captar leads y vender después del evento.',
  },
  {
    icon: '📊',
    title: 'CRM + Métricas',
    description:
      'Leads, pipeline de venta y métricas de tu lanzamiento en un solo panel.',
  },
]

const PRICING = [
  {
    name: 'Starter',
    price: '97€',
    period: '/mes',
    icon: '✶',
    highlight: false,
    description: 'Para tu primer lanzamiento.',
    features: [
      '1 lanzamiento activo',
      'Avatar + Oferta con IA',
      'Landing de captación y venta',
      'Brandbook + Logo',
      'Slides del Evento',
      'Email Marketing básico',
      'CRM de leads',
    ],
    cta: 'Empieza gratis 30 días',
  },
  {
    name: 'Professional',
    price: '147€',
    period: '/mes',
    icon: '✦',
    highlight: true,
    description: 'Para escalar y vender en grande.',
    features: [
      'Todo lo de Starter +',
      '3 lanzamientos simultáneos',
      'Captación en redes con IA (reels + ads + calendario)',
      'Calentamiento WhatsApp (encuestas + secuencia)',
      'Métricas avanzadas + tests A/B',
      'Soporte prioritario',
    ],
    cta: 'Empieza gratis 30 días',
  },
  {
    name: 'Corporate',
    price: 'ad-hoc',
    period: '',
    icon: '✧',
    highlight: false,
    description: 'Equipos y agencias con varios clientes.',
    features: [
      'Lanzamientos ilimitados',
      'Mentoría 1:1 + estrategia',
      'IA entrenada con tus PDFs propios',
      'Onboarding asistido + SLA',
      'API e integraciones a medida',
    ],
    cta: 'Hablar con el equipo',
  },
]

const FAQ = [
  {
    q: '¿La prueba de 30 días es realmente gratis?',
    a: 'Sí. No te pedimos tarjeta al registrarte. Puedes usar todo el plan Professional durante 30 días. Al terminar, eliges si quieres pasar a un plan de pago o no — no hacemos cargos automáticos sin tu consentimiento.',
  },
  {
    q: '¿Cómo accedo a WildsLaunch?',
    a: 'Pulsas "Empieza gratis" arriba, te registras con tu email o con Google en 30 segundos y entras directo al onboarding guiado.',
  },
  {
    q: '¿Necesito conocimientos técnicos?',
    a: 'No. WildsLaunch está diseñada para creadores, coaches y expertos sin background técnico. La IA hace el trabajo pesado, tú solo respondes preguntas sobre tu negocio.',
  },
  {
    q: '¿Puedo cancelar en cualquier momento?',
    a: 'Sí. Cancelas con un click desde tu panel. Sin permanencias ni penalizaciones. Si cancelas, conservas el acceso hasta el final del mes ya pagado.',
  },
  {
    q: '¿Qué tipo de negocios pueden usar WildsLaunch?',
    a: 'Cualquier negocio que venda conocimiento: cursos, mentorías, formaciones, programas, comunidades, ebooks, membresías. Si vendes lo que sabes, WildsLaunch te encaja.',
  },
  {
    q: '¿Mis datos están seguros?',
    a: 'Sí. Tu información se guarda con cifrado, autenticación con Google OAuth y Row-Level Security en base de datos. No vendemos ni compartimos tus datos.',
  },
  {
    q: '¿Puedo importar mi marca actual?',
    a: 'Sí. Si ya tienes logo, colores y tipografía, puedes subirlos en el onboarding. Si no los tienes, la IA te los genera y eliges entre 5 propuestas.',
  },
  {
    q: '¿Y si necesito ayuda personalizada?',
    a: 'El plan Professional incluye soporte prioritario. El plan Corporate incluye mentoría 1:1 y estrategia con nuestro equipo. Escríbenos a hola@wildslaunch.com.',
  },
]

export default function Home() {
  return (
    <div
      data-ob-canvas
      style={{
        backgroundColor: PAGE_BG,
        fontFamily: fontSans,
        color: '#2A1F1B',
      }}
    >
      {/* ── NAVBAR ──────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-50 border-b"
        style={{
          borderColor: 'rgba(107,26,26,0.08)',
          backgroundColor: 'rgba(240,235,225,0.85)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              fontSize: '22px',
              color: GARNET_DEEP,
              letterSpacing: '-0.01em',
              textDecoration: 'none',
            }}
          >
            WildsLaunch
          </Link>
          <div className="hidden items-center gap-7 sm:flex">
            <a
              href="#features"
              className="text-[13.5px] font-medium"
              style={{ color: SUBTITLE_GRAY, textDecoration: 'none' }}
            >
              Funcionalidades
            </a>
            <a
              href="#pricing"
              className="text-[13.5px] font-medium"
              style={{ color: SUBTITLE_GRAY, textDecoration: 'none' }}
            >
              Precios
            </a>
            <a
              href="#faq"
              className="text-[13.5px] font-medium"
              style={{ color: SUBTITLE_GRAY, textDecoration: 'none' }}
            >
              FAQ
            </a>
            <Link
              href="/login"
              className="text-[13.5px] font-medium"
              style={{ color: GARNET_DEEP, textDecoration: 'none' }}
            >
              Login
            </Link>
          </div>
          <Link
            href="/signup"
            className="rounded-full px-5 py-2.5 text-[13px] font-bold transition-all"
            style={{
              backgroundColor: GARNET_DEEP,
              color: '#FFFFFF',
              textDecoration: 'none',
            }}
          >
            Empieza gratis
          </Link>
        </nav>
      </header>

      {/* ── HERO ────────────────────────────────────────────────── */}
      <section className="px-6 py-20 text-center sm:py-28">
        <div className="mx-auto max-w-4xl">
          <p
            style={{
              fontFamily: fontSans,
              fontSize: '11.5px',
              fontWeight: 700,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: GARNET_DEEP,
              opacity: 0.85,
            }}
          >
            La plataforma todo-en-uno para lanzamientos digitales
          </p>
          <h1
            className="mt-5"
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              color: GARNET_DEEP,
              fontSize: 'clamp(2.4rem, 5.4vw, 4.2rem)',
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
            }}
          >
            Lanza tu negocio digital{' '}
            <span
              style={{
                fontFamily: fontScript,
                fontWeight: 600,
                fontStyle: 'italic',
                fontSize: '1.18em',
                color: GARNET_ROSE,
              }}
            >
              salvaje.
            </span>
          </h1>
          <p
            className="mx-auto mt-7 max-w-2xl"
            style={{
              fontFamily: fontSans,
              fontSize: '16.5px',
              lineHeight: 1.6,
              color: SUBTITLE_GRAY,
            }}
          >
            Avatar, oferta, marca, slides, landings, captación, WhatsApp,
            emails y CRM — todo generado con IA desde un onboarding guiado.
            Diseñado para creadores, coaches y expertos que quieren vivir
            de lo que saben.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Link
              href="/signup"
              className="rounded-full px-7 py-3.5 text-[14px] font-bold transition-all"
              style={{
                backgroundColor: GARNET_DEEP,
                color: '#FFFFFF',
                textDecoration: 'none',
                boxShadow: '0 8px 22px -10px rgba(107,26,26,0.55)',
              }}
            >
              Empieza gratis 30 días →
            </Link>
            <Link
              href="#pricing"
              className="rounded-full px-7 py-3.5 text-[14px] font-bold transition-all"
              style={{
                background: 'transparent',
                border: `1.5px solid ${GARNET_BORDER}`,
                color: GARNET_DEEP,
                textDecoration: 'none',
              }}
            >
              Ver precios
            </Link>
          </div>
          <p
            className="mt-4"
            style={{
              fontFamily: fontSans,
              fontSize: '12.5px',
              color: SUBTITLE_GRAY,
              opacity: 0.85,
            }}
          >
            Sin tarjeta · Cancela cuando quieras · Soporte en español
          </p>
        </div>
      </section>

      {/* ── FEATURES GRID ────────────────────────────────────────── */}
      <section id="features" className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <header className="mb-12 text-center">
            <p
              style={{
                fontFamily: fontSans,
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: GARNET_DEEP,
                opacity: 0.85,
              }}
            >
              Funcionalidades
            </p>
            <h2
              className="mt-3"
              style={{
                fontFamily: fontSerif,
                fontWeight: 700,
                color: GARNET_DEEP,
                fontSize: 'clamp(1.9rem, 4vw, 2.8rem)',
                lineHeight: 1.15,
                letterSpacing: '-0.01em',
              }}
            >
              Tu lanzamiento entero,{' '}
              <span
                style={{
                  fontFamily: fontScript,
                  fontWeight: 600,
                  fontStyle: 'italic',
                  fontSize: '1.18em',
                  color: GARNET_ROSE,
                }}
              >
                un solo sitio.
              </span>
            </h2>
            <p
              className="mx-auto mt-4 max-w-2xl"
              style={{
                fontFamily: fontSans,
                fontSize: '15px',
                lineHeight: 1.55,
                color: SUBTITLE_GRAY,
              }}
            >
              Sustituye 10 herramientas distintas con una sola plataforma.
              Sin desarrollos externos, sin coste técnico adicional.
            </p>
          </header>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <HomeFeatureCard
                key={f.title}
                icon={f.icon}
                title={f.title}
                description={f.description}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── SECCIÓN FRANKENSTEIN ────────────────────────────────── */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              color: GARNET_DEEP,
              fontSize: 'clamp(1.9rem, 4vw, 2.8rem)',
              lineHeight: 1.15,
            }}
          >
            Deja de pagar mil softwares,{' '}
            <span
              style={{
                fontFamily: fontScript,
                fontWeight: 600,
                fontStyle: 'italic',
                fontSize: '1.18em',
                color: GARNET_ROSE,
              }}
            >
              usa solo uno.
            </span>
          </h2>
          <p
            className="mx-auto mt-6 max-w-xl"
            style={{
              fontFamily: fontSans,
              fontSize: '15.5px',
              lineHeight: 1.7,
              color: SUBTITLE_GRAY,
            }}
          >
            Si usas una herramienta para los emails, otra para tus landings,
            otra para vender, otra para organizar a tus alumnos o clientes,
            otra para gestionar tu base de datos…
          </p>
          <p
            className="mx-auto mt-4 max-w-xl"
            style={{
              fontFamily: fontSerif,
              fontStyle: 'italic',
              fontSize: '17px',
              lineHeight: 1.65,
              color: GARNET_DEEP,
              fontWeight: 600,
            }}
          >
            Si es así, no tienes un negocio.
            <br />
            Tienes un Frankenstein digital.
          </p>
          <p
            className="mx-auto mt-4"
            style={{
              fontFamily: fontSans,
              fontSize: '15.5px',
              color: SUBTITLE_GRAY,
            }}
          >
            WildsLaunch lo cambia todo.
          </p>
          <div className="mt-8">
            <Link
              href="/signup"
              className="inline-block rounded-full px-7 py-3.5 text-[14px] font-bold"
              style={{
                backgroundColor: GARNET_DEEP,
                color: '#FFFFFF',
                textDecoration: 'none',
                boxShadow: '0 8px 22px -10px rgba(107,26,26,0.55)',
              }}
            >
              Empieza gratis 30 días →
            </Link>
          </div>
        </div>
      </section>

      {/* ── PRICING ─────────────────────────────────────────────── */}
      <section id="pricing" className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <header className="mb-12 text-center">
            <p
              style={{
                fontFamily: fontSans,
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: GARNET_DEEP,
                opacity: 0.85,
              }}
            >
              Precios
            </p>
            <h2
              className="mt-3"
              style={{
                fontFamily: fontSerif,
                fontWeight: 700,
                color: GARNET_DEEP,
                fontSize: 'clamp(1.9rem, 4vw, 2.8rem)',
                lineHeight: 1.15,
              }}
            >
              Empieza ahora,{' '}
              <span
                style={{
                  fontFamily: fontScript,
                  fontWeight: 600,
                  fontStyle: 'italic',
                  fontSize: '1.18em',
                  color: GARNET_ROSE,
                }}
              >
                es gratis.
              </span>
            </h2>
            <p
              className="mx-auto mt-4 max-w-xl"
              style={{
                fontFamily: fontSans,
                fontSize: '15px',
                lineHeight: 1.55,
                color: SUBTITLE_GRAY,
              }}
            >
              Prueba WildsLaunch durante 30 días <strong>gratis</strong>.
              Cancelas cuando quieras. No te cobramos nada si decides que
              no es para ti. Sin preguntas.
            </p>
          </header>

          <div className="grid gap-5 md:grid-cols-3">
            {PRICING.map((p) => (
              <div
                key={p.name}
                className="relative flex flex-col"
                style={{
                  backgroundColor: p.highlight ? CARD_BG : '#FFFFFF',
                  border: p.highlight
                    ? `2px solid ${GARNET_DEEP}`
                    : `1.5px solid ${GARNET_BORDER}`,
                  borderRadius: '20px',
                  padding: 'clamp(24px, 3vw, 32px)',
                  boxShadow: p.highlight
                    ? '0 18px 40px -22px rgba(107,26,26,0.32)'
                    : 'none',
                }}
              >
                {p.highlight && (
                  <span
                    className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1"
                    style={{
                      backgroundColor: GARNET_DEEP,
                      color: '#FFFFFF',
                      fontFamily: fontSans,
                      fontSize: '10.5px',
                      fontWeight: 700,
                      letterSpacing: '0.14em',
                      textTransform: 'uppercase',
                    }}
                  >
                    Más popular
                  </span>
                )}
                <div
                  style={{
                    fontSize: '28px',
                    color: GARNET_ROSE,
                    marginBottom: '12px',
                  }}
                >
                  {p.icon}
                </div>
                <h3
                  style={{
                    fontFamily: fontSerif,
                    fontWeight: 700,
                    color: GARNET_DEEP,
                    fontSize: '22px',
                    letterSpacing: '-0.005em',
                  }}
                >
                  {p.name}
                </h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span
                    style={{
                      fontFamily: fontSerif,
                      fontWeight: 700,
                      color: GARNET_DEEP,
                      fontSize: '38px',
                      lineHeight: 1,
                    }}
                  >
                    {p.price}
                  </span>
                  <span
                    style={{
                      fontFamily: fontSans,
                      fontSize: '13px',
                      color: SUBTITLE_GRAY,
                    }}
                  >
                    {p.period}
                  </span>
                </div>
                <p
                  className="mt-2"
                  style={{
                    fontFamily: fontSans,
                    fontStyle: 'italic',
                    fontSize: '13px',
                    color: SUBTITLE_GRAY,
                  }}
                >
                  {p.description}
                </p>
                <ul
                  className="mt-6 space-y-2.5"
                  style={{
                    fontFamily: fontSans,
                    fontSize: '13.5px',
                    color: '#2A1F1B',
                    listStyle: 'none',
                    padding: 0,
                    margin: 0,
                    lineHeight: 1.5,
                  }}
                >
                  {p.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span style={{ color: GARNET_ROSE, fontWeight: 700 }}>
                        ✓
                      </span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-7">
                  <Link
                    href={
                      p.name === 'Corporate'
                        ? 'mailto:hola@wildslaunch.com'
                        : '/signup'
                    }
                    className="block w-full rounded-full px-5 py-3 text-center text-[13px] font-bold transition-all"
                    style={{
                      backgroundColor: p.highlight ? GARNET_DEEP : '#FFFFFF',
                      color: p.highlight ? '#FFFFFF' : GARNET_DEEP,
                      border: p.highlight
                        ? 'none'
                        : `1.5px solid ${GARNET_BORDER}`,
                      textDecoration: 'none',
                      boxShadow: p.highlight
                        ? '0 6px 18px -8px rgba(107,26,26,0.55)'
                        : 'none',
                    }}
                  >
                    {p.cta}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────── */}
      <section id="faq" className="px-6 py-20">
        <div className="mx-auto max-w-3xl">
          <header className="mb-10">
            <h2
              style={{
                fontFamily: fontSerif,
                fontWeight: 700,
                color: GARNET_DEEP,
                fontSize: 'clamp(2.2rem, 5vw, 3.4rem)',
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
              }}
            >
              FAQ
            </h2>
          </header>
          <HomeFaq items={FAQ} />
        </div>
      </section>

      {/* ── CTA FINAL ───────────────────────────────────────────── */}
      <section className="px-6 py-20 text-center">
        <div className="mx-auto max-w-3xl">
          <h2
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              color: GARNET_DEEP,
              fontSize: 'clamp(2rem, 4.4vw, 3.2rem)',
              lineHeight: 1.1,
            }}
          >
            Tu próximo lanzamiento empieza{' '}
            <span
              style={{
                fontFamily: fontScript,
                fontWeight: 600,
                fontStyle: 'italic',
                fontSize: '1.18em',
                color: GARNET_ROSE,
              }}
            >
              hoy.
            </span>
          </h2>
          <p
            className="mx-auto mt-5 max-w-xl"
            style={{
              fontFamily: fontSans,
              fontSize: '15.5px',
              lineHeight: 1.6,
              color: SUBTITLE_GRAY,
            }}
          >
            Regístrate en 30 segundos. Genera tu primer lanzamiento en
            menos de una hora.
          </p>
          <div className="mt-8">
            <Link
              href="/signup"
              className="inline-block rounded-full px-8 py-4 text-[14.5px] font-bold"
              style={{
                backgroundColor: GARNET_DEEP,
                color: '#FFFFFF',
                textDecoration: 'none',
                boxShadow: '0 10px 28px -10px rgba(107,26,26,0.55)',
              }}
            >
              Empieza gratis 30 días →
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────── */}
      <footer
        className="border-t px-6 py-10"
        style={{ borderColor: 'rgba(107,26,26,0.10)' }}
      >
        <div className="mx-auto max-w-6xl flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <Link
            href="/"
            style={{
              fontFamily: fontSerif,
              fontWeight: 700,
              fontSize: '18px',
              color: GARNET_DEEP,
              textDecoration: 'none',
            }}
          >
            WildsLaunch
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <a
              href="#features"
              style={{
                color: SUBTITLE_GRAY,
                fontSize: '12.5px',
                textDecoration: 'none',
              }}
            >
              Funcionalidades
            </a>
            <a
              href="#pricing"
              style={{
                color: SUBTITLE_GRAY,
                fontSize: '12.5px',
                textDecoration: 'none',
              }}
            >
              Precios
            </a>
            <a
              href="#faq"
              style={{
                color: SUBTITLE_GRAY,
                fontSize: '12.5px',
                textDecoration: 'none',
              }}
            >
              FAQ
            </a>
            <Link
              href="/login"
              style={{
                color: SUBTITLE_GRAY,
                fontSize: '12.5px',
                textDecoration: 'none',
              }}
            >
              Login
            </Link>
            <a
              href="mailto:hola@wildslaunch.com"
              style={{
                color: SUBTITLE_GRAY,
                fontSize: '12.5px',
                textDecoration: 'none',
              }}
            >
              hola@wildslaunch.com
            </a>
          </div>
          <p style={{ color: SUBTITLE_GRAY, fontSize: '11.5px' }}>
            © 2026 WildsLaunch · Hecho con cariño en España
          </p>
        </div>
      </footer>
    </div>
  )
}
