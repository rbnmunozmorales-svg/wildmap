import { PhasePlaceholder } from '@/shared/components/layout/PhasePlaceholder'

export default function CuentaPage() {
  return (
    <PhasePlaceholder
      title="Configuración"
      phase="Fase 1+"
      subtitle="Tu cuenta y ajustes técnicos"
      description="Solo lo estrictamente técnico: API keys, dominio propio, integraciones. El resto se edita en contexto (cada dato vive donde se usa)."
      features={[
        'Cuenta: nombre, email, avatar',
        'Plan activo y límites (leads, emails, WA)',
        'Dominio propio con verificación DNS',
        'Integraciones: Polar, Resend, Evolution API, Calendly',
        'Facturación y método de pago',
        'Equipo y permisos (Corporate ad-hoc)',
      ]}
    />
  )
}
