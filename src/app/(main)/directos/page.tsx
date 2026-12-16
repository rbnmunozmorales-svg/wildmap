import Link from 'next/link'
import { getDirectos } from '@/features/directos/service'
import { Directos } from '@/features/directos/components/Directos'
import { SECCIONES, type Seccion } from '@/features/directos/tipos'

/**
 * LOS DIRECTOS · uno por semana.
 *
 * Los sube Rubén y los ve toda la familia. El más reciente arriba,
 * porque el que se busca casi siempre es el último.
 *
 * Arriba, dos pestañas: la mentoría semanal (la lista de siempre) y los
 * apartados (hoy, FeedBack de Lanzamientos). Cada pestaña es un enlace
 * con ?apartado=, así se puede compartir y no hace falta estado.
 */
/**
 * Siempre recién leída. Sin esto, Next puede servir la lista guardada
 * de antes: subes el directo de la semana, entras, y arriba sigue
 * abierto el de la semana pasada.
 */
export const dynamic = 'force-dynamic'

export default async function DirectosPage({
  searchParams,
}: {
  searchParams: Promise<{ apartado?: string }>
}) {
  const { apartado } = await searchParams
  const seccion: Seccion | null =
    apartado && apartado in SECCIONES ? (apartado as Seccion) : null
  const directos = await getDirectos('11.10k', seccion)

  const pestanas: { href: string; nombre: string; activa: boolean }[] = [
    { href: '/directos', nombre: 'Mentorías', activa: seccion === null },
    ...(Object.keys(SECCIONES) as Seccion[]).map((s) => ({
      href: `/directos?apartado=${s}`,
      nombre: SECCIONES[s].nombre,
      activa: seccion === s,
    })),
  ]

  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Cada semana
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Directos 11.10K
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          {seccion
            ? SECCIONES[seccion].descripcion
            : 'Si no pudiste asistir a la última mentoría en directo, aquí las tienes todas.'}
        </p>
      </header>

      <nav className="mb-8 flex flex-wrap gap-2" aria-label="Apartados de los directos">
        {pestanas.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            aria-current={p.activa ? 'page' : undefined}
            className={`rounded-lg px-4 py-2 text-[13px] font-bold transition-colors ${
              p.activa
                ? 'bg-salvaje-deep text-white'
                : 'border border-neutral-200 bg-cream text-neutral-600 hover:border-neutral-300'
            }`}
          >
            {p.nombre}
          </Link>
        ))}
      </nav>

      {/* key: al cambiar de pestaña el reproductor vuelve al primero. */}
      <Directos key={seccion ?? 'mentorias'} directos={directos} />
    </div>
  )
}
