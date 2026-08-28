import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getMyProfile } from '@/lib/supabase/profile'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getMyProfile()

  if (!profile?.onboarded_at) redirect('/onboarding')

  const launch = await getActiveLaunchServer()

  // Las metricas del lanzamiento viven en launch_results, que es donde
  // se registran los datos reales de la campaña. Antes estaban escritas
  // a mano con un guion y no leian nada.
  const { data: resultado } = launch
    ? await supabase
        .from('launch_results')
        .select('leads, asistentes, llamadas, ventas, facturacion, inversion_ads, visitas_landing, cpl, objetivo_ventas, objetivo_facturacion')
        .eq('launch_id', launch.id)
        .maybeSingle()
    : { data: null }

  let ofertaCount = 0
  let avatarCount = 0
  let slidesCount = 0
  let whatsappCount = 0
  if (launch) {
    const [{ data: oferta }, { data: avatar }, { data: deck }, { count: waCount }] =
      await Promise.all([
        supabase
          .from('ofertas')
          .select('headline, problema, solucion, incluye, escasez_urgencia_garantia, nombre_evento, cta, validacion')
          .eq('launch_id', launch.id)
          .maybeSingle(),
        supabase
          .from('avatars')
          .select('cliente_ideal, tu_autoridad')
          .eq('launch_id', launch.id)
          .maybeSingle(),
        supabase
          .from('slide_decks')
          .select('id, status')
          .eq('launch_id', launch.id)
          .maybeSingle(),
        supabase
          .from('whatsapp_messages')
          .select('id', { count: 'exact', head: true })
          .eq('launch_id', launch.id),
      ])

    if (oferta) {
      ofertaCount = [
        oferta.headline, oferta.problema, oferta.solucion,
        Array.isArray(oferta.incluye) && oferta.incluye.length > 0 ? '1' : null,
        oferta.escasez_urgencia_garantia, oferta.nombre_evento, oferta.cta, oferta.validacion,
      ].filter((v) => v && String(v).trim().length > 0).length
    }
    if (avatar) {
      avatarCount = [
        avatar.cliente_ideal && Object.keys(avatar.cliente_ideal).length > 0 ? '1' : null,
        avatar.tu_autoridad && Object.keys(avatar.tu_autoridad).length > 0 ? '1' : null,
      ].filter(Boolean).length
    }
    if (deck && deck.status === 'ready') {
      // Contamos slides para mostrar progreso real
      const { count } = await supabase
        .from('slides')
        .select('id', { count: 'exact', head: true })
        .eq('deck_id', deck.id as string)
      slidesCount = count ?? 0
    }
    whatsappCount = waCount ?? 0
  }

  const daysToEvent = launch?.event_date
    ? Math.max(0, Math.ceil((new Date(launch.event_date).getTime() - Date.now()) / 86_400_000))
    : null

  // MVP free: 5 tareas chequeables + 1 manual ("llamamiento en redes").
  // El onboarding cuenta como 1 done (si llegaste aquí, lo completaste).
  const ofertaDone = ofertaCount >= 8
  const avatarDone = avatarCount >= 2
  const slidesDone = slidesCount >= 30  // 30+ slides = deck completo
  const whatsappDone = whatsappCount >= 5  // mín. 5 mensajes generados
  const checklistDone = [true, ofertaDone, avatarDone, slidesDone, whatsappDone].filter(Boolean).length
  const progressPct = Math.round((checklistDone / 5) * 100)

  return (
    <>
      <div className="mx-auto max-w-6xl">
        {launch && (
          <>
            {/* ---------------------------------------------------------
                LOS NÚMEROS DEL LANZAMIENTO
                Dos niveles. Arriba lo que decide si el lanzamiento es
                rentable. Abajo los ratios que explican POR QUÉ. Un solo
                panel, separados por un filete, no dos cajas pegadas.
                --------------------------------------------------------- */}
            <section className="mb-6 rounded-2xl border border-neutral-200/80 bg-cream px-8 py-7 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_40px_-16px_rgba(36,75,75,0.10)]">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                  Los números de tu lanzamiento
                </h2>
                <span className="text-[12px] font-semibold text-salvaje">
                  {daysToEvent === null
                    ? 'sin fecha de evento'
                    : daysToEvent === 0
                      ? 'El evento es HOY'
                      : daysToEvent > 0
                        ? `Faltan ${daysToEvent} días para el evento`
                        : 'Evento celebrado'}
                </span>
              </div>

              {/* Nivel 1 · lo que decide si es rentable */}
              <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
                <Cifra
                  etiqueta="Inversión"
                  valor={fmtEur(resultado?.inversion_ads)}
                  apoyo="en publicidad"
                />
                <Cifra
                  etiqueta="Personas captadas"
                  valor={fmtNum(resultado?.leads)}
                  apoyo="registradas al evento"
                />
                <Cifra
                  etiqueta="Coste por persona"
                  valor={fmtEur(resultado?.cpl, 2)}
                  apoyo="cada registro"
                />
                <Cifra
                  etiqueta="Facturado"
                  valor={fmtEur(resultado?.facturacion)}
                  apoyo={
                    resultado?.objetivo_facturacion != null
                      ? `tu objetivo, ${fmtEur(resultado.objetivo_facturacion)}`
                      : 'al cerrar el carrito'
                  }
                  destacado
                />
              </div>

              <div className="my-7 h-px bg-neutral-200/70" />

              {/* Nivel 2 · los ratios que explican por qué */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
                <Ratio
                  etiqueta="Conversión de la web"
                  valor={pctDe(resultado?.leads, resultado?.visitas_landing)}
                  apoyo={
                    resultado?.visitas_landing
                      ? `${fmtNum(resultado.visitas_landing)} visitas`
                      : 'faltan las visitas'
                  }
                />
                <Ratio
                  etiqueta="Asistencia al evento"
                  valor={pctDe(resultado?.asistentes, resultado?.leads)}
                  apoyo={
                    resultado?.asistentes
                      ? `${fmtNum(resultado.asistentes)} asistentes`
                      : 'tras el evento'
                  }
                />
                <Ratio
                  etiqueta="Reserva de llamadas"
                  valor={pctDe(resultado?.llamadas, resultado?.leads)}
                  apoyo={
                    resultado?.llamadas
                      ? `${fmtNum(resultado.llamadas)} llamadas`
                      : 'tras el evento'
                  }
                />
                <Ratio
                  etiqueta="Cierre en llamada"
                  valor={pctDe(resultado?.ventas, resultado?.llamadas)}
                  apoyo={
                    resultado?.ventas
                      ? `${fmtNum(resultado.ventas)} ventas`
                      : 'al cerrar el carrito'
                  }
                />
              </div>
            </section>

            {/* Fila 2 — Checklist + Actividad reciente */}
            <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
              <Section title="Checklist del lanzamiento">
                <p className="mb-4 text-[12px] leading-[1.55] text-neutral-500">
                  Plan Free · 1 lanzamiento activo. Lanzamiento mínimo viable
                  sin ads ni landing: el flujo es <strong>llamamiento en redes
                  sociales orgánico → grupo de WhatsApp</strong>.
                </p>
                <div className="flex flex-col gap-2">
                  <ChecklistItem
                    label="Configura tu oferta"
                    status={ofertaDone ? 'done' : 'warn'}
                    meta={ofertaDone ? 'Completo' : `${ofertaCount}/8 bloques`}
                    actionHref="/mi-lanzamiento/oferta"
                    actionLabel="Editar →"
                  />
                  <ChecklistItem
                    label="Define tu avatar e ideal client"
                    status={avatarDone ? 'done' : 'warn'}
                    meta={avatarDone ? 'Completo' : `${avatarCount}/2 fichas`}
                    actionHref="/mi-lanzamiento/avatar"
                    actionLabel="Editar →"
                  />
                  <ChecklistItem
                    label="Prepara las slides de tu evento"
                    status={slidesDone ? 'done' : 'warn'}
                    meta={slidesDone ? 'Completo' : slidesCount > 0 ? `${slidesCount}/42 slides` : 'Pendiente'}
                    actionHref="/slides"
                    actionLabel="Abrir →"
                  />
                  <ChecklistItem
                    label="Configura los WhatsApps del lanzamiento"
                    status={whatsappDone ? 'done' : 'warn'}
                    meta={whatsappDone ? `${whatsappCount} mensajes` : 'Pendiente'}
                    actionHref="/whatsapp"
                    actionLabel="Abrir →"
                  />
                  <ChecklistItem
                    label="Haz el llamamiento en redes sociales"
                    status="warn"
                    meta="Manual"
                  />
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-[12px]">
                    <span className="font-bold uppercase tracking-upper text-neutral-500">
                      Progreso del lanzamiento
                    </span>
                    <span className="font-black text-salvaje-deep">{progressPct}%</span>
                  </div>
                  <div className="h-[6px] overflow-hidden rounded-full bg-sand">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${progressPct}%`,
                        background: 'linear-gradient(90deg, #244B4B, #3A7A7A)',
                      }}
                    />
                  </div>
                </div>
              </Section>

              <Section title="Actividad reciente">
                <ul className="flex flex-col gap-2">
                  <ActivityItem
                    icon="🚀"
                    text={`Lanzamiento "${launch.name}" creado`}
                    time="Hoy"
                  />
                  {ofertaCount > 0 && (
                    <ActivityItem
                      icon="✨"
                      text={`${ofertaCount} bloques de oferta generados`}
                      time="hace unos min"
                    />
                  )}
                  {avatarCount > 0 && (
                    <ActivityItem
                      icon="🎯"
                      text={`${avatarCount} fichas de avatar generadas`}
                      time="hace unos min"
                    />
                  )}
                  {slidesCount > 0 && (
                    <ActivityItem
                      icon="🎬"
                      text={`${slidesCount} slides del evento generadas`}
                      time="hace unos min"
                    />
                  )}
                  {whatsappCount > 0 && (
                    <ActivityItem
                      icon="💬"
                      text={`${whatsappCount} mensajes de WhatsApp listos`}
                      time="hace unos min"
                    />
                  )}
                </ul>
              </Section>
            </div>

            {/* Fila 3 — Accesos rápidos a las 4 secciones del MVP */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <QuickLink
                href="/mi-lanzamiento/oferta"
                kicker="Mi Lanzamiento"
                title="Oferta"
                meta={`${ofertaCount}/8 bloques`}
              />
              <QuickLink
                href="/mi-lanzamiento/avatar"
                kicker="Mi Lanzamiento"
                title="Avatar"
                meta={`${avatarCount}/2 fichas`}
              />
              <QuickLink
                href="/slides"
                kicker="Evento"
                title="Slides"
                meta={slidesCount > 0 ? `${slidesCount} slides` : 'Pendiente'}
              />
              <QuickLink
                href="/whatsapp"
                kicker="Comunicación"
                title="WhatsApp"
                meta={whatsappCount > 0 ? `${whatsappCount} mensajes` : 'Pendiente'}
              />
            </div>
          </>
        )}
      </div>
    </>
  )
}

// ─── componentes locales ────────────────────────────────────────────────────

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-[14px] border border-neutral-200 bg-cream p-6 shadow-[0_1px_3px_rgba(36, 75, 75,0.04)]">
      <h2 className="mb-4 text-[10px] font-bold uppercase tracking-[0.14em] text-salvaje-mid">
        {title}
      </h2>
      {children}
    </section>
  )
}

function MetricCard({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string
  value: string
  sub?: string
  accent?: boolean
}) {
  return (
    <div
      className={`rounded-[14px] border bg-cream p-5 shadow-[0_1px_3px_rgba(36, 75, 75,0.04)] ${
        accent
          ? 'border-neutral-200 border-l-[3px] border-l-salvaje-deep'
          : 'border-neutral-200'
      }`}
    >
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-300">
        {label}
      </div>
      <div className="text-[30px] font-black leading-none tracking-tight text-salvaje-deep">
        {value}
      </div>
      {sub && (
        <div className="mt-2 text-[11px] font-bold text-neutral-500">{sub}</div>
      )}
    </div>
  )
}

function ChecklistItem({
  label,
  status,
  meta,
  actionHref,
  actionLabel,
}: {
  label: string
  status: 'done' | 'warn'
  meta: string
  actionHref?: string
  actionLabel?: string
}) {
  const statusColor =
    status === 'done'
      ? {
          ring: 'border-status-green/40 bg-status-green-bg text-status-green',
          pill: 'bg-status-green-bg text-status-green border-status-green/30',
        }
      : {
          ring: 'border-status-orange/40 bg-status-orange-bg text-status-orange',
          pill: 'bg-status-orange-bg text-status-orange border-status-orange/30',
        }

  return (
    <div className="flex items-center gap-3 rounded-[10px] border border-neutral-200 bg-sand px-3.5 py-3">
      <div
        className={`flex h-[22px] w-[22px] flex-shrink-0 items-center justify-center rounded-full border-[1.5px] text-[11px] font-black ${statusColor.ring}`}
      >
        {status === 'done' ? '✓' : '!'}
      </div>
      <div className="flex-1 text-[13px] font-medium text-neutral-900">
        {label}
      </div>
      <div
        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.04em] ${statusColor.pill}`}
      >
        {meta}
      </div>
      {actionHref && (
        <Link
          href={actionHref}
          className="text-[11px] font-bold text-salvaje-deep hover:underline"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  )
}

function ActivityItem({
  icon,
  text,
  time,
  muted = false,
}: {
  icon: string
  text: string
  time: string
  muted?: boolean
}) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border text-[12px] ${
          muted
            ? 'border-neutral-200 bg-sand'
            : 'border-salvaje-pale bg-salvaje-faint'
        }`}
      >
        {icon}
      </span>
      <div className="flex-1 pt-0.5">
        <p
          className={`text-[12.5px] leading-snug ${
            muted ? 'text-neutral-500' : 'text-neutral-900'
          }`}
        >
          {text}
        </p>
        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-neutral-300">
          {time}
        </p>
      </div>
    </li>
  )
}

function QuickLink({
  href,
  kicker,
  title,
  meta,
}: {
  href: string
  kicker: string
  title: string
  meta: string
}) {
  return (
    <Link
      href={href}
      className="group rounded-[14px] border border-neutral-200 bg-cream p-6 shadow-[0_1px_3px_rgba(36, 75, 75,0.04)] transition-all hover:-translate-y-0.5 hover:border-salvaje-deep hover:shadow-[0_8px_28px_rgba(36, 75, 75,0.12)]"
    >
      <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-salvaje-mid">
        {kicker}
      </p>
      <h3 className="text-[20px] font-black text-neutral-900 group-hover:text-salvaje-deep">
        {title}
      </h3>
      <p className="mt-1.5 text-[12.5px] font-bold text-neutral-500">{meta}</p>
    </Link>
  )
}


/* ---------------------------------------------------------------
   Formato. Un dato sin confirmar sale "—", nunca un cero ni una
   estimación.
   --------------------------------------------------------------- */
function fmtNum(n: number | null | undefined): string {
  return n == null ? '—' : new Intl.NumberFormat('es-ES').format(n)
}

function fmtEur(n: number | null | undefined, decimales = 0): string {
  return n == null
    ? '—'
    : n.toLocaleString('es-ES', {
        minimumFractionDigits: decimales,
        maximumFractionDigits: decimales,
      }) + ' €'
}

function pctDe(parte: number | null | undefined, total: number | null | undefined): string {
  if (parte == null || !total) return '—'
  return ((parte / total) * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %'
}

/** Nivel 1. Lo que decide si el lanzamiento es rentable. */
function Cifra({
  etiqueta,
  valor,
  apoyo,
  destacado = false,
}: {
  etiqueta: string
  valor: string
  apoyo?: string
  destacado?: boolean
}) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
        {etiqueta}
      </div>
      <div
        className={`mt-2 text-[30px] font-bold leading-none tracking-[-0.02em] ${
          destacado ? 'text-salvaje-deep' : 'text-neutral-900'
        }`}
      >
        {valor}
      </div>
      {apoyo && <div className="mt-2 text-[11.5px] text-neutral-500">{apoyo}</div>}
    </div>
  )
}

/** Nivel 2. Los ratios que explican por qué. */
function Ratio({
  etiqueta,
  valor,
  apoyo,
}: {
  etiqueta: string
  valor: string
  apoyo?: string
}) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
        {etiqueta}
      </div>
      <div className="mt-1.5 text-[19px] font-semibold leading-none tracking-[-0.01em] text-neutral-800">
        {valor}
      </div>
      {apoyo && <div className="mt-1.5 text-[11px] text-neutral-500">{apoyo}</div>}
    </div>
  )
}
