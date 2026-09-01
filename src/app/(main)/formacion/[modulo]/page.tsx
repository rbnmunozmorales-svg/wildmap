import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MODULOS, buscarModulo } from '@/features/formacion/modulos'

export function generateStaticParams() {
  return MODULOS.map((m) => ({ modulo: m.id }))
}

/**
 * LA FORMACIÓN DE UN MÓDULO.
 *
 * Los vídeos viven en YouTube y aquí solo se incrustan. Se llega desde
 * el menú, dentro del bloque al que pertenecen, para que aprender y
 * aplicar estén en el mismo sitio.
 */
export default async function FormacionPage({
  params,
}: {
  params: Promise<{ modulo: string }>
}) {
  const { modulo } = await params
  const m = buscarModulo(modulo)
  if (!m) notFound()

  return (
    <div className="mx-auto max-w-[900px] px-5 py-6 sm:px-10 sm:py-10">
      <header>
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Módulo {m.numero} · Formación
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          {m.nombre}
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          {m.proposito}
        </p>
      </header>

      {m.lecciones.length === 0 ? (
        <section className="mt-9 rounded-2xl border border-neutral-200 bg-cream px-8 py-9 text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
            Todavía sin vídeos
          </p>
          <p className="mx-auto mt-4 max-w-md text-[13.5px] leading-[1.7] text-neutral-600">
            Las clases de este módulo aún no están enlazadas. En cuanto lo
            estén, aparecen aquí.
          </p>
        </section>
      ) : (
        <div className="mt-9 space-y-6">
          {m.lecciones.map((l, i) => (
            <section
              key={l.titulo}
              className="overflow-hidden rounded-2xl border border-neutral-200 bg-cream"
            >
              {l.youtube ? (
                /* 16:9 sin depender de plugins: el truco del padding. */
                <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
                  <iframe
                    className="absolute inset-0 h-full w-full"
                    src={`https://www.youtube-nocookie.com/embed/${l.youtube}?rel=0&modestbranding=1`}
                    title={l.titulo}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="flex items-center justify-center bg-neutral-100 py-14">
                  <span className="text-[12.5px] text-neutral-400">
                    Vídeo pendiente de enlazar
                  </span>
                </div>
              )}

              <div className="px-8 py-6">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                  Clase {i + 1}
                </p>
                <h2 className="mt-2 text-[17px] font-bold tracking-[-0.01em] text-neutral-900">
                  {l.titulo}
                </h2>
                {l.resumen && (
                  <p className="mt-2 text-[13.5px] leading-[1.7] text-neutral-600">
                    {l.resumen}
                  </p>
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="mt-9">
        <Link
          href="/camino"
          prefetch
          className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
        >
          ← Volver a tu camino
        </Link>
      </div>
    </div>
  )
}
