import Link from 'next/link'
import { AppShell } from '@/shared/components/layout/AppShell'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { getEmailSenderConfig } from '@/features/email/services/senderConfig'
import { EmailSenderSettings } from '@/features/email/components/EmailSenderSettings'

export default async function EmailConfiguracionPage() {
  const launch = await getActiveLaunchServer()

  if (!launch) {
    return (
      <AppShell title="Email · Configuración">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-[14px] border border-dashed border-neutral-200 bg-cream p-10 text-center">
            <h3 className="text-[16px] font-black text-salvaje-deep">Sin lanzamiento activo</h3>
            <p className="mt-1 text-[13px] text-neutral-500">
              Crea o selecciona un lanzamiento para configurar el remitente de email.
            </p>
          </div>
        </div>
      </AppShell>
    )
  }

  const config = await getEmailSenderConfig()

  return (
    <AppShell title="Email · Configuración del remitente">
      <div className="mx-auto max-w-2xl">

        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-[12px] text-neutral-400">
          <Link href="/email" className="hover:text-salvaje-deep">
            Email Marketing
          </Link>
          <span>/</span>
          <span className="text-neutral-700 font-medium">Configuración</span>
        </div>

        <div className="mb-6">
          <h1 className="text-[22px] font-black text-neutral-900">
            Conectar tu email
          </h1>
          <p className="mt-1 text-[13px] text-neutral-500">
            Configura desde qué email y nombre se enviarán todos los emails
            del lanzamiento <strong>{launch.name}</strong> a tus leads.
          </p>
        </div>

        <EmailSenderSettings config={config} />
      </div>
    </AppShell>
  )
}
