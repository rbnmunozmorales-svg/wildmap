import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { Guion } from '@/features/ofrenda/components/Guion'
import type { Guion as TGuion } from '@/features/ofrenda/metodo'

/**
 * GUION OFRENDA · el entregable del bloque de ventas.
 *
 * Las siete fases y el cierre son de Rubén y son las mismas para todos.
 * Las preguntas NO: las escribe cada uno con las palabras de su cliente.
 *
 * No es un formulario que haya que completar para desbloquear nada. Es
 * la chuleta que se tiene delante durante la llamada, y por eso al
 * entrar se ve el guion y no el formulario.
 */
export default async function OfrendaPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('guiones_ofrenda')
    .select('notas')
    .eq('launch_id', launch.id)
    .maybeSingle()

  if (error) {
    console.error(`[ofrenda] no se pudo leer el guion: ${error.message}`)
  }

  // Se acepta solo lo que tiene la forma esperada. Un jsonb es libre y
  // aquí puede haber quedado el formato antiguo de una versión previa.
  const crudo = (data?.notas ?? {}) as Record<string, unknown>
  const inicial: TGuion = {}
  for (const [letra, valor] of Object.entries(crudo)) {
    if (Array.isArray(valor)) {
      inicial[letra] = valor.filter((v): v is string => typeof v === 'string')
    }
  }

  return (
    <div className="mx-auto max-w-[820px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-9">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Ventas · tu llamada
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Método OFRENDA
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          Una conversación que sirve, no que convence. Siete fases para
          entender de verdad a quien tienes delante, y un cierre para
          proponerle lo que necesita.
        </p>
      </header>

      <Guion launchId={launch.id} inicial={inicial} />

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
