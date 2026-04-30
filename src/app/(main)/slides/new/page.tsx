import { redirect } from 'next/navigation'
import { AppShell } from '@/shared/components/layout/AppShell'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { getDeckForActiveLaunch } from '@/features/slides/services/deckCRUD'
import { SlideCreationFlow } from '@/features/slides/components/SlideCreationFlow'
import { createClient } from '@/lib/supabase/server'

/**
 * /slides/new — Wizard de 3 pasos estilo Gamma para crear el deck.
 * Si ya hay un deck listo → redirige a /slides (no abrimos wizard sobre algo
 * existente; el usuario debe pulsar "Regenerar" desde la grid).
 */
export default async function SlidesNewPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/slides')

  const data = await getDeckForActiveLaunch()
  if (data && data.deck.status === 'ready' && data.slides.length > 0) {
    redirect('/slides')
  }

  const supabase = await createClient()
  const { data: brand } = await supabase
    .from('brand_identity')
    .select('colors')
    .eq('launch_id', launch.id)
    .maybeSingle()
  // V6: brandAccent + brandSecondary se usan para que las cards del
  // selector de TEMAS se rendericen con los colores REALES del usuario,
  // no con mocks. Y `currentThemeId` precarga el tema ya elegido en
  // onboarding (si lo hay) para que aparezca seleccionado por defecto.
  const colors = (brand?.colors ?? {}) as Record<string, string>
  const brandAccent = colors.primary || '#6B1426'
  const brandSecondary = colors.secondary || '#F1E8DC'
  const currentThemeId = (launch as { theme_id?: string | null }).theme_id ?? null

  return (
    <AppShell title="Slides del Evento — Nuevo deck" showGenerateButton={false}>
      <SlideCreationFlow
        brandAccent={brandAccent}
        brandSecondary={brandSecondary}
        currentThemeId={
          currentThemeId as
            | import('@/features/slides/themes').ThemeId
            | null
        }
      />
    </AppShell>
  )
}
