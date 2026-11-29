import Link from 'next/link'
import { soyAdmin } from '@/lib/supabase/admin'
import { getFamilia } from '@/features/familia/services/familiaService'
import { Tarjeta } from '@/features/familia/components/Tarjeta'

/**
 * LA FAMILIA SALVAJE.
 *
 * Todos se ven entre todos: es lo que inspira y lo que crea la
 * competición sana que quiere Rubén. Ordenados por lo facturado, que
 * es el marcador de verdad del programa.
 *
 * Cada tarjeta está montada para valer también como CASO DE ÉXITO,
 * así que esta pantalla es a la vez el directorio de la comunidad y la
 * prueba social del programa.
 */
export default async function FamiliaPage() {
  const [familia, admin] = await Promise.all([getFamilia(), soyAdmin()])

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-6 sm:px-10 sm:py-10">
      {/* El boton se ancla ARRIBA, no abajo.
          Con `items-end` bajaba a la altura de la ultima linea del
          parrafo, asi que su sitio cambiaba cada vez que el texto
          ganaba o perdia una linea. Arriba siempre esta donde el ojo
          lo busca, junto al titulo. */}
      {/* En columna en el móvil y en fila a partir de tableta.
          Antes era una sola fila con `flex-wrap`, pero el bloque de
          texto llevaba `min-w-0`, o sea "encoge todo lo que haga
          falta". Y encogía: en un móvil se quedaba en cien píxeles y
          el párrafo salía a una palabra por línea. Con `flex-col` no
          hay nada que encoger, se apilan y ya. */}
      <header className="flex flex-col gap-5 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-x-10">
        <div className="min-w-0 sm:flex-1">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
            La familia
          </p>
          <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
            Los Salvajes
          </h1>
          {/* Texto de Rubén, palabra por palabra.
              Dos párrafos porque hace dos cosas distintas: el primero
              dice desde dónde se actúa aquí, el segundo qué se hace
              con los demás. Juntos en un bloque, la segunda idea se
              perdía dentro de la primera. */}
          <div className="mt-2.5 max-w-[860px] space-y-3 text-[14px] leading-[1.7] text-neutral-500">
            <p>
              Los salvajes “no necesitamos nada” pero actuamos como
              profesionales para “conquistarlo todo”. Aquí todos caminamos en
              la misma dirección para vivir muy bien de lo que sabemos
              ayudando a otras personas con ello.
            </p>
            <p>
              Este es el entorno que eliges, cada uno en su momento, a su
              tiempo y en su proceso, usa a tus compañeros para impulsarte y
              usa tus acciones para inspirar al resto y elevar los estándares.
            </p>
          </div>
        </div>

        {/* La puerta de entrada al programa vive AQUÍ, junto a la
            gente que ya está dentro, y no en el menú de todos. Solo la
            ve Rubén: para cualquier otro, esta pantalla es exactamente
            la de siempre. */}
        <div className="flex flex-wrap items-center gap-3">
          {admin && (
            <Link
              href="/admision"
              prefetch
              className="bg-metal-oro rounded-lg px-5 py-2.5 text-[13px] font-bold"
            >
              Admitir a un salvaje
            </Link>
          )}
          <Link
            href="/familia/mi-ficha"
            prefetch
            className="bg-salvaje-deep rounded-lg px-5 py-2.5 text-[13px] font-bold text-white"
          >
            Mi ficha
          </Link>
        </div>
      </header>

      {familia.length === 0 ? (
        <section className="mt-9 rounded-2xl border border-neutral-200 bg-cream px-8 py-12 text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
            Todavía no hay nadie
          </p>
          <p className="mx-auto mt-4 max-w-md text-[13.5px] leading-[1.7] text-neutral-600">
            Sé el primero. Rellena tu ficha y el resto de salvajes podrá
            encontrarte.
          </p>
          <Link
            href="/familia/mi-ficha"
            prefetch
            className="mt-6 inline-block rounded-lg bg-salvaje-deep px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-salvaje"
          >
            Crear mi ficha
          </Link>
        </section>
      ) : (
        <>
          {/* El podio y el resto.
              Los tres primeros llevan metal, del cuarto en adelante se
              está fuera del ranking. La línea de separación existe
              para que ese corte se entienda y no parezca que el borde
              dorado se ha roto. */}
          <div className="mt-8 space-y-4">
            {familia.slice(0, 3).map((f, i) => (
              <Tarjeta key={f.id} f={f} puesto={i + 1} />
            ))}
          </div>

          {familia.length > 3 && (
            <>
              <p className="mt-10 border-t border-neutral-200 pt-6 text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
                Los Salvajes
              </p>
              <div className="mt-4 space-y-4">
                {familia.slice(3).map((f, i) => (
                  <Tarjeta key={f.id} f={f} puesto={i + 4} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
