import { PhasePlaceholder } from '@/shared/components/layout/PhasePlaceholder'

export default function VentasPage() {
  return (
    <PhasePlaceholder
      title="Ventas"
      phase="Fase 6"
      subtitle="Tus ingresos con predicción del pico"
      description="Dashboard de ingresos con integración Polar (Merchant of Record). Webhook en tiempo real + gráfico que anticipa el pico del último día del carrito (40-60% de las ventas según la metodología)."
      features={[
        '4 KPIs: total vendido, ticket medio, conversión, MRR',
        'Listado de ventas recientes con importe y producto',
        'Gráfico con pico predicho del cierre',
        'Integración con Polar (checkout + webhooks)',
        'Refunds y cancelaciones automatizadas',
        'Export a CSV para contabilidad',
      ]}
    />
  )
}
