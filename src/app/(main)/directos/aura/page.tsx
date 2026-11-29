import { getDirectos } from '@/features/directos/service'
import { Directos } from '@/features/directos/components/Directos'

/**
 * LOS DIRECTOS DE AURA DORADA.
 *
 * La misma pantalla que la de 11.10K, con los mismos permisos y el
 * mismo comportamiento. Lo único que cambia es de qué sala saca los
 * vídeos.
 *
 * Mientras Aura Dorada no tenga su propia sección montada, esta es la
 * puerta por donde entran sus mentorías semanales.
 */
export const dynamic = 'force-dynamic'

export default async function DirectosAuraPage() {
  const directos = await getDirectos('aura')

  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-9">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Cada semana
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Directos Aura Dorada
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
