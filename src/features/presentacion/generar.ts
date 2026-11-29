'use server'

import { generateObject } from 'ai'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { pickModel } from '@/features/ai/services/aiClient'
import QRCode from 'qrcode'
import { PLAN, PUNTOS_POR_FASE, type Punto } from './estructura'
import { ESCENA_SEGUN_ENTREGABLE } from './mockups'
import { PASOS as PASOS_HISTORIA } from '@/features/marca/historia'
import {
  entregablesDe,
  leerPartidas,
  anclaje,
  euros,
  aNumero,
  type Partida,
} from '@/features/oferta/precios'
import type { Diapositiva, Entradas, Fase } from './tipos'

/**
 * DE CINCO RESPUESTAS A UN EVENTO ENTERO.
 *
 * Lo que el creador escribe: el nombre del evento, la promesa y sus
 * tres claves. Nada más. El resto sale de lo que ya trabajó en
 * Fundamentos, su avatar y su oferta.
 *
 * Las claves NO las inventa la IA. Son la única parte del evento que
 * dice qué se enseña, y eso es del creador. La IA desarrolla cada
 * clave en teoría, historia y ejercicio, que es trabajo de redacción,
 * no de criterio.
 */

const laminaIA = z.object({
  id: z.string(),
  titulo: z.string(),
  entradilla: z.string(),
  bloques: z.array(z.string()),
  nota: z.string(),
})
const respuestaFase = z.object({ laminas: z.array(laminaIA) })

const itemOferta = z.object({
  titulo: z.string(),
  destino: z.string(),
  beneficios: z.array(z.string()),
  mockup: z.string(),
})
const respuestaOferta = z.object({ items: z.array(itemOferta) })

/** Un entregable o un bonus ya escrito. `pendiente` si la IA no llegó. */
type ItemOferta = z.infer<typeof itemOferta> & { pendiente?: boolean }

const VOZ = `Escribes las diapositivas de un evento de venta en directo, en español de España.

REGLAS DE ESCRITURA
· Una diapositiva no es un documento. Frases cortas, sin párrafos.
· Cada bloque revelable: máximo 14 palabras. Es lo que se PROYECTA, no lo que se dice.
· "nota" es el guion de lo que dices EN VOZ ALTA en esa lámina. Rellénalo siempre, de dos a cuatro frases, aunque la lámina no lleve bloques. Es lo que lee quien presenta.
· Habla de tú, en la voz de quien presenta.
· Prohibido el relleno motivacional: "transformación profunda", "lleva tu vida al siguiente nivel", "desbloquea tu potencial".
· Usa las palabras literales del avatar cuando las tengas.
· Nada de emojis. Nada de exclamaciones dobles.

LO QUE PESA, EN NEGRITA
En cada bloque y en cada titular, envuelve en <b>…</b> LA palabra o el
grupo de dos o tres palabras que carga el sentido de la frase. Una vez
por frase, nunca dos. No es maquillaje: en una lámina proyectada, la
sala lee primero lo que destaca y decide en ese medio segundo si sigue
leyendo. El color lo pone el sistema con los de su marca, tú solo
decides QUÉ pesa. Si una frase no tiene una palabra que pese, es que la
frase sobra.
· Si no tienes un dato, no lo inventes: escribe el hueco entre corchetes, por ejemplo [tu cifra].

SU HISTORIA NO SE INVENTA
Si te paso su historia escrita, las láminas de la historia se montan con
ESO y con nada más. Tu trabajo ahí es recortar y dar ritmo, no añadir
escenas, ni cifras, ni personajes que él no haya escrito. Si un paso lo
ha dejado en blanco, escribe el hueco entre corchetes y sigue.`

interface Contexto {
  entradas: Entradas
  avatar: string
  oferta: string
  marca: string
  /** Lo que escribió en Marca · Tu historia. Manda sobre la IA. */
  historia: string
  /** Su mensaje, su enemigo y su factor X. */
  interna: string
  /**
   * LA HORA A LA QUE HAY QUE HABER TERMINADO.
   *
   * El servidor corta a los sesenta segundos y no se puede subir. Antes
   * cada llamada esperaba hasta cuarenta segundos y, si volvía corta,
   * se reintentaba otros cuarenta: ochenta en total, o sea, corte
   * seguro y una pantalla de error sin explicar. Ahora cada llamada
   * mira cuánto queda y el reintento solo se hace si da tiempo.
   */
  hasta: number
}

/** Lo que queda hasta el corte, con un suelo para no abortar al vuelo. */
const queda = (c: Contexto) => Math.max(4_000, c.hasta - Date.now())
const espera = (c: Contexto) => Math.min(34_000, queda(c))

/** Lo que la persona ya trabajó, resumido para el modelo. */
function contextoTexto(c: Contexto) {
  return `NOMBRE DEL EVENTO: ${c.entradas.nombre_evento}
PROMESA DEL EVENTO: ${c.entradas.promesa}
CLAVE 1 (la escribió el creador, respétala): ${c.entradas.clave_1}
CLAVE 2 (la escribió el creador, respétala): ${c.entradas.clave_2}
CLAVE 3 (la escribió el creador, respétala): ${c.entradas.clave_3}

SU AVATAR:
${c.avatar || '(sin datos, escribe huecos entre corchetes)'}

SU OFERTA:
${c.oferta || '(sin datos, escribe huecos entre corchetes)'}

SU MARCA:
${c.marca || '(sin datos)'}

SU HISTORIA, ESCRITA POR ÉL:
${c.historia || '(todavía no la ha escrito)'}

SU MARCA INTERNA:
${c.interna || '(todavía no la ha definido)'}`
}

/**
 * CUÁNTAS DIAPOSITIVAS SE LE PIDEN AL MODELO DE UNA VEZ.
 *
 * TRES, y no una fase entera. El Despegue tiene veinte y el Aterrizaje
 * catorce: pedirlas de golpe son dos mil palabras escritas de corrido,
 * casi un minuto de espera, y el servidor corta al minuto.
 *
 * Eran cinco, y ahí estaba el fallo que dejó una presentación sin las
 * tres claves. Medido: una tanda de dos tarda 16 s, una de cinco pasa
 * de 26 s y la abortaba el reloj. Como las claves son doce láminas
 * seguidas, caían las dos tandas grandes, y con ellas la generación
 * entera. Cada lámina son unos ocho segundos: de tres en tres, unos
 * veinte, y todas las tandas van a la vez.
 */
const POR_TANDA = 3

/** Una fase, escrita en tandas cortas que van todas a la vez. */
async function escribirFase(fase: Fase, puntos: Punto[], c: Contexto) {
  if (puntos.length === 0) return []
  const tandas: Punto[][] = []
  for (let i = 0; i < puntos.length; i += POR_TANDA) {
    tandas.push(puntos.slice(i, i + POR_TANDA))
  }
  const salidas = await Promise.all(tandas.map((t) => escribirTanda(fase, t, c)))
  return salidas.flat()
}

async function escribirTanda(fase: Fase, puntos: Punto[], c: Contexto) {
  const guion = puntos
    .map(
      (p) =>
        // El rótulo del plan NO se le enseña. Es el nombre interno de
        // la lámina ("Historia · Contexto") y, teniéndolo delante, lo
        // copiaba de titular por muy claro que se le pidiera lo
        // contrario. Lo que necesita para escribir está en el brief.
        `· id "${p.id}": ${p.brief} Devuelve ${p.bloques} bloques${
          p.bloques === 0 ? ' (array vacío)' : ''
        }.`,
    )
    .join('\n')

  const pedir = async (aviso = '') => {
    const t0 = Date.now()
    const { object } = await generateObject({
      model: pickModel('sonnet'),
      schema: respuestaFase,
      system: VOZ,
      prompt: `${contextoTexto(c)}

Escribe estas diapositivas de la fase ${fase.toUpperCase()}.

${guion}

EL TÍTULO NUNCA PUEDE SER EL RÓTULO QUE TE DOY ENTRE PARÉNTESIS. Ese nombre es para mí, no para la sala: "Historia · Contexto" no es un titular, es una etiqueta. Escribe lo que se proyecta.

Devuelve EXACTAMENTE ${puntos.length} objetos, con esos mismos id y en ese orden.${aviso}`,
      temperature: 0.7,
      // Un intento que se queda colgado no puede llevarse por delante
      // toda la generación: el servidor corta a los sesenta segundos y
      // la persona vería un error sin explicación.
      abortSignal: AbortSignal.timeout(espera(c)),
    })
    console.log(
      `[presentacion] tanda ${fase} x${puntos.length}: ${Date.now() - t0} ms`,
    )
    return object.laminas
  }

  /**
   * SI UNA TANDA SE CAE, SE CAE ELLA SOLA.
   *
   * Antes cualquier tanda que tardase de más lanzaba, y el `Promise.all`
   * de arriba tiraba la generación entera: no se guardaba NADA, y la
   * presentación se quedaba con las láminas viejas y sin las nuevas.
   * Así es como desaparecieron las tres claves del vuelo tres veces
   * seguidas, y desde fuera el botón parecía no hacer nada.
   *
   * Ahora la tanda que falla devuelve vacío, sus láminas se guardan
   * marcadas como pendientes y se escriben en la vuelta siguiente.
   */
  let laminas: Awaited<ReturnType<typeof pedir>> = []
  try {
    laminas = await pedir()
  } catch (e) {
    console.error(
      `[presentacion] tanda ${fase} x${puntos.length} falló: ${
        e instanceof Error ? e.message : e
      }`,
    )
    return []
  }
  // El reintento solo si da tiempo. Uno que empieza a falta de diez
  // segundos no termina, y de paso se lleva por delante lo que ya
  // estaba escrito.
  if (laminas.length < puntos.length && queda(c) > 18_000) {
    try {
      laminas = await pedir(
        `\n\nEn el intento anterior devolviste ${laminas.length} de ${puntos.length}. Devuelve las ${puntos.length}.`,
      )
    } catch {
      // Nos quedamos con lo del primer intento. Lo que falte sale
      // marcado como pendiente y se escribe en la vuelta siguiente.
    }
  }
  return laminas
}

/**
 * Las diapositivas de la oferta.
 *
 * Se montan desde `incluye` y `bonus`, uno a uno. Si el cliente tiene
 * tres entregables salen tres diapositivas, y si tiene siete, siete.
 * Eso es lo que hace que la presentación sea suya y no una plantilla
 * con su nombre encima.
 */
async function escribirItems(
  items: { titulo: string; descripcion: string }[],
  clase: 'entregable' | 'bonus',
  c: Contexto,
): Promise<ItemOferta[]> {
  if (items.length === 0) return []
  /**
   * DE DOS EN DOS, Y TODAS A LA VEZ.
   *
   * Era de cuatro en cuatro y esa era LA llamada que tumbaba la
   * generación entera: cuatro entregables son cuatro títulos, cuatro
   * destinos, doce beneficios y cuatro prompts de mockup escritos de
   * corrido. Medido, veintiséis segundos y sin terminar. De dos en
   * dos son ocho o nueve segundos cada una, y van en paralelo, así
   * que cuatro entregables tardan lo mismo que dos.
   */
  if (items.length > 2) {
    const trozos: (typeof items)[] = []
    for (let i = 0; i < items.length; i += 2) trozos.push(items.slice(i, i + 2))
    const salidas = await Promise.all(trozos.map((t) => escribirItems(t, clase, c)))
    return salidas.flat()
  }
  const t0 = Date.now()
  let object: z.infer<typeof respuestaOferta>
  try {
    ;({ object } = await generateObject({
    model: pickModel('sonnet'),
    schema: respuestaOferta,
    system: VOZ,
    prompt: `${contextoTexto(c)}

Para cada uno de estos ${clase === 'bonus' ? 'BONUS' : 'ENTREGABLES'} escribe su diapositiva:

${items.map((i, n) => `${n + 1}. ${i.titulo} — ${i.descripcion}`).join('\n')}

Por cada uno:
· "titulo": MÁXIMO 7 PALABRAS. Lo que se lleva, no el nombre técnico. Tiene que dar deseo y dejar una pregunta abierta, no explicar. Va solo, en grande, arriba de la lámina.
· "destino": una línea con a dónde le lleva esto. NO se proyecta: es lo que dice en voz alta quien presenta.${
      clase === 'bonus'
        ? ' En un bonus, el destino tiene que eliminar una objeción concreta del avatar.'
        : ''
    }
· "beneficios": EXACTAMENTE 3, y de MÁXIMO 6 PALABRAS cada uno. Son etiquetas, no frases: sin "para que", sin "lo que te permite", sin explicaciones. El primero pasa del dolor principal al destino final. El segundo es racional y de metodología, algo que otras formaciones no dan. El tercero reduce el riesgo de decidir. Se leen de un vistazo desde el fondo de la sala o no sirven.
· "mockup": DOS O TRES FRASES. Qué dispositivo se ve y, sobre todo, QUÉ SE VE DENTRO DE LA PANTALLA con este entregable EN USO. No una portada con el nombre: la cosa funcionando. Di los colores de su marca si los tienes.
${ESCENA_SEGUN_ENTREGABLE}
Nada de indicaciones técnicas: de eso se encarga el sistema.

Devuelve ${items.length} objetos, en el mismo orden.`,
    temperature: 0.7,
    abortSignal: AbortSignal.timeout(espera(c)),
    }))
  } catch (e) {
    /**
     * SI NO LLEGA, LA LÁMINA SE HACE IGUAL.
     *
     * Con lo que él escribió en Fundamentos: el título y la
     * descripción de esa pieza. Queda marcada como pendiente y la
     * vuelta siguiente le pone los beneficios y el encargo de la
     * imagen. Antes esto lanzaba y se perdía la presentación entera.
     */
    console.error(
      `[presentacion] ${clase} x${items.length} falló: ${e instanceof Error ? e.message : e}`,
    )
    return items.map((i) => ({
      titulo: i.titulo,
      destino: i.descripcion,
      beneficios: [],
      mockup: '',
      pendiente: true,
    }))
  }
  console.log(`[presentacion] ${clase} x${items.length}: ${Date.now() - t0} ms`)
  // La parte técnica se pega aquí y no la escribe el modelo: es
  // siempre la misma, cuesta segundos de generación y, dictada cada
  // vez, salía distinta en cada lámina.
  return object.items.map((i) => ({
    ...i,
    mockup: `Genera un mockup fotorrealista. ${i.mockup.trim()}`,
  }))
}

const lamina = (d: Partial<Diapositiva> & { id: string; fase: Fase; rotulo: string }): Diapositiva => ({
  titulo: '',
  bloques: [],
  ...d,
})

/**
 * VOLVER A ESCRIBIRLA, DESDE LA PROPIA PRESENTACIÓN.
 *
 * Las cinco respuestas ya están guardadas, así que no hay que volver a
 * Evento a buscarlas. Hasta ahora el único botón de generar vivía en
 * otra pantalla, y quien cambiaba un precio en Fundamentos no tenía
 * forma de saber que había que pasar por allí.
 */
export async function rehacerPresentacion(): Promise<{
  ok: boolean
  error?: string
  /** Cuántas láminas se han quedado a medias. La pantalla vuelve a llamar. */
  faltan?: number
}> {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'No hay lanzamiento activo' }

  const supabase = await createClient()
  const { data } = await supabase
    .from('presentaciones')
    .select('nombre_evento, promesa, clave_1, clave_2, clave_3')
    .eq('launch_id', launch.id)
    .maybeSingle()

  if (!data?.nombre_evento) {
    return {
      ok: false,
      error: 'Faltan las cinco respuestas del evento. Rellénalas en Evento.',
    }
  }

  return generarPresentacion(
    {
      nombre_evento: data.nombre_evento ?? '',
      promesa: data.promesa ?? '',
      clave_1: data.clave_1 ?? '',
      clave_2: data.clave_2 ?? '',
      clave_3: data.clave_3 ?? '',
    },
    true,
  )
}

export async function generarPresentacion(
  entradas: Entradas,
  /**
   * CONSERVAR LO YA ESCRITO.
   *
   * Con esto puesto, las láminas que ya existen se quedan como están,
   * con tus retoques dentro, y solo se escriben las que no existían.
   * La oferta entera sí se vuelve a montar, porque es la que acaba de
   * cambiar en Fundamentos.
   *
   * No es solo por no perder tu trabajo. Escribir el evento de cero
   * son dieciséis llamadas a la vez y el servidor corta al minuto:
   * cuando una tarda de más, se cae la generación entera. Conservando,
   * son tres llamadas y no llega ni a la mitad del tiempo.
   */
  conservar = false,
): Promise<{
  ok: boolean
  error?: string
  /** Cuántas láminas se han quedado a medias. La pantalla vuelve a llamar. */
  faltan?: number
}> {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { ok: false, error: 'No hay lanzamiento activo' }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { ok: false, error: 'Sin sesión' }

    const [{ data: oferta }, { data: avatar }, { data: brand }, { data: pagina }] =
      await Promise.all([
        supabase.from('ofertas').select('*').eq('launch_id', launch.id).maybeSingle(),
        supabase.from('avatars').select('*').eq('launch_id', launch.id).maybeSingle(),
        supabase
          .from('brand_identity')
          .select('*')
          .eq('launch_id', launch.id)
          .maybeSingle(),
        // El logo del evento. Es el mismo que subió para la página de
        // captación: pedírselo dos veces sería pedirle lo mismo dos
        // veces, y la segunda ya no lo sube.
        supabase
          .from('paginas_captacion')
          .select('logo_url')
          .eq('launch_id', launch.id)
          .maybeSingle(),
      ])
    const logo = (pagina?.logo_url as string | null) ?? undefined

    // La foto anterior, para no perder las imágenes que ya subió.
    const { data: previa } = await supabase
      .from('presentaciones')
      .select('diapositivas')
      .eq('launch_id', launch.id)
      .maybeSingle()
    const imagenesPrevias = new Map<string, string>()
    const laminasPrevias = new Map<string, Diapositiva>()
    for (const d of (previa?.diapositivas ?? []) as Diapositiva[]) {
      if (d.imagen?.url) imagenesPrevias.set(d.id, d.imagen.url)
      laminasPrevias.set(d.id, d)
    }
    // Sin nada guardado no hay nada que conservar: se escribe entera.
    const reutilizar = conservar && laminasPrevias.size > 0

    /**
     * SU HISTORIA, LA QUE ESCRIBIÓ ÉL.
     *
     * Los seis pasos de Marca · Tu historia son los mismos seis que
     * sostienen la fase de despegue. Si los ha escrito, las láminas se
     * montan con sus palabras y la IA solo recorta y da ritmo.
     *
     * Antes la IA se inventaba una historia entera con el avatar
     * delante. Salía redonda y no era suya, y eso delante de una sala
     * se nota a los diez segundos.
     */
    const suya = ((brand?.historia ?? {}) as Record<string, string>)
    // El último paso se llama `puente` en Marca y `historia-puente-final`
    // en la presentación. El resto coincide.
    const LAMINA_DE: Record<string, string> = { puente: 'historia-puente-final' }
    const suHistoria = PASOS_HISTORIA.map((x) => {
      const t = suya[x.id]?.trim()
      const lamina = LAMINA_DE[x.id] ?? `historia-${x.id}`
      return t ? `${x.numero}. ${x.titulo} (lámina "${lamina}"):\n${t}` : null
    })
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 6000)

    /**
     * SU MARCA INTERNA.
     *
     * El mensaje que repite es la materia prima de la clave 1, que es
     * justo donde se cambia una creencia. Sin él, la clave 1 dice algo
     * razonable; con él, dice lo suyo.
     */
    const dentro = ((brand?.interna ?? {}) as Record<string, string>)
    const suInterna = [
      dentro.mensaje?.trim() &&
        `EL MENSAJE QUE REPITE, literal y sin parafrasear: "${dentro.mensaje.trim()}"`,
      dentro.enemigo?.trim() && `CONTRA QUÉ ESCRIBE: ${dentro.enemigo.trim()}`,
      dentro.factor_x?.trim() && `POR QUÉ LE ELIGEN: ${dentro.factor_x.trim()}`,
      dentro.percepcion?.trim() && `CÓMO QUIERE QUE LE PERCIBAN: ${dentro.percepcion.trim()}`,
      dentro.valores?.trim() && `LO QUE NO NEGOCIA: ${dentro.valores.trim()}`,
      // Se sigue leyendo aunque la pieza ya no esté en la pantalla:
      // quien la escribió antes del 23 sep 2026 no pierde lo suyo.
      dentro.vision?.trim() && `A DÓNDE LLEVA A SU GENTE: ${dentro.vision.trim()}`,
    ]
      .filter(Boolean)
      .join('\n')
      .slice(0, 2500)

    // Lo que entrega y lo que regala, con su precio. Sale de los pasos
    // 5 y 6 de Fundamentos, que es donde lo escribió él.
    const incluye = entregablesDe(oferta ?? {})
    const bonus = leerPartidas(oferta?.bonus)

    const c: Contexto = {
      entradas,
      avatar: JSON.stringify(avatar?.cliente_ideal ?? {}, null, 1).slice(0, 4000),
      oferta: [
        oferta?.promesa && `Promesa: ${oferta.promesa}`,
        oferta?.problema && `Problema: ${oferta.problema}`,
        oferta?.solucion && `Solución: ${oferta.solucion}`,
        oferta?.headline && `Titular: ${oferta.headline}`,
        oferta?.beneficios && `Beneficios que escribió él:\n${oferta.beneficios}`,
        // Estos dos los escribe en Fundamentos y hasta ahora no
        // llegaban aquí: las láminas de "para quién" se inventaban las
        // situaciones teniendo las suyas escritas a un clic.
        oferta?.para_quien_si && `ES PARA TI SI (sus palabras):\n${oferta.para_quien_si}`,
        oferta?.para_quien_no && `NO ES PARA TI SI (sus palabras):\n${oferta.para_quien_no}`,
        oferta?.antiventa && `Antiventa: ${oferta.antiventa}`,
        oferta?.garantia && `Garantía: ${oferta.garantia}`,
        oferta?.precio_venta && `Precio: ${euros(Number(oferta.precio_venta))}`,
        oferta?.cta && `Llamada a la acción: ${oferta.cta}`,
      ]
        .filter(Boolean)
        .join('\n')
        .slice(0, 5000),
      marca: brand ? JSON.stringify(brand).slice(0, 1500) : '',
      historia: suHistoria,
      interna: suInterna,
      // Cuarenta y seis, no sesenta: hay que dejar sitio para montar
      // las láminas, dibujar el QR y guardar.
      hasta: Date.now() + 46_000,
    }

    // Las cuatro fases y los items de oferta, a la vez. Cada llamada es
    // pequeña; en serie esto tardaría minutos y nadie espera minutos
    // mirando una barra.
    // Lo que hay que escribir de verdad. Conservando, solo las láminas
    // que no existían todavía; de cero, todas.
    /**
     * LO QUE HAY QUE ESCRIBIR.
     *
     * Lo que no existe, lo que quedó marcado a medias, y lo que lleva
     * de titular el rótulo del plan.
     *
     * Ese último caso es el rastro del fallo viejo: cuando el modelo no
     * devolvía una lámina, se guardaba con el nombre interno del plan
     * de titular ("Historia · Contexto") y nada lo avisaba. Diecisiete
     * láminas de la presentación de Rubén llevaban meses así, y como
     * "conservar" respeta lo que ya existe, iban a quedarse para
     * siempre. Ahora se reescriben solas.
     */
    const sinEscribir = (id: string) => {
      const previa = laminasPrevias.get(id)
      if (!previa) return true
      if (previa.pendiente === true) return true
      const t = (previa.titulo ?? '').trim()
      return t === '' || t === previa.rotulo
    }
    const pendientes = (f: Fase) =>
      reutilizar ? PUNTOS_POR_FASE(f).filter((p) => sinEscribir(p.id)) : PUNTOS_POR_FASE(f)

    const [despegue, vuelo, aterrizaje, cierre, entregables, bonuses] = await Promise.all([
      escribirFase('despegue', pendientes('despegue'), c),
      escribirFase('vuelo', pendientes('vuelo'), c),
      escribirFase('aterrizaje', pendientes('aterrizaje'), c),
      escribirFase('cierre', pendientes('cierre'), c),
      // Los entregables y los bonus se reescriben siempre: son justo lo
      // que acaba de cambiar, y son solo dos llamadas.
      escribirItems(incluye, 'entregable', c),
      escribirItems(bonus, 'bonus', c),
    ])

    const escritas = new Map(
      [...despegue, ...vuelo, ...aterrizaje, ...cierre].map((l) => [l.id, l]),
    )
    /** Cuántas se han quedado a medias en esta vuelta. */
    let faltan = 0

    const desdePlan = (p: Punto): Diapositiva => {
      // Si ya existía, se devuelve tal cual: tus retoques a mano son
      // tuyos y no los pisa una regeneración. Una pendiente no cuenta
      // como existente: está a medio hacer y toca terminarla.
      const guardada = reutilizar && !sinEscribir(p.id) ? laminasPrevias.get(p.id) : undefined
      if (guardada) return guardada

      const e = escritas.get(p.id)
      // No le dio tiempo al modelo. La lámina se guarda igual, con su
      // sitio en el evento, y se escribe en la vuelta siguiente.
      // Un titular vacío cuenta como no escrita: antes se colaba el
      // rótulo del plan como titular y nadie se enteraba.
      const puesto = (e?.titulo ?? '').trim()
      const escrito = Boolean(e) && puesto !== '' && puesto !== p.rotulo
      if (!escrito) faltan++
      return lamina({
        pendiente: escrito ? undefined : true,
        id: p.id,
        fase: p.fase,
        rotulo: p.rotulo,
        plantilla: p.plantilla,
        vinetas: p.vinetas,
        titulo: (e?.titulo ?? '').trim() || p.rotulo,
        entradilla: e?.entradilla || undefined,
        // NUNCA más de los que pide el plan. El modelo a veces
        // devuelve seis donde se le piden cuatro, y seis puntos en una
        // lámina medida para cuatro se salen por abajo. Lo que sobra se
        // corta aquí y no en la pantalla.
        bloques: (e?.bloques ?? []).slice(0, p.bloques),
        nota: e?.nota,
        imagen: p.imagen
          ? { descripcion: p.imagen, url: imagenesPrevias.get(p.id) }
          : undefined,
      })
    }

    faltan += [...entregables, ...bonuses].filter((x) => x.pendiente).length

    const nombre = oferta?.nombre_evento || entradas.nombre_evento
    const programa = leerNombrePrograma(oferta) || 'tu formación'

    const diapositivas: Diapositiva[] = [
      ...PLAN.filter((p) => p.fase === 'despegue').map(desdePlan),
      ...PLAN.filter((p) => p.fase === 'vuelo').map(desdePlan),
      ...PLAN.filter((p) => p.fase === 'aterrizaje' && !p.enLaOferta).map(desdePlan),
      ...(await armarOferta({
        entregables,
        bonuses,
        precios: anclaje(incluye, bonus, aNumero(oferta?.precio_venta)),
        partidas: { entregables: incluye, bonus },
        logo,
        oferta,
        programa,
        imagenesPrevias,
        // Las de en medio de la oferta ya están escritas: aquí solo se
        // colocan, en el sitio que les da el PDF.
        escrita: (id) => {
          const p = PLAN.find((x) => x.id === id)
          return p ? desdePlan(p) : null
        },
      })),
      ...PLAN.filter((p) => p.fase === 'cierre').map(desdePlan),
    ]

    const fila = {
      owner_id: user.id,
      launch_id: launch.id,
      ...entradas,
      nombre_evento: entradas.nombre_evento || nombre || '',
      diapositivas,
      generada_en: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { error } = await supabase
      .from('presentaciones')
      .upsert(fila, { onConflict: 'launch_id' })
    if (error) return { ok: false, error: error.message }

    revalidatePath('/presentacion')
    return { ok: true, faltan }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error al generar' }
  }
}

function leerNombrePrograma(oferta: Record<string, unknown> | null): string {
  const n = oferta?.nombres_alternativos
  if (typeof n === 'string' && n.trim()) return n.split('\n')[0].trim()
  if (Array.isArray(n) && n.length) return String(n[0])
  return ''
}

/**
 * LA OFERTA, DIAPOSITIVA A DIAPOSITIVA.
 *
 * Sigue el orden del PDF y se queda solo con lo que la persona tiene.
 * Sin bonus no hay portada de bonus. Sin garantía escrita no hay
 * diapositiva de garantía. Una diapositiva vacía en mitad de la venta
 * hace más daño que no tenerla.
 *
 * El orden no es una opinión: la pregunta del precio se hace dos
 * veces y se responde la segunda, y entre las dos van el imaginarse
 * dentro y los dos casos reales. Cambiar eso de sitio es cambiar la
 * venta entera.
 */
async function armarOferta({
  entregables,
  bonuses,
  partidas,
  precios,
  logo,
  oferta,
  programa,
  imagenesPrevias,
  escrita,
}: {
  entregables: ItemOferta[]
  bonuses: ItemOferta[]
  /** Lo que escribió en Fundamentos, con el precio de cada cosa. */
  partidas: { entregables: Partida[]; bonus: Partida[] }
  precios: ReturnType<typeof anclaje>
  /** El logo del evento, si lo subió. Va en todas las de la oferta. */
  logo?: string
  oferta: Record<string, unknown> | null
  programa: string
  imagenesPrevias: Map<string, string>
  /** Una diapositiva del plan, ya escrita por la IA, por su id. */
  escrita: (id: string) => Diapositiva | null
}): Promise<Diapositiva[]> {
  const d: Diapositiva[] = []
  const img = (id: string, descripcion: string) => ({
    descripcion,
    url: imagenesPrevias.get(id),
  })

  /** Coloca aquí una del plan que la IA ya ha escrito. */
  const empujar = (id: string, extra?: Partial<Diapositiva>) => {
    const l = escrita(id)
    if (l) d.push(extra ? { ...l, ...extra } : l)
  }

  d.push(
    lamina({
      id: 'oferta-logo',
      fase: 'aterrizaje',
      rotulo: 'Logo de tu formación',
      titulo: programa,
      imagen: img('oferta-logo', 'El logo de tu formación, en grande'),
    }),
  )

  d.push(
    lamina({
      id: 'oferta-destino',
      fase: 'aterrizaje',
      rotulo: 'Destino de tu formación',
      titulo: `A dónde te lleva ${programa}`,
      entradilla: String(oferta?.promesa ?? '').slice(0, 200) || undefined,
      imagen: {
        descripcion: 'Aquí va tu mockup',
        modo: 'derecha',
        entera: true,
        url: imagenesPrevias.get('oferta-destino'),
      },
      mockup: `Genera un mockup fotorrealista de un MacBook Pro abierto en tres cuartos. En la pantalla, el panel de inicio de "${programa}" con el progreso del alumno y su siguiente paso, en los colores de su marca.`,
    }),
  )

  // Primero se reconoce, después mira. Y el que no encaja se entera
  // en la lámina siguiente, no al final y no pagando.
  empujar('para-quien', { vinetas: 'check' })
  empujar('para-quien-no', { vinetas: 'cruz' })
  empujar('que-lograras')
  empujar('que-incluye', {
    imagen: {
      descripcion: 'Aquí va tu mockup',
      modo: 'derecha',
      entera: true,
      url: imagenesPrevias.get('que-incluye'),
    },
    mockup: `Genera un mockup fotorrealista de un iPad y un MacBook juntos. En las pantallas, el área de miembros en uso: a la izquierda la lista de módulos, a la derecha una lección abierta con su reproductor.`,
  })

  /**
   * UNA LÁMINA POR ENTREGABLE.
   *
   * Texto a la izquierda, mockup a la derecha, y siempre en el mismo
   * sitio. El mockup no es decoración: un entregable que no se ve no
   * se valora, y lo que no se valora nadie lo paga. Por eso el hueco
   * de la imagen se reserva aunque todavía no la haya subido, con el
   * botón del prompt dentro.
   *
   * Abajo, el valor suelto de esa pieza. Cada lámina deja caer su
   * número y cuando llega el desglose la sala ya ha hecho la suma
   * sola: el total confirma en vez de sorprender.
   */
  const conMockup = (
    id: string,
    titulo: string,
    p: Partida | undefined,
    extra: Partial<Diapositiva>,
  ): Diapositiva =>
    lamina({
      id,
      fase: 'aterrizaje',
      rotulo: titulo,
      plantilla: 'entregable',
      vinetas: 'check',
      imagen: {
        descripcion: 'Aquí va tu mockup',
        modo: 'derecha',
        entera: true,
        url: imagenesPrevias.get(id),
      },
      // La cifra, desnuda. Sin "valor" ni "precio" delante: un número
      // solo se lee como un hecho, con etiqueta se lee como argumento.
      apunte: p?.precio != null ? euros(p.precio) : undefined,
      ...extra,
    })

  for (const [i, e] of entregables.entries()) {
    d.push(
      conMockup(`entregable-${i + 1}`, `Entregable ${i + 1}`, partidas.entregables[i], {
        titulo: e.titulo,
        bloques: e.beneficios.slice(0, 3),
        mockup: e.mockup || undefined,
        pendiente: e.pendiente,
        // La nota no se proyecta: ahí va el destino, para decirlo en
        // voz alta. En la lámina sobraría.
        nota: e.destino,
      }),
    )
  }

  // Las dos que tiene todo el mundo y nadie escribe como entregable: el
  // directo y el no estar solo. En el PDF tienen página propia, y es
  // donde se decide la mitad de las ventas.
  // En el PDF estas dos llevan mockup como cualquier otro entregable, y
  // con razón: son las dos que más se venden y las dos que menos se
  // ven. Un directo y una comunidad no se tocan; una pantalla sí.
  const hueco = (id: string, prompt: string) => ({
    vinetas: 'check' as const,
    plantilla: 'entregable' as const,
    imagen: {
      descripcion: 'Aquí va tu mockup',
      entera: true,
      url: imagenesPrevias.get(id),
    },
    mockup: `${prompt}`,
  })
  empujar(
    'mentorias',
    hueco(
      'mentorias',
      'Genera un mockup fotorrealista de un iMac en tres cuartos. En la pantalla, una videollamada en marcha: quien imparte, en grande y hablando, y cuatro o cinco asistentes en cuadrícula al lado.',
    ),
  )
  empujar(
    'soporte',
    hueco(
      'soporte',
      'Genera un mockup fotorrealista de un iPhone en vertical junto a una tableta. En el móvil, un chat de grupo con mensajes y avatares, estilo aplicación de mensajería pero sin la marca de ninguna. En la tableta, el panel de la comunidad.',
    ),
  )

  if (bonuses.length > 0) {
    d.push(
      lamina({
        id: 'bonus-portada',
        fase: 'aterrizaje',
        rotulo: 'Portada de bonus',
        titulo: 'Bonus exclusivo',
        entradilla: 'Y esto no lo esperabas',
      }),
    )
    for (const [i, b] of bonuses.entries()) {
      d.push(
        conMockup(`bonus-${i + 1}`, `Bonus ${i + 1}`, partidas.bonus[i], {
          titulo: b.titulo,
          bloques: b.beneficios.slice(0, 3),
          mockup: b.mockup || undefined,
          pendiente: b.pendiente,
          nota: b.destino,
        }),
      )
      // Su caso, detrás del bonus. Un bonus sin nadie que lo haya usado
      // suena a relleno; con una captura al lado, deja de sonar así.
      d.push(
        lamina({
          id: `bonus-${i + 1}-caso`,
          fase: 'aterrizaje',
          rotulo: `Bonus ${i + 1} · Caso`,
          titulo: b.titulo,
          entradilla: b.destino,
          imagen: img(
            `bonus-${i + 1}-caso`,
            'La captura del resultado de alguien que ya usó este bonus',
          ),
          nota: 'Si todavía no tienes un caso para este bonus, borra esta diapositiva.',
        }),
      )
    }
  }

  // LA PREGUNTA, SIN RESPONDER.
  // Se hace aquí y se deja en el aire. Lo que va en medio, imaginarse
  // dentro y ver a dos que ya están, es lo que hace que cuando por fin
  // se diga el número, el número ya no sea lo importante.
  empujar('cuanto-cuesta')

  d.push(
    lamina({
      id: 'imaginar',
      fase: 'aterrizaje',
      rotulo: 'Vamos a imaginar',
      titulo: `Vamos a imaginar que empiezas ${programa}`,
      entradilla: 'Dentro de noventa días, esto es lo que ha cambiado',
    }),
  )

  empujar('caso-1')
  empujar('caso-2')

  // Y la pregunta otra vez, ya con todo puesto. En el PDF está las dos
  // veces, y la segunda es la que se responde.
  empujar('cuanto-cuesta', { id: 'cuanto-cuesta-2' })

  // EL DESGLOSE.
  // Uno a uno, con su precio, y el total al pie. Solo sale si tiene
  // TODOS los precios: una lista donde la mitad dice un número y la
  // otra mitad no dice nada hunde el anclaje en vez de levantarlo.
  const todosConPrecio =
    partidas.entregables.length > 0 &&
    partidas.entregables.every((x) => x.precio != null) &&
    partidas.bonus.every((x) => x.precio != null)

  if (todosConPrecio) {
    d.push(
      lamina({
        id: 'desglose',
        fase: 'aterrizaje',
        rotulo: 'Desglose de entregables con precios',
        titulo: 'Lo que vale cada cosa que te llevas',
        desglose: [
          ...partidas.entregables.map((x) => ({
            concepto: x.titulo,
            precio: euros(x.precio!),
          })),
          ...partidas.bonus.map((x) => ({
            concepto: x.titulo,
            precio: euros(x.precio!),
            bonus: true,
          })),
          { concepto: 'Valor total', precio: euros(precios.total), total: true },
        ],
        nota: 'Ve línea a línea, sin correr. Di el precio de cada cosa en voz alta y deja que la cifra de abajo crezca sola. No justifiques nada todavía.',
      }),
    )
  }

  // LOS TRES PRECIOS.
  // El total, tachado. El total sin los bonus, tachado. Y el de verdad.
  if (todosConPrecio && precios.real != null && precios.real > 0) {
    d.push(
      lamina({
        id: 'precios',
        fase: 'aterrizaje',
        rotulo: 'Los tres precios',
        titulo: `¿Cuánto cuesta ${programa}?`,
        precios: [
          euros(precios.total),
          euros(precios.intermedio),
          euros(precios.real),
        ],
        nota: 'Tacha el primero en voz alta: "esto no vale eso para ti". Tacha el segundo: "y los bonus entran igual". Y entonces, solo entonces, di el tercero. Después cállate.',
        mockup: `Genera un mockup fotorrealista de un iPhone en vertical. En la pantalla, el panel de "${programa}" en uso, con el progreso y el siguiente paso marcados.`,
      }),
    )
  } else {
    // Sin precios no se inventa ninguno: se deja la lámina con el hueco
    // escrito, y quien presenta sabe qué le falta antes del directo.
    d.push(
      lamina({
        id: 'precio',
        fase: 'aterrizaje',
        rotulo: 'Precio',
        titulo: `¿Cuánto cuesta ${programa}?`,
        cifra: precios.real != null ? euros(precios.real) : '[tu precio]',
        nota: 'Pon el precio de cada entregable y de cada bonus en Fundamentos, en el paso 5 y en el 6, y esta lámina se convierte sola en el desglose y en los tres precios.',
        mockup: `Genera un mockup fotorrealista de un iPhone en vertical. En la pantalla, el panel de "${programa}" en uso, con el progreso y el siguiente paso marcados.`,
      }),
    )
  }

  d.push(
    lamina({
      id: 'ganar-perder',
      fase: 'aterrizaje',
      rotulo: 'Ganar contra perder',
      titulo: 'Ganar o perder',
      bloques: [
        'Lo que te llevas si entras hoy',
        'Lo que sigue igual si no haces nada',
        'La diferencia, en un año',
      ],
      nota: 'Compara las dos versiones de su vida dentro de un año. Sin dramatizar: los hechos.',
    }),
  )

  if (oferta?.garantia) {
    d.push(
      lamina({
        id: 'garantia',
        fase: 'aterrizaje',
        rotulo: 'Garantía',
        titulo: 'Garantía de resultados y satisfacción',
        entradilla: String(oferta.garantia).replace(/\*\*/g, '').slice(0, 220),
      }),
    )
  }

  if (oferta?.bonus_accion_rapida) {
    empujar('solo-hoy')
    d.push(
      lamina({
        id: 'accion-rapida',
        fase: 'aterrizaje',
        rotulo: 'Bonus de compromiso',
        titulo: 'Bonus de compromiso',
        entradilla: String(oferta.bonus_accion_rapida).replace(/\*\*/g, '').slice(0, 220),
      }),
    )
  }

  d.push(
    lamina({
      id: 'como-agendar',
      fase: 'aterrizaje',
      rotulo: 'Cómo reservar',
      titulo: 'Te enseño cómo reservar tu plaza',
      bloques: ['Entra en el enlace', 'Elige tu hueco', 'Confirma y nos vemos'],
      entradilla: String(oferta?.cta_enlace ?? '') || undefined,
      mockup: `Genera un mockup fotorrealista de un móvil mostrando un calendario de reservas con huecos libres y uno de ellos ya marcado.`,
    }),
  )

  d.push(
    lamina({
      id: 'repaso-final',
      fase: 'aterrizaje',
      rotulo: 'Repaso final',
      titulo: 'Lo que te llevas',
      // CINCO COMO MUCHO, y no es capricho: seis pastillas no caben en
      // una lámina sin encoger la letra hasta que no se lee de lejos.
      // Un repaso de once cosas tampoco se recuerda; uno de cinco, sí.
      bloques: [
        ...entregables.slice(0, 3).map((e) => e.titulo),
        ...bonuses.slice(0, 2).map((b) => `Bonus · ${b.titulo}`),
      ].slice(0, 5),
      vinetas: 'check',
      mockup: `Genera un mockup fotorrealista de un conjunto de soportes juntos, un MacBook, un iPad y un cuaderno impreso, todos con la portada de "${programa}" en estilo editorial minimalista. Es la foto de familia de todo lo que incluye.`,
    }),
  )

  const enlace = String(oferta?.cta_enlace ?? '').trim()
  if (enlace) {
    // El QR se dibuja aquí y se guarda con la lámina. Pedirle a la
    // persona que traiga su propio QR el día del evento es justo el
    // tipo de fricción que aparece en el peor momento.
    let qr: string | undefined
    try {
      qr = await QRCode.toDataURL(enlace, {
        margin: 1,
        width: 640,
        color: { dark: '#14201F', light: '#FBF9F5' },
      })
    } catch {
      // Sin QR se sigue: queda el enlace escrito, que es lo que importa.
    }
    d.push(
      lamina({
        id: 'reservar',
        fase: 'aterrizaje',
        rotulo: 'Reserva tu plaza',
        titulo: 'Reserva tu plaza',
        entradilla: enlace,
        qr,
      }),
    )
  }

  d.push(
    lamina({
      id: 'dinero-no-freno',
      fase: 'aterrizaje',
      rotulo: 'El dinero no es el freno',
      titulo: 'No queremos que el dinero sea el freno',
      entradilla: 'Haremos todo lo que esté en nuestra mano',
    }),
  )

  // El logo, en todas. Se pone al final y de una vez para que no se
  // olvide en ninguna: en el PDF está en casi todas las páginas, y lo
  // que hace marca es justo eso, la repetición.
  return logo ? d.map((x) => ({ ...x, logo })) : d
}
