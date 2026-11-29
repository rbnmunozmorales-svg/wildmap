import Link from 'next/link'
import { Panel } from '@/shared/components/ui/Panel'

const EUROS = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

/**
 * LA META, al final del último módulo.
 *
 * Dos puertas y una sola pregunta: ¿ya has pasado los diez mil?
 *
 * No se la preguntamos, la miramos. El número está en sus resultados y
 * preguntar por algo que ya sabes es hacerle trabajar de más. Pero sí
 * dejamos la salida de al lado, porque puede haber facturado fuera de
 * aquí y entonces el número de WildMap se queda corto.
 *
 * Y las dos puertas llevan a algo que se hace hoy. Ni «enhorabuena» a
 * secas ni «sigue intentándolo»: o cuentas tu historia, o pones la
 * fecha del siguiente.
 */
export function LaMeta({ facturado }: { facturado: number | null }) {
  const cifra = facturado ?? 0
  const llegado = cifra >= 10_000
  const falta = Math.max(0, 10_000 - cifra)

  if (llegado) {
    return (
      <Panel borde="oro" className="mt-9">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Líder Salvaje
        </p>
        <h2 className="mt-2.5 text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-neutral-900">
          Has pasado los diez mil
        </h2>
        <p className="mt-3 max-w-[54ch] text-[13.5px] leading-[1.75] text-neutral-600">
          {EUROS.format(cifra)} facturados. Eso era exactamente lo que prometía
          11.10K, y lo has hecho tú.
        </p>
        <p className="mt-3 max-w-[54ch] text-[13.5px] leading-[1.75] text-neutral-600">
          Queda una cosa, y no es para ti: es para quien está hoy donde estabas
          tú hace unos meses y todavía no se atreve.
        </p>
        <Link
          href="/testimonio"
          prefetch
          className="bg-metal-oro mt-7 inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-[13px] font-bold"
        >
          Contar cómo fue
          <span aria-hidden className="text-[11px] opacity-60">
            →
          </span>
        </Link>
      </Panel>
    )
  }

  return (
    <Panel borde="verde" className="mt-9">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
        La meta
      </p>
      <h2 className="mt-2.5 text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-neutral-900">
        Te faltan {EUROS.format(falta)}
      </h2>
      <p className="mt-3 max-w-[54ch] text-[13.5px] leading-[1.75] text-neutral-600">
        Llevas {EUROS.format(cifra)}. El camino no se acaba aquí: se vuelve a
        empezar, y la segunda vuelta se da con todo montado. La página, el
        evento, los mensajes y los anuncios ya son tuyos.
      </p>
      <p className="mt-3 max-w-[54ch] text-[13.5px] leading-[1.75] text-neutral-600">
        Lo único que hace falta es una fecha nueva.
      </p>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <Link
          href="/mi-lanzamiento/evento"
          prefetch
          className="bg-metal-verde inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-[13px] font-bold text-white"
        >
          Poner fecha al siguiente
          <span aria-hidden className="text-[11px] opacity-60">
            →
          </span>
        </Link>
        <Link
          href="/mi-lanzamiento/checklist"
          prefetch
          className="rounded-lg border border-neutral-200 bg-off-white px-5 py-2.5 text-[12.5px] font-semibold text-neutral-700 transition-colors hover:border-neutral-300"
        >
          Ver la cuenta atrás
        </Link>
      </div>

      {/* La salida de al lado. Puede haber cobrado por fuera y aquí no
          constar: entonces el número miente y la puerta es la otra. */}
      <p className="mt-5 text-[12px] leading-[1.6] text-neutral-400">
        ¿Ya los has pasado y aquí no aparece?{' '}
        <Link href="/post-lanzamiento" prefetch className="font-semibold text-salvaje">
          Apunta los números de tu lanzamiento
        </Link>{' '}
        y esta pantalla cambia sola.
      </p>
    </Panel>
  )
}
