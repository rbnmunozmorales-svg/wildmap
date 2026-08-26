'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { InfoTooltip } from '@/shared/components/InfoTooltip'
import { upsertEmailSenderConfig, sendTestEmail } from '../services/senderConfig'
import type { EmailSenderConfig, SenderProvider } from '../types'

interface Props {
  config: EmailSenderConfig | null
}

/**
 * Formulario de configuración del remitente de email.
 * Permite elegir entre usar la plataforma (API key de Emprendimiento Salvaje)
 * o conectar el propio Resend del cliente.
 */
export function EmailSenderSettings({ config }: Props) {
  const router = useRouter()
  const [saving, startSave] = useTransition()
  const [testing, startTest] = useTransition()

  const [senderName, setSenderName] = useState(config?.sender_name ?? '')
  const [senderEmail, setSenderEmail] = useState(config?.sender_email ?? '')
  const [replyTo, setReplyTo] = useState(config?.reply_to ?? '')
  const [provider, setProvider] = useState<SenderProvider>(config?.provider ?? 'platform')
  const [resendApiKey, setResendApiKey] = useState(config?.resend_api_key ?? '')
  const [testEmail, setTestEmail] = useState('')

  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null)

  function handleSave() {
    setSaveMsg(null)
    startSave(async () => {
      const res = await upsertEmailSenderConfig({
        sender_name: senderName,
        sender_email: senderEmail,
        reply_to: replyTo,
        provider,
        resend_api_key: resendApiKey,
      })
      setSaveMsg(res.success
        ? { ok: true, text: 'Configuración guardada correctamente.' }
        : { ok: false, text: res.error ?? 'Error al guardar' }
      )
      if (res.success) router.refresh()
    })
  }

  function handleTest() {
    setTestMsg(null)
    startTest(async () => {
      const res = await sendTestEmail({ to: testEmail })
      setTestMsg(res.success
        ? { ok: true, text: `Email de prueba enviado a ${testEmail}. ¡Revisa tu bandeja!` }
        : { ok: false, text: res.error ?? 'Error al enviar' }
      )
      if (res.success) router.refresh()
    })
  }

  return (
    <div className="space-y-6">

      {/* ── Datos del remitente ─────────────────────────────────────── */}
      <section className="rounded-[14px] border border-neutral-200 bg-cream p-6">
        <h2 className="mb-1 text-[14px] font-black text-neutral-900">
          Datos del remitente
        </h2>
        <p className="mb-5 text-[12px] text-neutral-500">
          Así aparecerás en la bandeja de entrada de tus leads.
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Nombre del remitente">
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Maria García"
              className={inputCls}
            />
          </Field>
          <Field
            label="Email del remitente"
            hint={provider === 'platform' ? 'Con la plataforma, usa un email de tu dominio verificado en Resend o el email de Emprendimiento Salvaje.' : undefined}
          >
            <input
              type="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              placeholder="hola@miempresa.com"
              className={inputCls}
            />
          </Field>
          <Field label="Reply-to (opcional)" hint="A qué email llegan las respuestas.">
            <input
              type="email"
              value={replyTo}
              onChange={(e) => setReplyTo(e.target.value)}
              placeholder="soporte@miempresa.com"
              className={inputCls}
            />
          </Field>
        </div>
      </section>

      {/* ── Proveedor ────────────────────────────────────────────────── */}
      <section className="rounded-[14px] border border-neutral-200 bg-cream p-6">
        <h2 className="mb-1 text-[14px] font-black text-neutral-900">
          Proveedor de envío
        </h2>
        <p className="mb-5 text-[12px] text-neutral-500">
          Elige cómo se enviarán los emails.
        </p>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <ProviderCard
            active={provider === 'platform'}
            onClick={() => setProvider('platform')}
            icon="🚀"
            title="Plataforma Emprendimiento Salvaje"
            description="Sin configuración. Usa la infraestructura de Emprendimiento Salvaje (Resend compartido). Ideal para empezar."
          />
          <ProviderCard
            active={provider === 'resend'}
            onClick={() => setProvider('resend')}
            icon="📨"
            title="Mi cuenta Resend"
            description="Usa tu propio API key de Resend con tu dominio verificado. Máximo control y analíticas propias."
          />
        </div>

        {provider === 'resend' && (
          <div className="mt-4">
            <Field
              label="API Key de Resend"
              hint="La encuentras en resend.com → API Keys. Empieza por 're_'"
            >
              <input
                type="password"
                value={resendApiKey}
                onChange={(e) => setResendApiKey(e.target.value)}
                placeholder="re_xxxxxxxxxxxxxxxxxxxx"
                className={inputCls}
              />
            </Field>
            <div className="mt-3 rounded-[10px] border border-sky-200 bg-sky-50 px-4 py-3 text-[12px] text-sky-800">
              <strong>Cómo configurar:</strong> Entra a{' '}
              <a
                href="https://resend.com/domains"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                resend.com/domains
              </a>
              , añade tu dominio, sigue los pasos DNS y luego ve a{' '}
              <a
                href="https://resend.com/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                resend.com/api-keys
              </a>{' '}
              para generar tu API key.
            </div>
          </div>
        )}
      </section>

      {/* ── Estado de verificación ───────────────────────────────────── */}
      {config && (
        <div className={`flex items-center gap-2 rounded-[10px] border px-4 py-2.5 text-[12.5px] font-bold ${
          config.verified
            ? 'border-status-green/30 bg-status-green-bg text-status-green'
            : 'border-amber-200 bg-amber-50 text-amber-800'
        }`}>
          {config.verified ? (
            <>✓ Remitente verificado — los emails se enviarán correctamente.</>
          ) : (
            <>⚠ Sin verificar — guarda y envía un email de prueba para confirmar que funciona.</>
          )}
        </div>
      )}

      {/* ── Guardar ─────────────────────────────────────────────────── */}
      {saveMsg && (
        <Toast ok={saveMsg.ok} text={saveMsg.text} />
      )}
      <button
        type="button"
        onClick={handleSave}
        disabled={saving || !senderName || !senderEmail}
        className="w-full rounded-[12px] bg-salvaje-deep py-3 text-[13px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-40"
      >
        {saving ? 'Guardando…' : 'Guardar configuración'}
      </button>

      {/* ── Test de envío ────────────────────────────────────────────── */}
      <section className="rounded-[14px] border border-neutral-200 bg-cream p-6">
        <h2 className="mb-1 text-[14px] font-black text-neutral-900">
          Enviar email de prueba
        </h2>
        <p className="mb-4 text-[12px] text-neutral-500">
          Comprueba que tu configuración funciona antes de activar los flujos.
        </p>
        <div className="flex gap-2">
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="tu@email.com"
            className={`${inputCls} flex-1`}
          />
          <button
            type="button"
            onClick={handleTest}
            disabled={testing || !testEmail}
            className="rounded-[10px] bg-salvaje-deep px-5 py-2 text-[12.5px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-40"
          >
            {testing ? 'Enviando…' : 'Enviar prueba'}
          </button>
        </div>
        {testMsg && (
          <div className="mt-3">
            <Toast ok={testMsg.ok} text={testMsg.text} />
          </div>
        )}
      </section>
    </div>
  )
}

// ─── Helpers UI ──────────────────────────────────────────────────────────────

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
      <span className="mb-1 flex items-center gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-neutral-500">
          {label}
        </span>
        {hint && <InfoTooltip>{hint}</InfoTooltip>}
      </span>
      {children}
    </label>
  )
}

function ProviderCard({
  active,
  onClick,
  icon,
  title,
  description,
}: {
  active: boolean
  onClick: () => void
  icon: string
  title: string
  description: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-[12px] border p-4 text-left transition-all ${
        active
          ? 'border-salvaje-deep bg-salvaje-faint ring-1 ring-salvaje-deep'
          : 'border-neutral-200 bg-off-white hover:border-salvaje-pale'
      }`}
    >
      <div className="mb-2 flex items-center gap-2">
        <span className="text-[18px]">{icon}</span>
        <span className={`text-[13px] font-black ${active ? 'text-salvaje-deep' : 'text-neutral-900'}`}>
          {title}
        </span>
        {active && (
          <span className="ml-auto rounded-full bg-salvaje-deep px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-cream">
            Activo
          </span>
        )}
      </div>
      <p className="text-[11.5px] text-neutral-500">{description}</p>
    </button>
  )
}

function Toast({ ok, text }: { ok: boolean; text: string }) {
  return (
    <div className={`rounded-[10px] border px-3.5 py-2 text-[12.5px] ${
      ok
        ? 'border-status-green/30 bg-status-green-bg text-status-green'
        : 'border-status-red/30 bg-status-red-bg text-status-red'
    }`}>
      {text}
    </div>
  )
}

const inputCls =
  'w-full rounded-[10px] border border-neutral-200 bg-off-white px-3 py-2 text-[13px] focus:border-salvaje-deep focus:outline-none focus:ring-1 focus:ring-salvaje-deep/20'
