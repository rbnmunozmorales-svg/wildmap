import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { loadOrGenerateOferta } from '@/features/oferta/services/ofertaService'
import {
  OfertaBlockCard,
  IncluyeCard,
  ValidacionCard,
} from '@/features/oferta/components'
import type { IncluyeItem } from '@/features/oferta/prompts'
import type { Oferta } from '@/types/database'

// La primera carga puede tardar ~15-30s mientras la IA pre-genera los
// 7 bloques en paralelo. Visitas siguientes son instantáneas (lee de DB).
export const maxDuration = 60

export default async function OfertaPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  // Pre-genera y persiste todos los bloques vacíos. Si algún bloque
  // falla (IA sin créditos, timeout, etc.) se queda vacío y el usuario
  // puede regenerarlo manualmente con el botón "✦ Regenerar con IA".
  await loadOrGenerateOferta(launch.id)

  const supabase = await createClient()
  const { data: oferta } = await supabase
    .from('ofertas')
    .select('*')
    .eq('launch_id', launch.id)
    .maybeSingle()

  const o = (oferta ?? {}) as Partial<Oferta>
  const incluyeItems = (o.incluye ?? []) as IncluyeItem[]

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <h1 className="text-[22px] font-bold text-salvaje-deep">Oferta</h1>
        <p className="mt-1.5 max-w-xl text-[13px] leading-[1.6] text-neutral-500">
          Los 8 bloques que componen la venta de tu lanzamiento. Edita manual
          o regenera cada uno con IA según la metodología del curso 11.10K.
        </p>
      </header>

      <div className="space-y-4">
        <OfertaBlockCard
          launchId={launch.id}
          block="headline"
          number={1}
          title="~1 línea"
          description="Titular principal"
          initialValue={o.headline ?? ''}
        />
        <OfertaBlockCard
          launchId={launch.id}
          block="problema"
          number={2}
          title="80–150 palabras"
          description="Descripción del problema"
          initialValue={o.problema ?? ''}
        />
        <OfertaBlockCard
          launchId={launch.id}
          block="solucion"
          number={3}
          title="120–200 palabras"
          description="Tu solución diferenciada"
          initialValue={o.solucion ?? ''}
        />
        <IncluyeCard launchId={launch.id} items={incluyeItems} />
        <OfertaBlockCard
          launchId={launch.id}
          block="escasez_urgencia_garantia"
          number={5}
          title="~100–150 palabras"
          description="Escasez · Urgencia · Garantía"
          initialValue={o.escasez_urgencia_garantia ?? ''}
        />
        <OfertaBlockCard
          launchId={launch.id}
          block="nombre_evento"
          number={6}
          title="2–6 palabras"
          description="Nombre del evento"
          initialValue={o.nombre_evento ?? ''}
        />
        <OfertaBlockCard
          launchId={launch.id}
          block="cta"
          number={7}
          title="Botón + microcopy"
          description="CTA principal"
          initialValue={o.cta ?? ''}
        />
        <ValidacionCard raw={o.validacion ?? null} />
      </div>
    </div>
  )
}
