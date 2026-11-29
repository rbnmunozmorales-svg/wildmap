import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { EventoForm } from '@/features/launch/components/EventoForm'
import { CincoRespuestas } from '@/features/presentacion/components/CincoRespuestas'
import { leerPresentacion } from '@/features/presentacion/acciones'

export const dynamic = 'force-dynamic'
// Generar la presentación son seis llamadas a la IA a la vez, y la más
// larga escribe catorce diapositivas. Con los treinta segundos por
// defecto se cortaba a mitad y la persona veía "no se pudo generar"
// sin saber por qué.
export const maxDuration = 60

export default async function EventoPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const presentacion = await leerPresentacion()

  // El subtítulo y la historia viven en su página de captación, pero se
  // rellenan aquí: es donde decide qué es su evento.
  const { data: pagina } = await (await createClient())
    .from('paginas_captacion')
    .select('objecion, historia')
    .eq('launch_id', launch.id)
    .maybeSingle()

  const supabase = await createClient()
  const { data } = await supabase
    .from('launches')
    .select(
      'event_name, event_promise, event_date, event_time'
    )
    .eq('id', launch.id)
    .single()

  // NO HAY AUTO-RELLENO AL ABRIR.
  //
  // Aquí había un panel que, si el lanzamiento estaba vacío, se ponía
  // a generar con IA la promesa, los takeaways y el temario "a partir
  // de las respuestas de tu onboarding". Ese onboarding ya no existe,
  // así que la IA inventaba un evento de la nada. Y lo peor: el panel
  // tapaba el formulario, y dentro del formulario está la FECHA, de
  // la que sale el plan de acción entero. Un cliente nuevo entraba a
  // poner su fecha y se encontraba una IA trabajando sin que se lo
  // hubiera pedido nadie.
  //
  // Ahora la pantalla se abre siempre con las cinco respuestas y el
  // formulario. La IA trabaja cuando él pulsa, no al entrar.

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-6">
        <h1 className="text-[22px] font-black text-salvaje-deep">Evento</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-[1.6] text-neutral-500">
          La identidad del evento gratuito que vende la landing de captación.
          Cuanto más concreto seas aquí, mejor IA escribirá la página y más
          difícil será que se cuele en hablar del producto que vendrás después.
        </p>
      </header>

      {/* EL CUÁNDO VA PRIMERO.
          De la fecha cuelga todo lo demás: el día de cada mensaje del
          calentamiento, el plan de acción y la cuenta atrás. Sin ella,
          media plataforma enseña huecos. Es lo primero que hay que
          cerrar, así que es lo primero que se ve. */}
      <EventoForm
        launchId={launch.id}
        initial={{
          event_date: data?.event_date ?? null,
          event_time: data?.event_time ?? null,
        }}
      />

      {/* Y después el QUÉ: el nombre, la promesa y las tres claves. */}
      <CincoRespuestas
        inicial={{
          nombre_evento: presentacion?.nombre_evento || data?.event_name || '',
          promesa: presentacion?.promesa || data?.event_promise || '',
          clave_1: presentacion?.clave_1 ?? '',
          clave_2: presentacion?.clave_2 ?? '',
          clave_3: presentacion?.clave_3 ?? '',
        }}
        whatsapp={
          (launch as { whatsapp_group_url?: string | null }).whatsapp_group_url ?? ''
        }
        pagina={{
          objecion: pagina?.objecion ?? '',
          historia: pagina?.historia ?? '',
        }}
      />

    </div>
  )
}

