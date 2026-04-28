import { PhasePlaceholder } from '@/shared/components/layout/PhasePlaceholder'

export default function CalendarioPage() {
  return (
    <PhasePlaceholder
      title="Calendario"
      phase="Fase 6"
      subtitle="Timeline completo de tu lanzamiento"
      description="Vista cronológica de todos los hitos: emails, mensajes de WhatsApp, encuestas, evento live y cierre del carrito. Todo sincronizado con tu fecha de evento y exportable a Google Calendar / Apple Calendar."
      features={[
        'Vista Timeline (default) y vista Mes',
        'Todos los hitos agrupados por día',
        'Paneles laterales con detalles al click',
        'Export ICS compatible con Google/Apple Calendar',
        'Resumen del lanzamiento (duración, emails, WA, carrito)',
      ]}
    />
  )
}
