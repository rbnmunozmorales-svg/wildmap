import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { WhatsappCalendar } from '@/features/whatsapp/components/WhatsappCalendar'
import { WhatsappBootstrap } from '@/features/whatsapp/components/WhatsappBootstrap'
import { WhatsappGroupConnect } from '@/features/whatsapp/components/WhatsappGroupConnect'
import { getWhatsAppGroupConfig } from '@/features/whatsapp/services/whatsappGroup'
import type { WhatsAppMessage } from '@/features/whatsapp/types'

/**
 * /mi-lanzamiento/calentamiento — V3 (jun 2026)
 *
 * Cambios:
 *   - Eliminada la "Estrategia base del calentamiento" (Transformación
 *     + Por qué venir AHORA). La usuaria pidió quitarla porque no
 *     aporta valor en este punto del flow. Los campos siguen en BD
 *     por si se vuelven a usar en otro sitio, pero NO se editan aquí.
 *   - El calendario de encuestas WhatsApp ahora empieza 7 días antes
 *     del evento (en vez de 10). Cambio en messagePlanner.ts.
 */
export const dynamic = 'force-dynamic'

export default async function CalentamientoPage() {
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
  const hasCalentamiento = list.some((m) => m.phase === 'calentamiento')
  const groupConfig = await getWhatsAppGroupConfig(launch.id)

  // Caso 1: lanzamiento totalmente vacío (recién creado).
  if (list.length === 0 && launch.event_date) {
    return (
      <div className="mx-auto max-w-5xl py-4">
        <div className="mb-4 flex justify-end">
          <WhatsappGroupConnect
            launchId={launch.id}
            initial={{
              label: groupConfig.whatsapp_group_label,
              url: groupConfig.whatsapp_group_url,
            }}
          />
        </div>
        <WhatsappBootstrap launchId={launch.id} />
      </div>
    )
  }

  // Sin event_date no podemos calcular fechas absolutas.
  if (list.length === 0 && !launch.event_date) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <h1 className="font-display text-2xl font-bold text-salvaje-deep">
          Configura primero la fecha del evento
        </h1>
        <p className="mt-3 text-[13px] leading-[1.6] text-neutral-600">
          El calendario de calentamiento calcula las fechas absolutas desde
          el día del evento. Ve a <strong>Mi Lanzamiento → Evento</strong> y
          rellena la fecha del evento + días de carrito.
        </p>
        <a
          href="/mi-lanzamiento/evento"
          className="mt-5 inline-block rounded-full bg-salvaje-deep px-5 py-2.5 text-[13px] font-bold text-cream"
        >
          Ir a Evento →
        </a>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header: botón "Conectar con el grupo" */}
      <div className="mb-4 flex justify-end">
        <WhatsappGroupConnect
          launchId={launch.id}
          initial={{
            label: groupConfig.whatsapp_group_label,
            url: groupConfig.whatsapp_group_url,
          }}
        />
      </div>

      {/* Banner si falta la fase calentamiento. */}
      {!hasCalentamiento && launch.event_date && (
        <div className="mb-4">
          <WhatsappBootstrap launchId={launch.id} variant="banner" />
        </div>
      )}

      <WhatsappCalendar
        messages={list}
        launchName={launch.name}
        groupLabel={groupConfig.whatsapp_group_label}
      />
    </div>
  )
}
