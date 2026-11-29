'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { MENSAJES, encargoDeImagen, type Mensaje } from './plan'

export interface MensajeListo extends Mensaje {
  /** La fecha real, calculada desde su evento. */
  fecha: string | null
  /** El texto ya con sus datos dentro, o el suyo si lo reescribió. */
  texto: string
  /** Lo ha reescrito él. */
  propio: boolean
  /** El encargo para que ChatGPT le haga la imagen, o null si no lleva. */
  encargo: string | null
}

const DIA_LARGO = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/**
 * LOS DOCE MENSAJES DEL NÚCLEO, LISTOS PARA COPIAR.
 *
 * Cada uno con su fecha real y su texto relleno. Lo que el cliente
 * haya reescrito manda sobre la plantilla; lo que no, sale de fábrica
 * con sus datos dentro.
 *
 * Un hueco que no se puede rellenar se queda como [nombre del dato] y
 * no como una frase rota: se ve de un vistazo qué le falta por
 * escribir, y es el único trabajo que le queda.
 */
export async function misMensajes(): Promise<{
  mensajes: MensajeListo[]
  evento: string | null
  falta: string[]
} | null> {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [{ data: l }, { data: pres }, { data: pagina }, { data: marca }, { data: perfil }] =
    await Promise.all([
    supabase
      .from('launches')
      .select('event_name, event_promise, event_date, event_time, name, copias_whatsapp')
      .eq('id', launch.id)
      .maybeSingle(),
    supabase
      .from('presentaciones')
      .select('clave_1, clave_2, clave_3')
      .eq('launch_id', launch.id)
      .maybeSingle(),
    supabase
      .from('paginas_captacion')
      .select('slug, autor, legal_nombre, publicada')
      .eq('launch_id', launch.id)
      .maybeSingle(),
    supabase
      .from('brand_identity')
      // `elecciones` trae el estilo que eligió en Marca externa, y de
      // ahí sale el mundo donde se le fotografía. Sin él, todas las
      // imágenes del programa saldrían sobre el mismo muro.
      .select('colors, elecciones')
      .eq('launch_id', launch.id)
      .maybeSingle(),
    // Su nombre para firmar los mensajes. La página de captación se
    // monta después que esto, así que ahí suele estar vacío y lo que
    // salía era el hueco "[tu nombre]" en veintiún mensajes.
    user
      ? supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    ])

  const dia = l?.event_date ? String(l.event_date).slice(0, 10) : null
  const hora = /^(\d{2}:\d{2})/.exec(String(l?.event_time ?? ''))?.[1] ?? null

  const fechaDe = (desplazamiento: number) => {
    if (!dia) return null
    const d = new Date(`${dia}T12:00:00`)
    d.setDate(d.getDate() + desplazamiento)
    return d.toISOString().slice(0, 10)
  }
  const enLetra = (iso: string | null) =>
    iso ? DIA_LARGO.format(new Date(`${iso}T12:00:00`)) : null

  const datos: Record<string, string | null> = {
    evento: l?.event_name || l?.name || null,
    promesa: l?.event_promise || null,
    fecha: enLetra(dia),
    hora,
    cierre: enLetra(fechaDe(5)),
    clave1: pres?.clave_1 || null,
    clave2: pres?.clave_2 || null,
    clave3: pres?.clave_3 || null,
    autor:
      pagina?.autor ||
      pagina?.legal_nombre ||
      ((perfil?.full_name as string | null) ?? '').trim() ||
      ((user?.user_metadata?.full_name as string | undefined) ?? '').trim() ||
      null,
  }

  const HUECOS: Record<string, string> = {
    evento: '[el nombre de tu evento]',
    promesa: '[la promesa de tu evento]',
    fecha: '[la fecha de tu evento]',
    hora: '[la hora]',
    cierre: '[el día que cierras]',
    clave1: '[tu primera clave]',
    clave2: '[tu segunda clave]',
    clave3: '[tu tercera clave]',
    autor: '[tu nombre]',
  }

  const rellenar = (t: string) =>
    t.replace(/\{(\w+)\}/g, (_, clave: string) => datos[clave] || HUECOS[clave] || `{${clave}}`)

  const suyos = (l?.copias_whatsapp ?? {}) as Record<string, string>

  // Los colores para la imagen. Si todavía no ha pasado por Branding,
  // los de la casa: una imagen con los colores por defecto es mejor
  // que un encargo con dos huecos donde iban los colores.
  const colores = (marca?.colors ?? {}) as Record<string, string>
  const elecciones = (marca?.elecciones ?? {}) as Record<string, unknown>
  const paleta = {
    color: colores.primary || '#244B4B',
    fondo: colores.secondary || '#FBF9F5',
    estilo: typeof elecciones.estilo === 'string' ? elecciones.estilo : undefined,
    evento: datos.evento || HUECOS.evento,
    fecha: datos.fecha || HUECOS.fecha,
    hora: datos.hora || HUECOS.hora,
    cierre: datos.cierre || HUECOS.cierre,
  }

  // Solo el núcleo. La reserva sigue escrita en plan.ts, guardada para
  // cuando haya gente en su segundo lanzamiento, pero no se enseña: a
  // quien lanza por primera vez, una lista larga le paraliza.
  const mensajes: MensajeListo[] = MENSAJES.filter((m) => !m.reserva).map((m) => ({
    ...m,
    fecha: enLetra(fechaDe(m.dia)),
    texto: suyos[m.id]?.trim() || rellenar(m.plantilla),
    propio: Boolean(suyos[m.id]?.trim()),
    encargo: encargoDeImagen(m, paleta),
  }))

  const falta: string[] = []
  if (!dia) falta.push('La fecha de tu evento')
  if (!datos.evento) falta.push('El nombre de tu evento')
  if (!datos.promesa) falta.push('La promesa de tu evento')
  if (!datos.clave1) falta.push('Tus tres claves')

  return { mensajes, evento: datos.evento, falta }
}

/** Guarda el texto que ha reescrito. Vacío devuelve la plantilla. */
export async function guardarMensaje(id: string, texto: string) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
  if (!MENSAJES.some((m) => m.id === id)) return { ok: false, error: 'Ese mensaje no existe' }

  const supabase = await createClient()
  const { data } = await supabase
    .from('launches')
    .select('copias_whatsapp')
    .eq('id', launch.id)
    .maybeSingle()

  const previo = ((data?.copias_whatsapp ?? {}) as Record<string, string>)
  const limpio = texto.trim()
  if (limpio) previo[id] = limpio.slice(0, 4000)
  else delete previo[id]

  const { error } = await supabase
    .from('launches')
    .update({ copias_whatsapp: previo })
    .eq('id', launch.id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/mi-lanzamiento/calentamiento')
  return { ok: true }
}
