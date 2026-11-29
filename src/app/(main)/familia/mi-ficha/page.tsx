import Link from 'next/link'
import {
  getMiFicha,
  getMisMetricas,
} from '@/features/familia/services/familiaService'
import { FormularioFicha } from '@/features/familia/components/FormularioFicha'
import { MisNumeros } from '@/features/familia/components/MisNumeros'

export default async function MiFichaPage() {
  const [inicial, metricas] = await Promise.all([getMiFicha(), getMisMetricas()])

  return (
    <div className="mx-auto max-w-[900px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-9">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Los Salvajes
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Mi ficha
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          Lo que verá el resto de la familia. Corta a propósito: todo lo que el
          sistema ya sabe de ti no se pregunta.
        </p>
      </header>

      <FormularioFicha inicial={inicial} />

      <div className="mt-5">
        <MisNumeros metricas={metricas} />
      </div>

      <div className="mt-9">
        <Link
          href="/familia"
          prefetch
          className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
        >
          ← Ver la familia
        </Link>
      </div>
    </div>
  )
}
