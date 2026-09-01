import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MODULOS, buscarModulo } from '@/features/formacion/modulos'
import { Aula } from '@/features/formacion/components/Aula'
import { BLOQUES } from '@/features/camino/bloques'
import { Sello } from '@/features/formacion/components/Sello'

export function generateStaticParams() {
  return MODULOS.map((m) => ({ modulo: m.id }))
}

/**
 * LA FORMACIÓN DE UN MÓDULO.
 *
 * Un reproductor arriba, las clases debajo, y al final el ENTREGABLE.
 *
 * Lo último no es decoración. Sin ello esto es Netflix: ves seis
 * clases seguidas, te sientes productivo y no has entregado nada. Con
 * ello, la formación desemboca donde tiene que desembocar, en la
 * pantalla donde se trabaja.
 */
export default async function FormacionPage({
  params,
}: {
  params: Promise<{ modulo: string }>
}) {
  const { modulo } = await params
  const m = buscarModulo(modulo)
  if (!m) notFound()

  // El módulo de formación y el del camino son el mismo, atados por su
  // número. De ahí sale el entregable, sin duplicarlo.
  const bloque = BLOQUES.find((b) => b.numero === m.numero)

  return (
    <div className="mx-auto max-w-[900px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-8">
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
        <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-9 text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
            Todavía sin clases
          </p>
          <p className="mx-auto mt-4 max-w-md text-[13.5px] leading-[1.7] text-neutral-600">
            Las clases de este módulo aún no están cargadas. En cuanto lo estén,
            aparecen aquí.
          </p>
        </section>
      ) : (
        <Aula moduloId={m.id} lecciones={m.lecciones} />
      )}

      {/* ── DONDE DESEMBOCA ── */}
      {bloque && (
        <section className="mt-9 rounded-2xl bg-salvaje-deep px-9 py-8">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-nivel-marca-light">
            Cuando termines
          </p>
          <h2 className="mt-4 max-w-2xl text-[22px] font-bold leading-[1.25] tracking-[-0.015em] text-white">
            {bloque.accion}
          </h2>
          <p className="mt-3 max-w-lg text-[13.5px] leading-[1.7] text-white/60">
            Este módulo se cierra con {bloque.entregable.charAt(0).toLowerCase()}
            {bloque.entregable.slice(1)}. Verlo entero no lo cierra.
          </p>

          {bloque.ruta ? (
            <Link
              href={bloque.ruta}
              prefetch
              className="mt-7 inline-flex items-center gap-2 rounded-lg bg-cream px-6 py-3 text-[13.5px] font-bold text-salvaje-deep transition-colors hover:bg-white"
            >
              Hacerlo ahora
              <span aria-hidden className="text-[11px] opacity-60">
                →
              </span>
            </Link>
          ) : (
            bloque.sinPantalla && (
              <p className="mt-6 text-[12px] text-white/45">{bloque.sinPantalla}</p>
            )
          )}
        </section>
      )}

      <div className="mt-8">
        <Link
          href="/camino"
          prefetch
          className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
        >
          ← Volver a tu camino
        </Link>
      </div>

      <Sello />
    </div>
  )
}
