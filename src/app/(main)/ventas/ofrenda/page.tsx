import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { FASES, CIERRE, claveDe, TOTAL_PREGUNTAS } from '@/features/ofrenda/metodo'
import { Pregunta } from '@/features/ofrenda/components/Pregunta'

/**
 * GUION OFRENDA · el entregable del bloque 5.
 *
 * Las 21 preguntas son de Rubén y son las mismas para todos. Lo que
 * cambia de un alumno a otro es cómo las formula con las palabras de
 * SU cliente, y eso es lo que se escribe y se guarda aquí.
 *
 * No es un formulario que haya que "completar" para desbloquear nada:
 * es la chuleta que se tiene delante en la llamada.
 */
export default async function OfrendaPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const { data: guion, error } = await supabase
    .from('guiones_ofrenda')
    .select('notas')
    .eq('launch_id', launch.id)
    .maybeSingle()

  if (error) {
    console.error(`[ofrenda] no se pudo leer el guion: ${error.message}`)
  }

  const notas = (guion?.notas as Record<string, string> | undefined) ?? {}
  const escritas = Object.values(notas).filter((v) => v?.trim()).length

  return (
    <div className="mx-auto max-w-[900px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
            Bloque 5 · Guion de ventas
          </p>
          <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
            Método OFRENDA
          </h1>
          <p className="mt-2.5 max-w-lg text-[14px] leading-[1.7] text-neutral-500">
            {TOTAL_PREGUNTAS} preguntas para una conversación de venta que
            sirve, no que convence.
          </p>
        </div>
        <p className="text-[11.5px] text-neutral-500">
          {escritas} de {TOTAL_PREGUNTAS} preparadas
        </p>
      </header>

      <div className="mt-10 space-y-5">
        {FASES.map((fase) => (
          <section
            key={fase.letra}
            className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7 shadow-[0_1px_2px_rgba(42,26,30,0.03)]"
          >
            <div className="flex items-baseline gap-3.5">
              <span className="bg-oro-texto bg-clip-text text-[26px] font-bold leading-none text-transparent">
                {fase.letra}
              </span>
              <div>
                <h2 className="text-[15px] font-bold tracking-[-0.01em] text-neutral-900">
                  {fase.nombre}
                </h2>
                <p className="mt-0.5 text-[12px] text-neutral-500">
                  {fase.proposito}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              {fase.preguntas.map((texto, i) => {
                const clave = claveDe(fase, i)
                return (
                  <Pregunta
                    key={clave}
                    launchId={launch.id}
                    clave={clave}
                    texto={texto}
                    inicial={notas[clave] ?? ''}
                  />
                )
              })}
            </div>
          </section>
        ))}

        {/* El cierre. No lleva campos: es la secuencia que se recita. */}
        <section className="rounded-2xl bg-salvaje-deep px-8 py-7">
          <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-nivel-marca-light">
            Cierre del método
          </h2>
          <ol className="mt-5 space-y-3">
            {CIERRE.map((paso, i) => (
              <li key={paso} className="flex items-baseline gap-3">
                <span className="text-[11px] font-bold text-white/35">
                  {i + 1}
                </span>
                <span className="text-[14px] leading-[1.6] text-white/85">
                  {paso}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="mt-8">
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
