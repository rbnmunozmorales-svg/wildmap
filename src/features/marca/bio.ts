'use server'

import { generateObject } from 'ai'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { pickModel } from '@/features/ai/services/aiClient'
import { PASOS } from './historia'

/**
 * SU BIO PARA LA WEB.
 *
 * Sale de los seis pasos de Tu historia. Antes se escribía dos veces:
 * la historia entera en Marca y otra a mano en la página de captación,
 * con prisa y peor.
 *
 * No es un resumen de los seis pasos. Es otra cosa. En las láminas la
 * historia se cuenta entera porque hay una sala escuchando veinte
 * minutos. En la web tiene UN trabajo: dar autoridad en quince segundos
 * a alguien que está decidiendo si deja su correo. Del gancho y de la
 * crisis sobrevive poco; de la autoridad y del puente, casi todo.
 */
const bio = z.object({
  texto: z
    .string()
    .describe(
      'El párrafo, entre 70 y 100 palabras. UN SOLO PÁRRAFO, sin saltos de línea, sin listas y sin títulos.',
    ),
})

const VOZ = `Escribes la biografía de una página de captación, en español de España.

QUIÉN LA LEE
Alguien que ha llegado a una página, está decidiendo si deja su correo
para un evento gratuito, y le quedan quince segundos de atención.

EL ARCO DEL PÁRRAFO, en este orden y sin subtítulos
1. AUTORIDAD. Qué ha hecho y desde cuándo, con un hecho concreto.
2. CONEXIÓN. Que pasó por donde está hoy quien lee.
3. CONFIANZA. Qué hace ahora y para quién.
4. CIERRE. Por qué es la persona indicada para acompañarle, y una
   invitación tranquila a acompañarle en el evento.

CÓMO SE ESCRIBE
· UN SOLO PÁRRAFO. Sin saltos de línea, sin viñetas, sin titulares.
· En TERCERA persona, por su nombre. Suena a alguien presentando a un
  experto, no a alguien hablando de sí mismo, y eso vende más.
· Elegante y sobrio. Frases de largo desigual: una larga, una corta.
· Sin adjetivos de folleto: apasionado, experto, transformador,
  referente, increíble, único, revolucionario.
· Sin exclamaciones, sin emojis, sin preguntas retóricas.
· El cierre invita, no empuja. Nada de "¡no te lo pierdas!" ni "plazas
  limitadas".

PROHIBIDO INVENTAR
No añadas ni una cifra, ni un año, ni un logro, ni un lugar que no esté
en lo que él ha escrito. Si te falta un dato, escribe la frase sin él.
Es preferible una bio más corta que una bio con algo que no ocurrió.

EL NOMBRE
Se te da su nombre, y es el único que puedes escribir, letra por letra.
Está PROHIBIDO inventar un nombre, un apellido o un alias, y también
cambiar el que se te da. En el párrafo no aparece ningún otro nombre de
persona.`

export async function generarBio(): Promise<{ ok: boolean; texto?: string; error?: string }> {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [{ data: marca }, { data: pagina }, { data: l }, { data: perfil }] = await Promise.all([
    supabase.from('brand_identity').select('historia, interna').eq('launch_id', launch.id).maybeSingle(),
    supabase.from('paginas_captacion').select('autor, legal_nombre').eq('launch_id', launch.id).maybeSingle(),
    supabase.from('launches').select('event_name, event_promise').eq('id', launch.id).maybeSingle(),
    user
      ? supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  const suya = (marca?.historia ?? {}) as Record<string, string>
  const escrito = PASOS.map((p) => {
    const t = suya[p.id]?.trim()
    return t ? `${p.numero}. ${p.titulo}\n${t}` : null
  }).filter(Boolean)

  if (escrito.length < 3) {
    return {
      ok: false,
      error: 'Escribe al menos tres pasos de tu historia y vuelve a intentarlo.',
    }
  }

  const dentro = (marca?.interna ?? {}) as Record<string, string>
  /**
   * SU NOMBRE, Y NUNCA UN HUECO.
   *
   * Aquí ponía `|| '[tu nombre]'`, y ese hueco se le entregaba al
   * modelo como si fuera un nombre. A un modelo al que le pides una
   * biografía en tercera persona y no le das el nombre, se lo inventa:
   * a Rubén le escribió su propia historia firmada como otra persona.
   * No es un fallo de estilo, es una mentira dentro de lo único que
   * tiene que dar confianza en quince segundos.
   *
   * La página de captación se monta en el bloque 7 y esto se escribe
   * en el 4, así que ahí casi siempre está vacío: el nombre bueno está
   * en su cuenta.
   */
  const nombre =
    pagina?.autor?.trim() ||
    pagina?.legal_nombre?.trim() ||
    ((perfil?.full_name as string | null) ?? '').trim() ||
    ((user?.user_metadata?.full_name as string | undefined) ?? '').trim()

  if (!nombre) {
    return {
      ok: false,
      error:
        'Antes pon tu nombre en Cuenta. La bio va en tercera persona y sin tu nombre no se escribe.',
    }
  }

  try {
    const { object } = await generateObject({
      model: pickModel('sonnet'),
      schema: bio,
      system: VOZ,
      temperature: 0.6,
      abortSignal: AbortSignal.timeout(40_000),
      prompt: `SE LLAMA: ${nombre}

SU EVENTO: ${l?.event_name || '[su evento]'}
LO QUE PROMETE: ${l?.event_promise || '[su promesa]'}
${dentro.mensaje?.trim() ? `\nEL MENSAJE QUE REPITE: ${dentro.mensaje.trim()}` : ''}

SU HISTORIA, ESCRITA POR ÉL:
${escrito.join('\n\n')}

Escribe su párrafo para la web. Se llama ${nombre}, y no se llama de ninguna otra manera.`,
    })
    const texto = object.texto.replace(/\s*\n+\s*/g, ' ').trim()

    /**
     * Y SE COMPRUEBA QUE ES ÉL.
     *
     * El cinturón, después de los tirantes. Si su nombre de pila no
     * aparece en el párrafo es que el modelo ha escrito la vida de
     * otro, y eso NO se le entrega: una bio firmada con un nombre
     * inventado es lo peor que puede haber en la página donde alguien
     * decide si se fía.
     */
    const pila = nombre.split(/\s+/)[0]
    if (!texto.toLowerCase().includes(pila.toLowerCase())) {
      return {
        ok: false,
        error: 'La bio ha salido sin tu nombre. Vuelve a darle, no la doy por buena.',
      }
    }

    return { ok: true, texto }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'No se pudo escribir' }
  }
}

/** Deja la bio puesta en su página de captación. */
export async function usarBioEnLaWeb(texto: string) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
  const limpio = texto.trim().slice(0, 2000)
  if (limpio.length < 40) return { ok: false, error: 'Todavía está muy corta' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('paginas_captacion')
    .update({ historia: limpio, updated_at: new Date().toISOString() })
    .eq('launch_id', launch.id)
  if (error) return { ok: false, error: error.message }

  revalidatePath('/landing/captacion')
  revalidatePath('/vista-previa')
  return { ok: true }
}

/** Lo que hay ahora en su página, para avisar antes de pisarlo. */
export async function bioActual(): Promise<string> {
  const launch = await getActiveLaunchServer()
  if (!launch) return ''
  const supabase = await createClient()
  const { data } = await supabase
    .from('paginas_captacion')
    .select('historia')
    .eq('launch_id', launch.id)
    .maybeSingle()
  return (data?.historia as string | null)?.trim() ?? ''
}
