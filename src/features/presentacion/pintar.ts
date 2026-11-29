'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { generateCreatorImage } from '@/features/images/services/creatorImageGenerator'
import { SU_HISTORIA } from './imagenes'
import { miBranding } from '@/features/marca/acciones'
import { colorFinal } from '@/features/marca/branding'
import type { Diapositiva } from './tipos'

/**
 * LAS IMÁGENES SE PINTAN SOLAS.
 *
 * No hay botón. Al entrar en la presentación, si quedan huecos, se
 * llenan. Un botón obliga a saber que hay que pulsarlo, y a pulsarlo
 * dieciséis veces: eso no lo hace nadie, y la presentación se acaba
 * enseñando con recuadros de puntos.
 *
 * SOLO dos cosas: las seis láminas de su historia y los iconos del
 * índice. Los mockups de los entregables los crea cada uno en ChatGPT
 * con el prompt que le da la lámina, y los sube. Ver `mockups.ts`.
 *
 * En tandas cortas y no todas de golpe, porque el servidor corta al
 * minuto. Cada llamada pinta unas pocas y dice cuántas quedan; la
 * pantalla vuelve a llamar hasta que no queda ninguna. Si se corta a
 * mitad, lo hecho está guardado y la siguiente sigue donde se quedó.
 */

/** Cuántas por llamada. Una rápida tarda diez segundos; una de cara, casi treinta. */
const POR_TANDA = 2

/**
 * LA VERSIÓN DE LAS IMÁGENES.
 *
 * Se guarda dentro de cada lámina. Cuando se arregla algo que afecta a
 * todas (por ejemplo, que el modelo dibujaba un cuadriculado gris en
 * vez de dejar el fondo transparente), se sube este número y las que
 * estén por debajo se vuelven a pintar solas. Sin esto, un fallo así
 * se queda para siempre en las presentaciones ya hechas.
 */
const VERSION = 2

/** El techo por lanzamiento. Aquí se controla el gasto, y en un solo sitio. */
const TECHO = 30

export interface Pintado {
  hechas: number
  quedan: number
  /** Las láminas ya con sus imágenes. La pantalla se refresca con esto. */
  laminas?: Diapositiva[]
  error?: string
}

export async function pintarPendientes(): Promise<Pintado> {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { hechas: 0, quedan: 0, error: 'Sin lanzamiento activo' }

    const supabase = await createClient()
    const { data: fila } = await supabase
      .from('presentaciones')
      .select('diapositivas')
      .eq('launch_id', launch.id)
      .maybeSingle()
    const laminas = (fila?.diapositivas ?? []) as Diapositiva[]
    if (laminas.length === 0) return { hechas: 0, quedan: 0 }

    const { data: l } = await supabase
      .from('launches')
      .select('creator_photo_close_url, creator_photo_medium_url, creator_photo_full_url')
      .eq('id', launch.id)
      .maybeSingle()
    const retrato = {
      cerca: l?.creator_photo_close_url ?? null,
      medio: l?.creator_photo_medium_url ?? null,
      entera: l?.creator_photo_full_url ?? null,
    }
    // Los mismos colores con los que se dibuja la lámina, y leídos del
    // mismo sitio. Un icono con otro tono queda pegado encima de la
    // lámina como un recorte de otra presentación.
    const b = await miBranding()
    const color = colorFinal(b)
    const fondo = b.fondo

    // QUÉ FALTA POR PINTAR.
    // Una lámina de su historia sin foto, y los tres iconos del índice.
    type Tarea = {
      i: number
      icono?: number
      prompt: string
      slug: string
      /** La foto que va de referencia. Sin ella sale un desconocido. */
      cara?: string | null
      calidad?: 'rapida' | 'alta'
      retrato?: boolean
    }
    const tareas: Tarea[] = []
    /**
     * ¿HAY QUE PINTAR ESTA?
     *
     * Sí si no tiene imagen. Y sí si la que tiene la pintamos nosotros
     * con una versión vieja.
     *
     * NUNCA si la subió la persona a mano. Una imagen sin `gen` es
     * suya, y machacar la foto que alguien acaba de subir porque el
     * sistema cree que sabe mejor es de las cosas que no se perdonan.
     */
    const caduca = (d: Diapositiva) => {
      if (!d.imagen?.url) return true
      if (d.imagen.gen === undefined) return false
      return d.imagen.gen < VERSION
    }

    for (const [i, d] of laminas.entries()) {
      // LAS SEIS DE SU HISTORIA.
      // No son mockups: son ÉL. Se generan con su foto delante, con el
      // modelo bueno, porque una cara que no se le parece es lo único
      // de toda la presentación que la sala va a notar seguro.
      const encuadre = SU_HISTORIA[d.id]
      if (encuadre && caduca(d)) {
        const foto = retrato[encuadre] ?? retrato.medio ?? retrato.cerca
        if (foto) {
          tareas.push({
            i,
            slug: `lamina-${d.id}-v${VERSION}`,
            cara: foto,
            calidad: 'alta',
            retrato: true,
            prompt: `${d.imagen?.descripcion ?? 'un momento de su historia'}. ${quitarEtiquetas(
              d.titulo,
            )}`,
          })
          continue
        }
      }

      if (d.plantilla === 'tarjetas') {
        for (const [n, b] of d.bloques.entries()) {
          if (d.iconos?.[n]) continue
          const titulo = quitarEtiquetas(b.split(' · ')[0])
          tareas.push({
            i,
            icono: n,
            slug: `lamina-${d.id}-icono-${n}-v${VERSION}`,
            prompt: `Minimalist line icon representing "${titulo}", drawn with a single elegant stroke in the colour ${color} on a flat solid ${fondo} background filling the whole canvas. Flat, geometric, premium, no shading, no frame, no text, no letters, no checkerboard pattern. Centred, generous margins.`,
          })
        }
      }
    }

    const yaPintadas = laminas.filter((d) => d.imagen?.url && (d.imagen.gen ?? 0) >= VERSION).length
    const margen = Math.max(0, TECHO - yaPintadas)
    if (margen === 0) return { hechas: 0, quedan: 0 }

    const tanda = tareas.slice(0, Math.min(POR_TANDA, margen))
    if (tanda.length === 0) return { hechas: 0, quedan: 0 }

    const salidas = await Promise.all(
      tanda.map(async (t) => {
        const r = await generateCreatorImage({
          creatorPhotoUrl: t.cara ?? null,
          // Un retrato pasa por el camino de siempre, el que machaca la
          // identidad de la cara rasgo a rasgo. Un icono va literal,
          // porque su prompt ya lo dice todo y cualquier añadido le
          // mete sombras y marcos.
          scene: t.prompt,
          style: t.retrato ? 'lifestyle' : 'professional',
          brandColor: color,
          launchId: launch.id,
          slug: t.slug,
          aspectRatio: t.retrato ? '3:4' : '1:1',
          literal: !t.retrato,
          calidad: t.calidad,
        })
        return { t, url: r.url }
      }),
    )

    const copia = [...laminas]
    let hechas = 0
    for (const { t, url } of salidas) {
      if (!url) continue
      hechas++
      const d = { ...copia[t.i] }
      if (t.icono === undefined) {
        d.imagen = {
          ...(d.imagen ?? { descripcion: 'Tu foto' }),
          url,
          entera: false,
          gen: VERSION,
        }
      } else {
        const iconos = [...(d.iconos ?? [])]
        iconos[t.icono] = url
        d.iconos = iconos
      }
      copia[t.i] = d
    }

    if (hechas > 0) {
      await supabase
        .from('presentaciones')
        .update({ diapositivas: copia, updated_at: new Date().toISOString() })
        .eq('launch_id', launch.id)
      revalidatePath('/presentacion')
    }

    return {
      hechas,
      quedan: Math.max(0, tareas.length - tanda.length),
      laminas: hechas > 0 ? copia : undefined,
    }
  } catch (e) {
    return { hechas: 0, quedan: 0, error: e instanceof Error ? e.message : 'Error al pintar' }
  }
}


/** El texto sin las etiquetas de negrita y color, para pasarlo a la IA. */
function quitarEtiquetas(t: string) {
  return t.replace(/<[^>]+>/g, '').trim()
}
