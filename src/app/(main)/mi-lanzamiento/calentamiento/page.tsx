import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { WhatsappCalendar } from '@/features/whatsapp/components/WhatsappCalendar'
import { WhatsappBootstrap } from '@/features/whatsapp/components/WhatsappBootstrap'
import { CalentamientoStrategyCard } from '@/features/launch/components/CalentamientoStrategyCard'
import type { WhatsAppMessage } from '@/features/whatsapp/types'

/**
 * /mi-lanzamiento/calentamiento — V2 (2026-05-03)
 *
 * Antes era /whatsapp en el bloque "Comunicación". Movido a "Mi Lanzamiento"
 * con el nombre "Calentamiento" porque conceptualmente es la fase del flow
 * en la que se calienta a la audiencia con mensajes preparados antes del
 * evento (estrategia + calendario de envíos).
 *
 * /whatsapp queda libre para la pantalla de conexión QR (WhatsApp Web).
 */
export const dynamic = 'force-dynamic'

export default async function CalentamientoPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()

  // Cargamos los 2 campos de estrategia que viven en la fila del launch
  // (calentamiento_transformation y calentamiento_why_now). Antes vivían
  // en /mi-lanzamiento/evento como event_transformation y event_why_attend.
  const { data: launchExtra } = await supabase
    .from('launches')
    .select('calentamiento_transformation, calentamiento_why_now')
    .eq('id', launch.id)
    .maybeSingle()

  const { data: messages } = await supabase
    .from('whatsapp_messages')
    .select('*')
    .eq('launch_id', launch.id)
    .order('scheduled_date', { ascending: true })
    .order('send_window', { ascending: true })

  const list = (messages ?? []) as WhatsAppMessage[]
  // V3 (2026-05-08): si existen mensajes pero ninguno de fase
  // 'calentamiento' (lanzamiento creado antes de añadir las encuestas),
  // disparamos un patch para insertar SOLO los slots nuevos. PERO
  // mantenemos visible el calendario actual debajo — el patch corre en
  // background y un banner avisa del estado. Antes esto bloqueaba la
  // pantalla mientras el bootstrap fallaba con error opaco.
  const hasCalentamiento = list.some((m) => m.phase === 'calentamiento')

  // Caso 1: lanzamiento totalmente vacío (recién creado). Aún no hay
  // calendario que mostrar — el bootstrap es la única vista posible.
  if (list.length === 0 && launch.event_date) {
    return (
      <div className="mx-auto max-w-5xl py-4">
        <CalentamientoStrategyCard
          launchId={launch.id}
          initial={{
            calentamiento_transformation:
              launchExtra?.calentamiento_transformation ?? null,
            calentamiento_why_now: launchExtra?.calentamiento_why_now ?? null,
          }}
        />
        <WhatsappBootstrap launchId={launch.id} />
      </div>
    )
  }

  // Sin event_date no podemos calcular fechas absolutas.
  if (list.length === 0 && !launch.event_date) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <h1 className="font-display text-2xl font-bold text-garnet-deep">
          Configura primero la fecha del evento
        </h1>
        <p className="mt-3 text-[13px] leading-[1.6] text-neutral-600">
          El calendario de calentamiento calcula las fechas absolutas desde
          el día del evento. Ve a <strong>Mi Lanzamiento → Evento</strong> y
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
    <div className="mx-auto max-w-6xl">
      {/* Tarjeta de estrategia base — alimenta los mensajes pre-evento. */}
      <CalentamientoStrategyCard
        launchId={launch.id}
        initial={{
          calentamiento_transformation:
            launchExtra?.calentamiento_transformation ?? null,
          calentamiento_why_now: launchExtra?.calentamiento_why_now ?? null,
        }}
      />

      {/* Caso 2: hay calendario PERO falta la fase calentamiento (V3
          patch). Mostramos el calendario completo + banner discreto
          que informa de que se están generando las encuestas. Si el
          patch falla, el banner muestra error pero el resto sigue
          navegable. */}
      {!hasCalentamiento && launch.event_date && (
        <div className="mb-4">
          <WhatsappBootstrap launchId={launch.id} variant="banner" />
        </div>
      )}
      <WhatsappCalendar messages={list} launchName={launch.name} />
    </div>
  )
}
