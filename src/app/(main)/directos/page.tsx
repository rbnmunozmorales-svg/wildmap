import { getDirectos } from '@/features/directos/service'
import { Directos } from '@/features/directos/components/Directos'

/**
 * LOS DIRECTOS · uno por semana.
 *
 * Los sube Rubén y los ve toda la familia. El más reciente arriba,
 * porque el que se busca casi siempre es el último.
 */
/**
 * Siempre recién leída. Sin esto, Next puede servir la lista guardada
 * de antes: subes el directo de la semana, entras, y arriba sigue
 * abierto el de la semana pasada.
 */
export const dynamic = 'force-dynamic'

export default async function DirectosPage() {
  const directos = await getDirectos('11.10k')

  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-9">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Cada semana
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Directos 11.10K
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          Si no pudiste asistir a la última mentoría en directo, aquí las
          tienes todas.
        </p>
      </header>

      <Directos directos={directos} />
    </div>
  )
}
