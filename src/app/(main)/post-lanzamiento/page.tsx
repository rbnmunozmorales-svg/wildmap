import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { FormularioResultado } from '@/features/resultados/components/FormularioResultado'
import type { DatosResultado } from '@/features/resultados/tipos'

/**
 * POST LANZAMIENTO · el entregable del bloque 9.
 *
 * Aquí el alumno mete los números de su lanzamiento, y de aquí salen
 * el Panel y Resultados. Sin esta pantalla los datos solo entraban a
 * mano en la base de datos, así que el panel de un cliente nuevo
 * estaba condenado a quedarse vacío para siempre.
 */
export default async function PostLanzamientoPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const { data: fila, error } = await supabase
    .from('launch_results')
    .select('*')
    .eq('launch_id', launch.id)
    .maybeSingle()

  if (error) {
    console.error(`[post-lanzamiento] no se pudo leer: ${error.message}`)
  }

  // null significa "no lo sabemos" y en el formulario es un hueco. Que
  // no se cuele un cero por el camino.
  const texto = (v: unknown) => (v === null || v === undefined ? '' : String(v))

  const inicial: DatosResultado = {
    nombre: texto(fila?.nombre) || launch.name || 'Mi lanzamiento',
    fecha_evento: texto(fila?.fecha_evento).slice(0, 10),
    fecha_cierre: texto(fila?.fecha_cierre).slice(0, 10),
    estado: texto(fila?.estado) || 'en_curso',
    inversion_ads: texto(fila?.inversion_ads),
    leads: texto(fila?.leads),
    asistentes: texto(fila?.asistentes),
    llamadas: texto(fila?.llamadas),
    ventas: texto(fila?.ventas),
    facturacion: texto(fila?.facturacion),
    objetivo_ventas: texto(fila?.objetivo_ventas),
    objetivo_facturacion: texto(fila?.objetivo_facturacion),
    notas: texto(fila?.notas),
  }

  // Lo que ya tenía ANTES de este lanzamiento, para saber de qué
  // insignia parte y a cuál sube al escribir su cifra.
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { data: previos } = user
    ? await supabase
        .from('launch_results')
        .select('facturacion')
        .eq('owner_id', user.id)
        .neq('launch_id', launch.id)
    : { data: [] }
  const facturadoAntes = (previos ?? []).reduce(
    (n, r) => n + Number((r as { facturacion: number | null }).facturacion ?? 0),
    0,
  )

  return (
    <div className="mx-auto max-w-[1000px] px-5 py-6 sm:px-10 sm:py-10">
      <header>
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 9 · Ventas y métricas
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Cierra el ciclo
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          Los números que metas aquí son los que verás en tu panel y en
          Resultados. Sin ellos no puedes saber qué repetir en el siguiente
          lanzamiento.
        </p>
      </header>

      <div className="mt-9">
        <FormularioResultado
          launchId={launch.id}
          inicial={inicial}
          facturadoAntes={facturadoAntes}
          lanzamientosAntes={previos?.length ?? 0}
        />
      </div>

      <div className="mt-8 flex flex-wrap gap-5">
        <Link
          href="/camino"
          prefetch
          className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
        >
          ← Volver a tu camino
        </Link>
        <Link
          href="/resultados"
          prefetch
          className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
        >
          Ver todos tus lanzamientos →
        </Link>
      </div>
    </div>
  )
}
