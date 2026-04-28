import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { WhatsappCalendar } from '@/features/whatsapp/components/WhatsappCalendar'
import { WhatsappBootstrap } from '@/features/whatsapp/components/WhatsappBootstrap'
import type { WhatsAppMessage } from '@/features/whatsapp/types'

export const dynamic = 'force-dynamic'

export default async function WhatsappPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const { data: messages } = await supabase
    .from('whatsapp_messages')
    .select('*')
    .eq('launch_id', launch.id)
    .order('scheduled_date', { ascending: true })
    .order('send_window', { ascending: true })

  const list = (messages ?? []) as WhatsAppMessage[]

  // Si no hay mensajes y el evento ya tiene fecha, lanzamos la generación
  // automática con la IA. El bootstrap es client component que dispara el
  // server action y refresca al terminar.
  if (list.length === 0 && launch.event_date) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-8">
        <WhatsappBootstrap launchId={launch.id} />
      </div>
    )
  }

  // Sin event_date no podemos calcular fechas absolutas — pedimos al
  // usuario que la rellene en Mi Lanzamiento → Evento.
  if (list.length === 0 && !launch.event_date) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-12 text-center">
        <h1 className="font-display text-2xl font-bold text-garnet-deep">
          Configura primero la fecha del evento
        </h1>
        <p className="mt-3 text-[13px] leading-[1.6] text-neutral-600">
          El calendario de WhatsApp calcula las fechas absolutas desde el
          día del evento. Ve a <strong>Mi Lanzamiento → Evento</strong> y
          rellena la fecha del evento + días de carrito.
        </p>
        <a
          href="/mi-lanzamiento/evento"
          className="mt-5 inline-block rounded-full bg-garnet-deep px-5 py-2.5 text-[13px] font-bold text-cream"
        >
          Ir a Evento →
        </a>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <WhatsappCalendar messages={list} launchName={launch.name} />
    </div>
  )
}
