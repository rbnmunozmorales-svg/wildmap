import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { EventoForm } from '@/features/launch/components/EventoForm'
import { EventoAutoGenerate } from '@/features/launch/components/EventoAutoGenerate'

export const dynamic = 'force-dynamic'

export default async function EventoPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const { data } = await supabase
    .from('launches')
    .select(
      'event_name, event_promise, event_date, event_duration_days, event_format, event_transformation, event_takeaways, event_why_attend, event_modules, event_time, event_modality, event_seats, cart_open_days, price_final, price_early_bird, event_ai_generated'
    )
    .eq('id', launch.id)
    .single()

  // ¿Hay que auto-rellenar con IA?
  // Sí cuando: el flag está en false Y al menos uno de los campos generables
  // está vacío. Si el usuario ya tocó algo manualmente, igual generamos lo
  // restante UNA VEZ (la propia función `ensureEventoAiContent` solo
  // sobrescribe campos vacíos).
  const needsAi =
    data &&
    data.event_ai_generated !== true &&
    (
      !isFilledString(data.event_promise) ||
      !isFilledString(data.event_transformation) ||
      !isFilledString(data.event_why_attend) ||
      !isFilledArray(data.event_takeaways) ||
      !isFilledArray(data.event_modules) ||
      !data.event_format
    )

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-6">
        <h1 className="text-[22px] font-black text-garnet-deep">Evento</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-[1.6] text-neutral-500">
          La identidad del evento gratuito que vende la landing de captación.
          Cuanto más concreto seas aquí, mejor IA escribirá la página y más
          difícil será que se cuele en hablar del producto que vendrás después.
        </p>
      </header>

      {needsAi ? (
        <EventoAutoGenerate launchId={launch.id} />
      ) : (
        <EventoForm
          launchId={launch.id}
          initial={{
            event_name: data?.event_name ?? null,
            event_promise: data?.event_promise ?? null,
            event_date: data?.event_date ?? null,
            event_duration_days: data?.event_duration_days ?? null,
            event_format: data?.event_format ?? null,
            event_transformation: data?.event_transformation ?? null,
            event_takeaways: Array.isArray(data?.event_takeaways)
              ? (data?.event_takeaways as string[])
              : [],
            event_why_attend: data?.event_why_attend ?? null,
            event_modules: Array.isArray(data?.event_modules)
              ? (data?.event_modules as Array<{
                  day: number
                  title: string
                  description: string
                }>)
              : [],
            event_time: data?.event_time ?? null,
            event_modality:
              (data?.event_modality as 'presencial' | 'online' | 'hibrido' | null) ?? null,
            event_seats: data?.event_seats ?? null,
            cart_open_days: data?.cart_open_days ?? null,
            price_final:
              data?.price_final !== null && data?.price_final !== undefined
                ? Number(data.price_final)
                : null,
            price_early_bird:
              data?.price_early_bird !== null && data?.price_early_bird !== undefined
                ? Number(data.price_early_bird)
                : null,
          }}
        />
      )}
    </div>
  )
}

// Helpers — duplicados a propósito de los que están en `ensureEventoAiContent`
// para no importar un módulo 'use server' desde un server component (lo
// cargaría como server action y eso da warning de Next.js 16).

function isFilledString(v: unknown): boolean {
  return typeof v === 'string' && v.trim().length >= 5
}

function isFilledArray(v: unknown): boolean {
  if (!Array.isArray(v) || v.length === 0) return false
  if (v.every((x) => typeof x === 'string')) {
    return v.some((s) => (s as string).trim().length > 0)
  }
  if (v.every((x) => x && typeof x === 'object')) {
    return v.some((m) => {
      const obj = m as Record<string, unknown>
      return typeof obj.title === 'string' && obj.title.trim().length > 0
    })
  }
  return false
}
