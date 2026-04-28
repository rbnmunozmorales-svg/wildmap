import { redirect } from 'next/navigation'
import { AppShell } from '@/shared/components/layout/AppShell'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { getDeckForActiveLaunch } from '@/features/slides/services/deckCRUD'
import { SlideGrid } from '@/features/slides/components/SlideGrid'
import { createClient } from '@/lib/supabase/server'

/**
 * /slides — Vista principal del módulo Slides del Evento.
 * Si NO hay deck → redirige al wizard /slides/new (nunca pantalla en blanco).
 * Si hay deck → muestra la cuadrícula de miniaturas + panel lateral + barra
 * inferior con exports.
 */
export default async function SlidesPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) {
    return (
      <AppShell title="Slides del Evento" showGenerateButton={false}>
        <div className="mx-auto max-w-3xl">
          <div className="rounded-[14px] border border-dashed border-neutral-200 bg-cream p-10 text-center">
            <h3 className="text-[16px] font-black text-garnet-deep">
              Sin lanzamiento activo
            </h3>
            <p className="mt-1 text-[13px] text-neutral-500">
              Crea o selecciona un lanzamiento desde el sidebar para construir tu deck.
            </p>
          </div>
        </div>
      </AppShell>
    )
  }

  const data = await getDeckForActiveLaunch()
  if (!data || data.deck.status === 'generating' || data.slides.length === 0) {
    redirect('/slides/new')
  }

  // Color de marca para acentos del deck
  const supabase = await createClient()
  const { data: brand } = await supabase
    .from('brand_identity')
    .select('colors')
    .eq('launch_id', launch.id)
    .maybeSingle()
  // El acento de marca viene de brand_identity.colors.primary — la MISMA
  // fuente que usan las landings y el resto de la app. La plantilla elegida
  // en el wizard de slides (`slide_decks.template`) es INDEPENDIENTE: solo
  // afecta al render de las slides (SlideCard, exportPPTX/PDF) y nunca toca
  // `brand_identity`.
  const colors = (brand?.colors ?? {}) as Record<string, string>
  const brandAccent = colors.primary || '#6B1426'

  // El título del deck usa el nombre del LANZAMIENTO (campo `name` en
  // launches) — ej. "Diosas". El campo `event_name` es el título del evento
  // en directo (ej. "Desata a tu diosa") y solo se usa internamente para
  // los prompts de la IA, no como título de deck.
  const deckTitle = launch.name ?? launch.event_name ?? 'Sin título'

  return (
    <AppShell
      title={`Slides — ${deckTitle}`}
      showGenerateButton={false}
    >
      <SlideGrid
        data={data}
        eventName={deckTitle}
        brandAccent={brandAccent}
      />
    </AppShell>
  )
}
