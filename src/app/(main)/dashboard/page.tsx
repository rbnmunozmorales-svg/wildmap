import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppShell } from '@/shared/components/layout/AppShell'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', user.id)
    .single()

  if (!profile?.onboarded_at) redirect('/onboarding')

  const launch = await getActiveLaunchServer()

  let ofertaCount = 0
  let avatarCount = 0
  if (launch) {
    const { data: oferta } = await supabase
      .from('ofertas')
      .select('headline, problema, solucion, incluye, escasez_urgencia_garantia, nombre_evento, cta, validacion')
      .eq('launch_id', launch.id)
      .maybeSingle()
    if (oferta) {
      ofertaCount = [
        oferta.headline, oferta.problema, oferta.solucion,
        Array.isArray(oferta.incluye) && oferta.incluye.length > 0 ? '1' : null,
        oferta.escasez_urgencia_garantia, oferta.nombre_evento, oferta.cta, oferta.validacion,
      ].filter((v) => v && String(v).trim().length > 0).length
    }
    const { data: avatar } = await supabase
      .from('avatars')
      .select('cliente_ideal, tu_autoridad')
      .eq('launch_id', launch.id)
      .maybeSingle()
    if (avatar) {
      avatarCount = [
        avatar.cliente_ideal && Object.keys(avatar.cliente_ideal).length > 0 ? '1' : null,
        avatar.tu_autoridad && Object.keys(avatar.tu_autoridad).length > 0 ? '1' : null,
      ].filter(Boolean).length
    }
  }

  const daysToEvent = launch?.event_date
    ? Math.max(0, Math.ceil((new Date(launch.event_date).getTime() - Date.now()) / 86_400_000))
    : null

  const totalMaxSteps = 12
  const progressPct = Math.min(
    100,
    Math.round(((1 + ofertaCount + avatarCount) / totalMaxSteps) * 100)
  )

  return (
    <AppShell title={launch ? `Dashboard — ${launch.name}` : 'Dashboard'}>
      <div className="mx-auto max-w-6xl">
        {launch && (
          <>
            {/* Fila 1 — 4 métricas */}
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard label="Leads captados" value="—" sub="Fase 3" />
              <MetricCard label="Ventas confirmadas" value="—" sub="Fase 6" />
              <MetricCard label="Tasa de conversión" value="—" sub="Fase 6" />
              <MetricCard
                label="Días para el evento"
                value={daysToEvent !== null ? String(daysToEvent) : '—'}
                sub={
                  launch.event_date
                    ? new Date(launch.event_date).toLocaleDateString('es-ES', {
                        day: '2-digit',
                        month: 'short',
                      })
                    : 'Sin fecha'
                }
                accent
              />
            </div>

            {/* Fila 2 — Checklist + Actividad reciente */}
            <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
              <Section title="Checklist de activación">
                <div className="flex flex-col gap-2">
                  <ChecklistItem
                    label="Onboarding completo"
                    status="done"
                    meta="Completo"
                  />
                  <ChecklistItem
                    label={`Oferta generada (${ofertaCount}/8 bloques)`}
                    status={ofertaCount >= 8 ? 'done' : 'warn'}
                    meta={ofertaCount >= 8 ? 'Completo' : `${ofertaCount}/8`}
                    actionHref="/mi-lanzamiento/oferta"
                    actionLabel="Editar →"
                  />
                  <ChecklistItem
                    label={`Avatar definido (${avatarCount}/2 bloques)`}
                    status={avatarCount >= 2 ? 'done' : 'warn'}
                    meta={avatarCount >= 2 ? 'Completo' : `${avatarCount}/2`}
                    actionHref="/mi-lanzamiento/avatar"
                    actionLabel="Editar →"
                  />
                  <ChecklistItem
                    label="Landing de captación publicada"
                    status="warn"
                    meta="Fase 3"
                    actionHref="/landing/captacion"
                    actionLabel="Empezar →"
                  />
                  <ChecklistItem
                    label="Email secuencia activada"
                    status="warn"
                    meta="Fase 4"
                  />
                </div>
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-[12px]">
                    <span className="font-bold uppercase tracking-upper text-neutral-500">
                      Progreso del lanzamiento
                    </span>
                    <span className="font-black text-garnet-deep">{progressPct}%</span>
                  </div>
                  <div className="h-[6px] overflow-hidden rounded-full bg-sand">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${progressPct}%`,
                        background: 'linear-gradient(90deg, #6B1426, #A82035)',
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
                  <ActivityItem
                    icon="💌"
                    text="Emails automatizados aún no activados"
                    time="pendiente"
                    muted
                  />
                  <ActivityItem
                    icon="💰"
                    text="Ventas aún no iniciadas"
                    time="Fase 6"
                    muted
                  />
                </ul>
              </Section>
            </div>

            {/* Fila 3 — Mini chart + Fase del lanzamiento */}
            <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Section title="Leads captados (próximos 7 días)">
                <MiniChart values={[0, 0, 0, 0, 0, 0, 0]} />
                <p className="mt-3 text-[12px] text-neutral-500">
                  Se activará al publicar tu landing de captación.
                </p>
              </Section>

              <Section title="Fase del lanzamiento">
                <PhaseTimeline status={launch.status} daysToEvent={daysToEvent} />
              </Section>
            </div>

            {/* Fila 4 — Accesos rápidos Oferta / Avatar */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <QuickLink
                href="/mi-lanzamiento/oferta"
                kicker="Mi Lanzamiento"
                title="Oferta"
                meta={`${ofertaCount}/8 bloques generados`}
              />
              <QuickLink
                href="/mi-lanzamiento/avatar"
                kicker="Mi Lanzamiento"
                title="Avatar"
                meta={`${avatarCount}/2 bloques generados`}
              />
            </div>
          </>
        )}
      </div>
    </AppShell>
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
    <section className="rounded-[14px] border border-neutral-200 bg-cream p-6 shadow-[0_1px_3px_rgba(107,20,38,0.04)]">
      <h2 className="mb-4 text-[10px] font-bold uppercase tracking-[0.14em] text-garnet-mid">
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
      className={`rounded-[14px] border bg-cream p-5 shadow-[0_1px_3px_rgba(107,20,38,0.04)] ${
        accent
          ? 'border-neutral-200 border-l-[3px] border-l-garnet-deep'
          : 'border-neutral-200'
      }`}
    >
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-300">
        {label}
      </div>
      <div className="text-[30px] font-black leading-none tracking-tight text-garnet-deep">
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
          className="text-[11px] font-bold text-garnet-deep hover:underline"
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
            : 'border-garnet-pale bg-garnet-faint'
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

function MiniChart({ values }: { values: number[] }) {
  const max = Math.max(...values, 1)
  const today = values.length - 1
  const labels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
  return (
    <div>
      <div className="flex h-[80px] items-end gap-1.5">
        {values.map((v, i) => (
          <div
            key={i}
            className={`flex-1 rounded-t-[4px] transition-colors ${
              i === today ? 'bg-garnet-deep' : 'bg-garnet-pale hover:bg-garnet-mid'
            }`}
            style={{ height: `${Math.max(6, (v / max) * 100)}%` }}
            title={`${labels[i]}: ${v}`}
          />
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.06em] text-neutral-300">
        {labels.map((l) => (
          <span key={l} className="flex-1 text-center">
            {l}
          </span>
        ))}
      </div>
    </div>
  )
}

function PhaseTimeline({
  status,
  daysToEvent,
}: {
  status: string
  daysToEvent: number | null
}) {
  const phases = [
    {
      key: 'calentamiento',
      title: 'Calentamiento',
      date: daysToEvent !== null ? `D-${Math.max(daysToEvent, 3)} → D-1` : '3 días antes',
    },
    {
      key: 'evento',
      title: 'Evento Live',
      date: daysToEvent !== null ? `En ${daysToEvent} días` : 'Por definir',
    },
    { key: 'carrito', title: 'Carrito abierto', date: 'D+0 → D+3' },
    { key: 'cierre', title: 'Cierre', date: 'D+18 · pico 40-60%' },
  ]
  const activeIdx =
    status === 'CERRADO'
      ? 3
      : status === 'CARRITO'
        ? 2
        : status === 'EVENTO'
          ? 1
          : status === 'CALENTAMIENTO'
            ? 0
            : -1

  return (
    <ul className="relative pl-6">
      <span className="absolute bottom-0 left-[7px] top-1 w-px bg-neutral-200" />
      {phases.map((p, i) => {
        const isDone = i < activeIdx
        const isActive = i === activeIdx
        return (
          <li key={p.key} className="relative mb-4 last:mb-0">
            <span
              className={`absolute left-[-20px] top-1 h-2.5 w-2.5 rounded-full ${
                isDone
                  ? 'bg-status-green'
                  : isActive
                    ? 'bg-garnet-deep shadow-[0_0_0_4px_#F0D4D8]'
                    : 'border border-neutral-300 bg-sand'
              }`}
            />
            <div className="mb-0.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-neutral-300">
              {p.date}
            </div>
            <div
              className={`text-[13.5px] font-bold ${
                isActive ? 'text-garnet-deep' : 'text-neutral-900'
              }`}
            >
              {p.title}
            </div>
          </li>
        )
      })}
    </ul>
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
      className="group rounded-[14px] border border-neutral-200 bg-cream p-6 shadow-[0_1px_3px_rgba(107,20,38,0.04)] transition-all hover:-translate-y-0.5 hover:border-garnet-deep hover:shadow-[0_8px_28px_rgba(107,20,38,0.12)]"
    >
      <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-garnet-mid">
        {kicker}
      </p>
      <h3 className="text-[20px] font-black text-neutral-900 group-hover:text-garnet-deep">
        {title}
      </h3>
      <p className="mt-1.5 text-[12.5px] font-bold text-neutral-500">{meta}</p>
    </Link>
  )
}
