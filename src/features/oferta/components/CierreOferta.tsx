import Link from 'next/link'
import { TOTAL_PASOS } from '../pasos'

/**
 * EL FINAL DE LA OFERTA.
 *
 * Cada paso se guarda solo, en su tarjeta. Aquí no hay un botón de
 * guardar y no debe haberlo: sería mentir sobre lo que hace, porque a
 * estas alturas ya no queda nada por guardar.
 *
 * Lo que faltaba es lo otro, saber si está TERMINADA. Una pantalla de
 * once pasos sin un final deja la sensación de haberla dejado a medias
 * aunque esté entera.
 */
export function CierreOferta({
  faltan,
  cuantos,
}: {
  /**
   * Los pasos que siguen vacíos. Cada uno con su título y con el
   * ancla del sitio donde se rellena: la pastilla parecía un botón y
   * no hacía nada, que es la peor de las dos opciones. O lleva a algún
   * sitio, o no parece pulsable.
   */
  faltan: { titulo: string; ancla: string }[]
  /**
   * Cuántos PASOS faltan, que no es lo mismo que cuántas pastillas hay
   * debajo: el paso 4 son dos casillas, el "es para ti" y el "no es
   * para ti". Contando pastillas salía "te quedan 12 pasos" en una
   * oferta que tiene once.
   */
  cuantos: number
}) {
  const lista = faltan.length > 0

  return (
    <section
      className="mt-6 rounded-xl p-px"
      style={{
        backgroundImage: lista
          ? 'linear-gradient(120deg,#0E1A19 0%,#244B4B 24%,#3F7E7C 46%,#8FC2C2 52%,#3F7E7C 60%,#244B4B 78%,#0E1A19 100%)'
          : 'linear-gradient(120deg,#7A5410 0%,#B8873C 22%,#E4C169 42%,#F9E5AC 50%,#E4C169 58%,#B8873C 78%,#7A5410 100%)',
      }}
    >
      <div className="rounded-[11px] bg-cream px-7 py-6">
        {lista ? (
          <>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
              Para terminar
            </p>
            <h2 className="mt-2.5 text-[19px] font-bold tracking-[-0.015em] text-neutral-900">
              Te {cuantos === 1 ? 'queda un paso' : `quedan ${cuantos} pasos`}
            </h2>
            <p className="mt-2 text-[13px] leading-[1.7] text-neutral-500">
              Cada paso se guarda solo al escribirlo. Estos siguen en blanco.
              Pulsa y te lleva.
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {faltan.map((f) => (
                <li key={f.ancla}>
                  <a
                    href={`#${f.ancla}`}
                    className="block rounded-full border border-neutral-200 bg-off-white px-3.5 py-1.5 text-[11.5px] font-semibold text-neutral-600 transition-colors hover:border-salvaje hover:text-salvaje-deep"
                  >
                    {f.titulo} ↑
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
              Los {TOTAL_PASOS} pasos, hechos
            </p>
            <h2 className="mt-2.5 text-[19px] font-bold tracking-[-0.015em] text-neutral-900">
              Tu oferta está lista
            </h2>
            <p className="mt-2 max-w-lg text-[13px] leading-[1.7] text-neutral-500">
              Ya está guardada. De aquí sale sola la parte de la oferta de tu
              presentación del evento. Cierra el módulo en Fundamentos para
              seguir el camino.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/formacion/fundamentos"
                prefetch
                className="bg-salvaje-deep rounded-lg px-5 py-2.5 text-[12.5px] font-bold text-white"
              >
                Cerrar el módulo
              </Link>
              <Link
                href="/camino"
                prefetch
                className="rounded-lg border border-neutral-200 bg-off-white px-5 py-2.5 text-[12.5px] font-semibold text-neutral-700 transition-colors hover:border-neutral-300"
              >
                Volver a tu camino
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
