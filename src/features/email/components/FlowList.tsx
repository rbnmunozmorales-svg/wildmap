'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toggleFlowStatus } from '../services/emailFlow'
import { generarFlujoCompleto } from '../prompts/flujoCompleto'
import type { EmailFlow, FlowMetrics } from '../types'

interface Props {
  flows: EmailFlow[]
  metricsByFlow: Record<string, FlowMetrics>
  nodeCountsByFlow: Record<string, number>
}

/**
 * Vista principal del módulo Email Marketing — 4 tarjetas (una por fase).
 * Encima, botón "+ Generar flujo completo con IA" que crea los 23 nodos.
 */
export function FlowList({ flows, metricsByFlow, nodeCountsByFlow }: Props) {
  const router = useRouter()
  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiResult, setAiResult] = useState<string | null>(null)

  async function handleGenerar() {
    setAiBusy(true)
    setAiError(null)
    setAiResult(null)
    const res = await generarFlujoCompleto()
    setAiBusy(false)
    if (res.success) {
      const updated = res.updatedCount ?? 0
      const seeded = res.seededCount ?? 0
      setAiResult(
        seeded > 0
          ? `✓ Pre-cargados ${seeded} emails y reescritos ${updated} con IA usando los datos del lanzamiento.`
          : `✓ ${updated} emails reescritos con IA usando los datos del lanzamiento.`
      )
      router.refresh()
    } else {
      setAiError(res.error ?? 'Error al generar')
    }
  }

  return (
    <div>
      {/* Link a configuración de remitente */}
      <div className="mb-4 flex items-center justify-between rounded-[12px] border border-neutral-200 bg-cream px-4 py-3">
        <div>
          <p className="text-[12.5px] font-bold text-neutral-800">Remitente de email</p>
          <p className="text-[11.5px] text-neutral-500">
            Configura desde qué nombre y email se envían los correos a tus leads.
          </p>
        </div>
        <Link
          href="/email/configuracion"
          className="flex-shrink-0 rounded-[10px] border border-salvaje-pale bg-cream px-4 py-2 text-[12px] font-bold text-salvaje-deep hover:bg-salvaje-faint"
        >
          Configurar →
        </Link>
      </div>

      {/* Header con CTA IA */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-salvaje-pale/60 bg-salvaje-faint px-5 py-4">
        <div>
          <h2 className="text-[14px] font-black text-salvaje-deep">
            Generar el flujo completo
          </h2>
          <p className="mt-0.5 max-w-2xl text-[12.5px] text-neutral-700">
            Crea de un solo click los 23 emails del lanzamiento (calentamiento, evento,
            carrito, cierre) usando los datos del lanzamiento activo.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerar}
          disabled={aiBusy}
          className="rounded-[10px] bg-salvaje-deep px-4 py-2.5 text-[12.5px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-50"
        >
          {aiBusy ? 'Generando 23 emails…' : '✦ Generar flujo completo con IA'}
        </button>
      </div>

      {aiError && (
        <div className="mb-4 rounded-[10px] border border-status-red/30 bg-status-red-bg px-3.5 py-2 text-[12.5px] text-status-red">
          {aiError}
        </div>
      )}
      {aiResult && (
        <div className="mb-4 rounded-[10px] border border-status-green/30 bg-status-green-bg px-3.5 py-2 text-[12.5px] text-status-green">
          {aiResult}
        </div>
      )}

      {/* 4 tarjetas */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {flows.map((flow) => (
          <FlowCard
            key={flow.id}
            flow={flow}
            metrics={metricsByFlow[flow.id]}
            sendCount={nodeCountsByFlow[flow.id] ?? 0}
          />
        ))}
      </div>
    </div>
  )
}

// ─── Card ──────────────────────────────────────────────────────────────────

function FlowCard({
  flow,
  metrics,
  sendCount,
}: {
  flow: EmailFlow
  metrics?: FlowMetrics
  sendCount: number
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [active, setActive] = useState(flow.status === 'active')

  function flip(checked: boolean) {
    setActive(checked)  // optimistic
    startTransition(async () => {
      const res = await toggleFlowStatus(flow.id, checked ? 'active' : 'paused')
      if (!res.success) setActive(!checked)
      router.refresh()
    })
  }

  return (
    <div className="rounded-[14px] border border-neutral-200 bg-cream p-5 shadow-[0_1px_3px_rgba(36, 75, 75,0.04)]">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
            Fase {phaseNum(flow.phase)}
          </p>
          <h3 className="mt-0.5 text-[15px] font-black text-neutral-900">
            {flow.name}
          </h3>
        </div>
        <Toggle checked={active} onChange={flip} disabled={isPending} />
      </div>

      <div className="grid grid-cols-3 gap-2 border-y border-neutral-200 py-3">
        <Stat label="Emails" value={String(sendCount)} />
        <Stat label="Apertura" value={`${metrics?.open_rate ?? 0}%`} />
        <Stat label="Clics" value={`${metrics?.click_rate ?? 0}%`} />
      </div>

      <Link
        href={`/email/${flow.id}`}
        className="mt-3 flex w-full items-center justify-center gap-1 rounded-[10px] bg-salvaje-deep px-3 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid"
      >
        Entrar al flujo →
      </Link>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-[18px] font-black text-salvaje-deep">{value}</p>
      <p className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-neutral-400">
        {label}
      </p>
    </div>
  )
}

function Toggle({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean
  onChange: (c: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      disabled={disabled}
      className={`relative h-6 w-11 flex-shrink-0 rounded-full transition-colors disabled:opacity-50 ${
        checked ? 'bg-status-green' : 'bg-neutral-200'
      }`}
      title={checked ? 'Pausar flujo' : 'Activar flujo'}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        }`}
      />
    </button>
  )
}

function phaseNum(p: string): number {
  return { pre_event: 1, event: 2, cart_open: 3, close: 4 }[p] ?? 0
}
