'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'

export interface MiPagina {
  slug: string
  objecion: string
  historia: string
  foto_url: string | null
  publicada: boolean
  legal_nombre: string
  legal_id: string
  legal_pais: string
  legal_email: string
  /** El identificador del píxel de Meta de su campaña. */
  pixel_meta: string | null
  logo_url: string | null
  logo_alto: number | null
  titulo_tamano: string | null
  clave_1_img: string | null
  clave_2_img: string | null
  clave_3_img: string | null
  /** Los textos de su página de gracias. Null = los de fábrica. */
  gracias_titulo: string | null
  gracias_texto: string | null
  gracias_nota: string | null
  gracias_boton: string | null
  /** Quién imparte el evento. */
  autor: string | null
}

/** Una dirección corta y legible a partir del nombre del evento. */
function aSlug(texto: string) {
  const base = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `${base || 'evento'}-${Math.random().toString(36).slice(2, 6)}`
}

/**
 * Su página, creándola la primera vez que entra.
 *
 * No hay botón de "crear página": el cliente no debería tener que
 * decidir eso. En cuanto tiene evento, la página existe.
 */
export async function miPagina(): Promise<MiPagina | null> {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('paginas_captacion')
    .select('slug, objecion, historia, foto_url, publicada, legal_nombre, legal_id, legal_pais, legal_email, pixel_meta, logo_url, logo_alto, titulo_tamano, clave_1_img, clave_2_img, clave_3_img, gracias_titulo, gracias_texto, gracias_nota, gracias_boton, autor')
    .eq('launch_id', launch.id)
    .maybeSingle()
  if (data) {
    // EL CORREO LEGAL, PUESTO SOLO SI ESTÁ VACÍO.
    //
    // Publicar exige nombre y correo de contacto para la política de
    // privacidad. El correo ya lo tenemos: es el de su cuenta. Pedírselo
    // otra vez era una de las dos puertas que dejaban a gente con el
    // evento entero montado y la página sin publicar.
    //
    // Solo cuando está vacío. Si ella escribió otro, el suyo manda.
    if (!data.legal_email?.trim() && user.email) {
      await supabase
        .from('paginas_captacion')
        .update({ legal_email: user.email })
        .eq('launch_id', launch.id)
      return { ...(data as MiPagina), legal_email: user.email }
    }
    return data as MiPagina
  }

  const { data: creada, error } = await supabase
    .from('paginas_captacion')
    .insert({
      owner_id: user.id,
      launch_id: launch.id,
      slug: aSlug(launch.event_name || 'mi-evento'),
      legal_email: user.email ?? '',
    })
    .select('slug, objecion, historia, foto_url, publicada, legal_nombre, legal_id, legal_pais, legal_email, pixel_meta, logo_url, logo_alto, titulo_tamano, clave_1_img, clave_2_img, clave_3_img, gracias_titulo, gracias_texto, gracias_nota, gracias_boton, autor')
    .single()
  if (error) {
    console.error(`[captacion] no se pudo crear la página: ${error.message}`)
    return null
  }
  return creada as MiPagina
}

/**
 * LO QUE LE FALTA PARA PODER PUBLICAR.
 *
 * Sin promesa la página no tiene titular. Sin grupo, quien se
 * registra llega a la página de gracias y se encuentra un callejón
 * sin salida. Sin los datos legales, el formulario le pide aceptar
 * una política de privacidad con huecos.
 *
 * La foto y las claves NO están aquí: sin ellas la página sigue
 * siendo digna, y bloquear por algo que no rompe nada solo es una
 * puerta más.
 */
export async function queFaltaParaPublicar(): Promise<string[]> {
  const launch = await getActiveLaunchServer()
  if (!launch) return ['Un lanzamiento activo']
  const supabase = await createClient()

  const [{ data: pagina }, { data: evento }] = await Promise.all([
    supabase
      .from('paginas_captacion')
      .select('legal_nombre, legal_email')
      .eq('launch_id', launch.id)
      .maybeSingle(),
    supabase
      .from('launches')
      .select('event_promise, whatsapp_group_url')
      .eq('id', launch.id)
      .maybeSingle(),
  ])

  const falta: string[] = []
  if (!evento?.event_promise?.trim()) falta.push('La promesa de tu evento')
  if (!evento?.whatsapp_group_url?.trim()) falta.push('El enlace de tu grupo de WhatsApp')
  // Se nombra el campo que falta, no "los datos legales". Decirle que
  // le faltan unos datos sin decir cuáles la deja mirando un formulario
  // de cuatro casillas sin saber en cuál está el problema.
  if (!pagina?.legal_nombre?.trim()) {
    falta.push('Tu nombre, para la política de privacidad')
  }
  if (!pagina?.legal_email?.trim()) {
    falta.push('Un correo de contacto para la política de privacidad')
  }
  return falta
}

export async function guardarPagina(cambios: Partial<MiPagina>) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }

  // Publicar a medias es peor que no publicar: entra gente de verdad
  // y se encuentra los huecos.
  if (cambios.publicada === true) {
    const falta = await queFaltaParaPublicar()
    if (falta.length) {
      return { ok: false, error: `Antes de publicar te falta: ${falta.join(', ').toLowerCase()}` }
    }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('paginas_captacion')
    .update({ ...cambios, updated_at: new Date().toISOString() })
    .eq('launch_id', launch.id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/landing/captacion')
  revalidatePath('/vista-previa')
  revalidatePath('/vista-previa/gracias')
  return { ok: true }
}

/**
 * El enlace del grupo de WhatsApp.
 *
 * Se guarda en el lanzamiento y no en la página: es el mismo grupo que
 * usa el calentamiento y la sección de WhatsApp. Si viviera aquí
 * también, un día habría dos enlaces distintos y nadie sabría cuál es
 * el bueno.
 */
export async function guardarWhatsapp(url: string) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }

  const limpio = url.trim()
  if (limpio && !/^https:\/\/(chat\.whatsapp\.com|wa\.me)\//i.test(limpio)) {
    return { ok: false, error: 'Pega el enlace de invitación del grupo, el que empieza por chat.whatsapp.com' }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('launches')
    .update({ whatsapp_group_url: limpio || null })
    .eq('id', launch.id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/landing/captacion')
  revalidatePath('/vista-previa')
  revalidatePath('/vista-previa/gracias')
  return { ok: true }
}

/**
 * SU PÁGINA TAL Y COMO SE VERÁ, ESTÉ PUBLICADA O NO.
 *
 * La página pública se sirve con una función que exige `publicada`, y
 * hace bien: nadie debe poder leer la página de otro antes de tiempo.
 * Pero entonces su dueño tampoco podría verla, y estaría publicando a
 * ciegas. Esto arma los mismos datos leyendo sus propias filas.
 */
export async function vistaPrevia(): Promise<{
  p: import('./tipos').PaginaCaptacion
  slug: string
} | null> {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  const supabase = await createClient()

  const { data: pagina } = await supabase
    .from('paginas_captacion')
    .select('slug, objecion, historia, foto_url, pixel_meta, logo_url, logo_alto, titulo_tamano, clave_1_img, clave_2_img, clave_3_img, gracias_titulo, gracias_texto, gracias_nota, gracias_boton, autor, legal_nombre')
    .eq('launch_id', launch.id)
    .maybeSingle()
  if (!pagina) return null

  const [{ data: pres }, { data: marca }] = await Promise.all([
    supabase
      .from('presentaciones')
      .select('clave_1, clave_2, clave_3')
      .eq('launch_id', launch.id)
      .maybeSingle(),
    supabase
      .from('brand_identity')
      .select('colors, fonts, logo_url')
      .eq('launch_id', launch.id)
      .maybeSingle(),
  ])

  return {
    slug: pagina.slug,
    p: {
      evento: launch.event_name || launch.name || '',
      promesa: launch.event_promise || '',
      objecion: pagina.objecion ?? '',
      historia: pagina.historia ?? '',
      foto_url: pagina.foto_url,
      // La RPC de la página pública devuelve `event_date::date`. Aquí
      // viene el timestamptz entero, y si no se recorta la cuenta atrás
      // recibe "2026-09-26T00:00:00+00:00T19:00" y pinta NaN.
      fecha: launch.event_date ? String(launch.event_date).slice(0, 10) : null,
      hora: launch.event_time ?? null,
      whatsapp:
        (launch as { whatsapp_group_url?: string | null }).whatsapp_group_url ?? null,
      clave_1: pres?.clave_1 ?? '',
      clave_2: pres?.clave_2 ?? '',
      clave_3: pres?.clave_3 ?? '',
      colores: (marca?.colors as Record<string, string> | null) ?? null,
      fuentes: (marca?.fonts as Record<string, string> | null) ?? null,
      logo_url: marca?.logo_url ?? null,
      pixel_meta: pagina.pixel_meta ?? null,
      logo_pagina: pagina.logo_url ?? null,
      logo_alto: pagina.logo_alto ?? null,
      titulo_tamano: pagina.titulo_tamano ?? null,
      clave_1_img: pagina.clave_1_img ?? null,
      clave_2_img: pagina.clave_2_img ?? null,
      clave_3_img: pagina.clave_3_img ?? null,
      gracias_titulo: pagina.gracias_titulo ?? null,
      gracias_texto: pagina.gracias_texto ?? null,
      gracias_nota: pagina.gracias_nota ?? null,
      gracias_boton: pagina.gracias_boton ?? null,
      autor: (pagina.autor as string | null)?.trim() || pagina.legal_nombre || null,
    },
  }
}

/** Los textos de la página, cada uno guardado donde de verdad vive. */
export interface TextosPagina {
  evento: string
  promesa: string
  objecion: string
  clave_1: string
  clave_2: string
  clave_3: string
  historia: string
}

/**
 * EDITAR AQUÍ CAMBIA EL ORIGINAL.
 *
 * El nombre y la promesa son los del evento; las tres claves son las
 * de su presentación. Si al retocarlas aquí se guardara una copia
 * suelta, en dos semanas tendría dos promesas distintas y ninguna
 * forma de saber cuál es la buena. Así que se escribe en la fuente:
 * cambia la página y cambia también el evento y las diapositivas.
 */
export async function guardarTextos(cambios: Partial<TextosPagina>) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Sin sesión' }

  // 1 · El evento.
  const evento: Record<string, string> = {}
  if (cambios.evento !== undefined) evento.event_name = cambios.evento.trim()
  if (cambios.promesa !== undefined) evento.event_promise = cambios.promesa.trim()
  if (Object.keys(evento).length) {
    const { error } = await supabase.from('launches').update(evento).eq('id', launch.id)
    if (error) return { ok: false, error: error.message }
  }

  // 2 · La presentación: sus claves, y el nombre y la promesa que
  //     salen en las diapositivas. Van juntos para que la portada del
  //     evento no acabe diciendo algo distinto a su propia página.
  const pres: Record<string, string> = {}
  for (const k of ['clave_1', 'clave_2', 'clave_3'] as const) {
    if (cambios[k] !== undefined) pres[k] = cambios[k]!.trim()
  }
  if (cambios.evento !== undefined) pres.nombre_evento = cambios.evento.trim()
  if (cambios.promesa !== undefined) pres.promesa = cambios.promesa.trim()
  if (Object.keys(pres).length) {
    const { error } = await supabase
      .from('presentaciones')
      .upsert({ owner_id: user.id, launch_id: launch.id, ...pres }, { onConflict: 'launch_id' })
    if (error) return { ok: false, error: error.message }
  }

  // 3 · Lo que solo existe en la página.
  const propio: Record<string, string> = {}
  if (cambios.objecion !== undefined) propio.objecion = cambios.objecion
  if (cambios.historia !== undefined) propio.historia = cambios.historia
  if (Object.keys(propio).length) {
    const { error } = await supabase
      .from('paginas_captacion')
      .update({ ...propio, updated_at: new Date().toISOString() })
      .eq('launch_id', launch.id)
    if (error) return { ok: false, error: error.message }
  }

  revalidatePath('/landing/captacion')
  revalidatePath('/vista-previa')
  return { ok: true }
}

/** Los textos tal y como están ahora, para rellenar el editor. */
export async function textosPagina(): Promise<TextosPagina | null> {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  const supabase = await createClient()

  const [{ data: pres }, { data: pagina }] = await Promise.all([
    supabase
      .from('presentaciones')
      .select('clave_1, clave_2, clave_3')
      .eq('launch_id', launch.id)
      .maybeSingle(),
    supabase
      .from('paginas_captacion')
      .select('objecion, historia')
      .eq('launch_id', launch.id)
      .maybeSingle(),
  ])

  return {
    evento: launch.event_name || launch.name || '',
    promesa: launch.event_promise || '',
    objecion: pagina?.objecion ?? '',
    clave_1: pres?.clave_1 ?? '',
    clave_2: pres?.clave_2 ?? '',
    clave_3: pres?.clave_3 ?? '',
    historia: pagina?.historia ?? '',
  }
}

/**
 * CAMBIAR LA DIRECCIÓN DE SU PÁGINA.
 *
 * La dirección se crea sola con el nombre de su evento, pero se crea
 * la primera vez que abre la pantalla, que puede ser antes de haberlo
 * nombrado. Sin esto se quedaría con una dirección fea para siempre y
 * dándole vergüenza compartirla.
 *
 * Solo mientras no esté publicada. Después no: cambiarla rompería
 * todos los enlaces que ya ha repartido, y eso no se puede deshacer.
 */
export async function guardarSlug(bruto: string) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
  const supabase = await createClient()

  const limpio = bruto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)

  if (limpio.length < 3) {
    return { ok: false, error: 'Necesita al menos tres letras' }
  }

  const { data: actual } = await supabase
    .from('paginas_captacion')
    .select('slug, publicada')
    .eq('launch_id', launch.id)
    .maybeSingle()
  if (!actual) return { ok: false, error: 'Todavía no tienes página' }
  if (actual.slug === limpio) return { ok: true, slug: limpio }
  if (actual.publicada) {
    return {
      ok: false,
      error: 'Ya está publicada. Despublícala antes de cambiar la dirección, y ten en cuenta que los enlaces que hayas repartido dejarán de funcionar.',
    }
  }

  const { error } = await supabase
    .from('paginas_captacion')
    .update({ slug: limpio, updated_at: new Date().toISOString() })
    .eq('launch_id', launch.id)
  if (error) {
    const cogido = /duplicate key|unique/i.test(error.message)
    return {
      ok: false,
      error: cogido ? 'Esa dirección ya la tiene otra persona' : error.message,
    }
  }

  revalidatePath('/landing/captacion')
  return { ok: true, slug: limpio }
}
