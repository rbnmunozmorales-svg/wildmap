import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { LogoCompleto } from '@/shared/components/layout/Logo'
import { TRAS_ENTRAR } from '@/lib/rutas'
import { yaHaVistoLaBienvenida } from '@/features/bienvenida/acciones'
import { VIDEO_BIENVENIDA } from '@/features/bienvenida/video'
import { BotonEntrar } from '@/features/bienvenida/Bienvenida'

export const dynamic = 'force-dynamic'

/**
 * LA PRIMERA PANTALLA DE WILDMAP.
 *
 * El vídeo solo, sin menú, sin barra y sin nada que tocar salvo el
 * botón de entrar. Es la única pantalla de la casa donde no hay a
 * dónde ir: se ve, se entra, y no se vuelve.
 *
 * Quien ya la ha visto no pasa por aquí. Y si alguien llega sin
 * sesión, va al login: esta pantalla no es una puerta, es un umbral.
 */
export default async function BienvenidaPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  if (await yaHaVistoLaBienvenida()) redirect(TRAS_ENTRAR)

  const nombre = (user.user_metadata?.full_name as string | undefined)?.split(' ')[0]

  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-[860px] text-center">
        <LogoCompleto width={200} className="mx-auto h-auto" />

        <h1 className="mt-8 text-[clamp(24px,4.4vw,34px)] font-bold leading-[1.18] tracking-[-0.02em] text-neutral-900">
          {nombre ? `Te doy la bienvenida, ${nombre}` : 'Te doy la bienvenida'}
        </h1>
        {/* LA INTENCIÓN, ANTES QUE EL VÍDEO.
            Es la primera pantalla del programa y lo primero que se
            pide no es que mire algo, es que decida algo. Un camino que
            se empieza sin intención se anda igual que cualquier otro. */}
        <p className="mx-auto mt-4 max-w-[44ch] text-[15px] leading-[1.75] text-neutral-600">
          Antes de andar un camino se pone una intención. Tómate un momento y
          decide qué vienes a buscar aquí.
        </p>
        <p className="mx-auto mt-2 max-w-[44ch] text-[15px] leading-[1.75] text-neutral-400">
          Después, dale al vídeo.
        </p>

        <div className="mt-8 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-900 shadow-sm">
          <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${VIDEO_BIENVENIDA}?rel=0&modestbranding=1`}
              title="Bienvenida a WildMap"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
              style={{ border: 0 }}
            />
          </div>
        </div>

        <BotonEntrar />

        <p className="mt-5 text-[12px] text-neutral-400">
          Esta pantalla solo aparece hoy.
        </p>
      </div>
    </div>
  )
}
