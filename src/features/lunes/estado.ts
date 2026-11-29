import { BLOQUES } from '@/features/camino/bloques'

/**
 * EL ESTADO DE CADA SALVAJE, UN LUNES POR LA MAÑANA.
 *
 * De aquí salen los dos correos: el que recibe cada uno y el que
 * recibe Rubén. Los dos leen EXACTAMENTE lo mismo, así que nunca
 * pueden decir cosas distintas sobre la misma persona.
 *
 * Esto no manda nada. Solo mira y decide. Quien manda es el cron, y
 * el cron no decide.
 */

export interface Salvaje {
  id: string
  nombre: string
  correo: string
  /** Días desde su última entrada. null = no ha entrado nunca. */
  ausente: number | null
  /** Días desde que tiene acceso. */
  antiguedad: number
  /** Módulos cerrados de verdad, de 11. */
  superados: number
  /** El módulo que le toca ahora. */
  bloque: number
  /** Su evento, si le ha puesto fecha. */
  evento: { nombre: string | null; dias: number | null } | null
  paginaPublicada: boolean
  /** El único gesto de esta semana. */
  gesto: Gesto
  /** Por qué Rubén debería tocarle, o null si va solo. */
  alerta: string | null
}

export interface Gesto {
  /** La frase corta, en segunda persona. */
  que: string
  /** Por qué importa, una línea. */
  porque: string
  /** A dónde va. */
  ruta: string
}

interface Crudo {
  id: string
  nombre: string
  correo: string
  ultimaEntrada: string | null
  creada: string
  superados: number
  eventoNombre: string | null
  eventoFecha: string | null
  whatsapp: string | null
  tienePagina: boolean
  paginaPublicada: boolean
  legalCompleto: boolean
  promesa: string | null
  /** Si ya ha cerrado algún lanzamiento con sus números. */
  tieneResultados: boolean
}

const DIA = 86_400_000
const dias = (t: string | null | undefined, ahora: number) =>
  t ? Math.floor((ahora - new Date(t).getTime()) / DIA) : null

/**
 * EL ÚNICO GESTO DE LA SEMANA.
 *
 * Un correo con cinco cosas que hacer no se hace ninguna. El orden de
 * abajo es el orden de lo que de verdad frena a alguien: primero
 * entrar, luego lo que tiene fecha encima, y solo al final lo que
 * manda el camino.
 */
function decidirGesto(c: Crudo, ausente: number | null, diasEvento: number | null): Gesto {
  // 1 · No ha entrado nunca. Todo lo demás sobra.
  if (ausente === null) {
    // La entrada del correo ya le ha dicho que no ha entrado nunca.
    // Repetirlo aquí sobra, así que esto dice lo que se va a
    // encontrar al otro lado del botón.
    return {
      que: 'Entra en Wild Map',
      porque: 'Dentro te espera tu camino, con los once escalones y el primero ya abierto.',
      ruta: '/camino',
    }
  }

  // 2 · SU EVENTO YA PASÓ Y NO HA METIDO LOS NÚMEROS.
  //
  // Esta rama no existía y era un agujero serio: el camino solo mira
  // casillas marcadas, así que a quien dio su evento y no marcó nada
  // le seguía diciendo "prepara tu evento". Mandar a alguien a
  // preparar lo que ya ha hecho es decirle que no te has enterado de
  // su vida.
  //
  // Tres clientas estaban así el 22 nov 2026.
  //
  // Se mira hasta 90 días atrás. Más allá, el lanzamiento ya es
  // historia y lo que toca es el siguiente, no rellenar el anterior.
  if (diasEvento !== null && diasEvento < 0 && diasEvento >= -90 && !c.tieneResultados) {
    return {
      que: 'Meter los datos de tu lanzamiento',
      porque: 'Lo que no se mide se olvida, y lo que se olvida no se puede repetir.',
      ruta: '/post-lanzamiento',
    }
  }

  // 3 · Tiene un evento encima. Manda el calendario, no el temario.
  //
  // Estos gestos van en INFINITIVO y los del camino en imperativo. No
  // es un descuido: el correo de esta rama dice "solo tienes que
  // centrarte en una sola cosa:" y detrás de esos dos puntos pide un
  // infinitivo. Si se cambia ese puente, hay que cambiar estos cinco.
  if (diasEvento !== null && diasEvento >= 0 && diasEvento <= 30) {
    if (!c.promesa?.trim()) {
      return {
        que: 'Escribir la promesa de tu evento',
        porque: `Tu evento es en ${diasEvento} días y sin promesa tu página no tiene titular.`,
        ruta: '/mi-lanzamiento/evento',
      }
    }
    if (!c.whatsapp?.trim()) {
      return {
        que: 'Crear el grupo de WhatsApp y pegar el enlace',
        porque: `Faltan ${diasEvento} días y sin grupo quien se registre no llega a ningún sitio.`,
        ruta: '/mi-lanzamiento/evento',
      }
    }
    if (!c.legalCompleto) {
      return {
        que: 'Poner tu nombre en la política de privacidad',
        porque: 'Es la única casilla que te separa de publicar tu página.',
        ruta: '/landing/captacion',
      }
    }
    if (!c.paginaPublicada) {
      return {
        que: 'Publicar tu página de captación',
        porque: `Quedan ${diasEvento} días y todavía no hay sitio donde apuntarse.`,
        ruta: '/landing/captacion',
      }
    }
    /**
     * A LA FORMACIÓN, NO AL PARTE DE NÚMEROS.
     *
     * Antes esto llevaba a "Los tres números", que es donde se APUNTA
     * lo que ya ha pasado. Mandar ahí a quien tiene que llenar un
     * evento es darle una hoja de cálculo cuando lo que necesita es
     * saber qué hacer. Llenar no se apunta, se trabaja.
     *
     * El módulo 7 es el que enseña a llenarlo, así que ahí va. Si
     * todavía no lo tiene abierto, a su evento, que es lo que sí
     * puede tocar. Nunca a un candado: un correo que lleva a una
     * puerta cerrada se paga más caro que no mandar el correo.
     */
    return {
      que: 'Llenar tu evento',
      porque: `Tu página ya está en pie. Quedan ${diasEvento} días para llenarla.`,
      ruta: c.superados >= 6 ? '/formacion/captacion' : '/mi-lanzamiento/evento',
    }
  }

  // 4 · Lo que manda el camino.
  const bloque = BLOQUES.find((b) => b.numero === c.superados + 1) ?? BLOQUES[BLOQUES.length - 1]
  return {
    que: bloque.accion,
    porque: `Es el módulo ${bloque.numero}. Cuando lo cierres, se abre el siguiente.`,
    ruta: bloque.ruta ?? `/formacion/${bloque.numero}`,
  }
}

/**
 * POR QUÉ RUBÉN DEBERÍA TOCAR A ESTA PERSONA.
 *
 * Null quiere decir que va sola y no hace falta hacer nada. Un parte
 * donde salen los veintidós no es un parte, es una lista.
 */
function decidirAlerta(c: Crudo, ausente: number | null, antiguedad: number, diasEvento: number | null): string | null {
  if (ausente === null) {
    return `Nunca ha entrado. Lleva ${antiguedad} días con la llave.`
  }
  if (diasEvento !== null && diasEvento < 0 && diasEvento >= -90 && !c.tieneResultados) {
    return `Dio su evento hace ${-diasEvento} días y no ha metido los números.`
  }
  if (diasEvento !== null && diasEvento >= 0 && diasEvento <= 21 && !c.paginaPublicada) {
    return `Evento en ${diasEvento} días y la página sin publicar.`
  }
  if (ausente >= 21) {
    return c.superados > 0
      ? `${ausente} días sin entrar después de cerrar ${c.superados} módulos.`
      : `${ausente} días sin entrar y sigue con cero módulos.`
  }
  if (ausente >= 10 && c.superados === 0 && antiguedad >= 14) {
    return `${ausente} días sin entrar y todavía no ha cerrado el módulo 1.`
  }
  if (c.superados === 0 && antiguedad >= 30) {
    return `Lleva ${antiguedad} días con acceso y cero módulos cerrados.`
  }
  return null
}

export function construir(crudos: Crudo[], ahora = Date.now()): Salvaje[] {
  return crudos.map((c) => {
    const ausente = dias(c.ultimaEntrada, ahora)
    const antiguedad = dias(c.creada, ahora) ?? 0
    const diasEvento = c.eventoFecha
      ? Math.ceil((new Date(c.eventoFecha).getTime() - ahora) / DIA)
      : null

    return {
      id: c.id,
      nombre: (c.nombre || '').split(' ')[0] || 'Salvaje',
      correo: c.correo,
      ausente,
      antiguedad,
      superados: c.superados,
      bloque: Math.min(c.superados + 1, 11),
      evento: c.eventoFecha ? { nombre: c.eventoNombre, dias: diasEvento } : null,
      paginaPublicada: c.paginaPublicada,
      gesto: decidirGesto(c, ausente, diasEvento),
      alerta: decidirAlerta(c, ausente, antiguedad, diasEvento),
    }
  })
}

export type { Crudo }
