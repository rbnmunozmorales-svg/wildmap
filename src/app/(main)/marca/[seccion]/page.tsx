import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import {
  getMarca,
  getFundamentos,
  hayFundamentos,
} from '@/features/marca/services/marcaService'
import { FormularioMarca } from '@/features/marca/components/FormularioMarca'
import { Marca } from '@/features/marca/components/Marca'
import { SECCIONES, esSeccion } from '@/features/marca/pestanas'

/**
 * MARCA · el entregable del bloque 4.
 *
 * Tres estados, y el orden importa:
 *   1. Sin brand book  → las 8 preguntas.
 *   2. Con brand book  → las 4 decisiones, y debajo la ejecución.
 *   3. Ya decidido     → tu marca en una pantalla, arriba del todo.
 *
 * Lo que se busca no es un documento bonito, es que el alumno salga de
 * aquí sabiendo decir en voz alta qué solo él puede decir, contra qué
 * va, qué repite siempre y de qué color es.
 */
/** Una URL por seccion, para que el menu de la izquierda sepa donde estas. */
export function generateStaticParams() {
  return SECCIONES.map((s) => ({ seccion: s.id }))
}

/**
 * El cliente ideal en una linea.
 *
 * En la tarjeta de las cuatro frases no cabe la ficha entera, y
 * tampoco hace falta: lo que tiene que poder recitar es a quien le
 * habla, no el listado de sus miedos.
 */
function resumenCliente(
  avatar: Record<string, unknown> | null,
  promesa: string | null,
): string | null {
  const nombre = avatar?.nombre_ficticio
  const contexto = avatar?.contexto
  const trozos = [nombre, contexto].filter(
    (x): x is string => typeof x === 'string' && x.trim() !== '',
  )
  if (trozos.length) return trozos.join(', ')
  return promesa && promesa.trim() ? promesa : null
}

export default async function SeccionMarcaPage({
  params,
}: {
  params: Promise<{ seccion: string }>
}) {
  const { seccion } = await params
  if (!esSeccion(seccion)) notFound()

  // El generador solo se PINTA en la primera seccion. Con `hidden`
  // seguiria montandose en las seis, cargando su javascript para nada.
  const esPrimera = seccion === SECCIONES[0].id

  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const [{ respuestas, brandbook, elecciones }, fundamentos] = await Promise.all([
    getMarca(launch.id),
    getFundamentos(launch.id),
  ])

  return (
    <div className="mx-auto max-w-[1000px] px-5 py-6 sm:px-10 sm:py-10">
      <header>
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 4 · Marca y sistema de contenido
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Tu marca
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          No es lo que dices que eres. Es lo que sienten cuando te encuentran.
        </p>
      </header>

      {/* ── LAS CUATRO FRASES ──
          Si sabe recitar estas cuatro, tiene marca. Si no, no la tiene
          por muchos colores que haya elegido. Por eso van arriba del
          todo y en las tres secciones. */}
      {elecciones?.factorX && (
        <section className="mt-9 rounded-2xl bg-salvaje-deep px-9 py-8">
          <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-nivel-marca-light">
            Tu marca en cuatro frases
          </h2>

          <dl className="mt-7 space-y-6">
            {(
              [
                [
                  'Soy',
                  elecciones.tresPalabras?.filter(Boolean).join(' · ') ||
                    elecciones.mision,
                ],
                ['Hablo a', resumenCliente(fundamentos.avatar, fundamentos.promesa)],
                ['Solo yo puedo decir', elecciones.factorX],
                ['Voy contra', elecciones.enemigo],
              ] as const
            ).map(([etiqueta, valor]) =>
              valor ? (
                <div key={etiqueta}>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">
                    {etiqueta}
                  </dt>
                  <dd className="mt-1.5 text-[17px] font-bold leading-[1.4] text-white">
                    {valor}
                  </dd>
                </div>
              ) : null,
            )}
          </dl>

          {Object.keys(elecciones.paleta ?? {}).length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2.5 border-t border-white/15 pt-6">
              {Object.entries(elecciones.paleta).map(([rol, hex]) => (
                <span
                  key={rol}
                  title={`${rol} · ${hex}`}
                  className="h-7 w-7 rounded-md border border-white/20"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── EL PASO PREVIO ──
          Las cuatro preguntas de las que sale todo. Van ARRIBA y a la
          vista mientras no haya marca generada; despues se pliegan,
          porque ya han hecho su trabajo. */}
      {/* El generador vive SOLO en la primera seccion. Repetirlo en
          las seis empujaba el contenido de cada una fuera de la
          pantalla, y son las mismas cuatro preguntas seis veces. */}
      {esPrimera && (
      <div className="mt-9">
        {!brandbook ? (
          <section className="rounded-2xl border border-nivel-marca-light/40 bg-nivel-marca-faint px-8 py-7">
            <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-nivel-marca-deep">
              Empieza por aquí
            </h2>
            <p className="mt-3 max-w-xl text-[13.5px] leading-[1.7] text-neutral-700">
              Tres datos y ya. Tu cliente ideal y tu promesa los tengo de
              Fundamentos, y tu historia sale de las cinco preguntas de aquí
              abajo. Contéstalas antes de generar y tu Factor X saldrá mucho
              más concreto.
            </p>
            {!hayFundamentos(fundamentos) && (
              <p className="mt-4 text-[12.5px] leading-[1.6] text-neutral-600">
                Todavía no has cerrado tu avatar en Fundamentos. Puedes seguir,
                pero saldrá más genérico de lo que debería.
              </p>
            )}
            <div className="mt-7">
              <FormularioMarca launchId={launch.id} inicial={respuestas} />
            </div>
          </section>
        ) : (
          <details className="rounded-2xl border border-neutral-200 bg-cream px-8 py-6">
            <summary className="cursor-pointer text-[12.5px] font-semibold text-neutral-700">
              Cambiar mis respuestas y volver a generar
            </summary>
            <div className="mt-7">
              <FormularioMarca launchId={launch.id} inicial={respuestas} rehacer />
            </div>
          </details>
        )}
      </div>
      )}

      {/* ── LAS SEIS PESTAÑAS ──
          Se ven SIEMPRE, haya marca generada o no. La estructura de una
          marca es la misma antes y despues, y esconderla dejaba al
          alumno delante de un formulario sin saber a donde llevaba. */}
      <div className="mt-9">
        <Marca
          launchId={launch.id}
          brandbook={brandbook}
          inicial={elecciones}
          clienteIdeal={fundamentos.avatar}
          promesa={fundamentos.promesa}
          seccion={seccion}
        />
      </div>

      <div className="mt-10">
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
