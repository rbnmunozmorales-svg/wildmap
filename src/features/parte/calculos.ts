/**
 * LO QUE DICEN LOS TRES NÚMEROS.
 *
 * Aquí no hay ninguna cifra de referencia del sector, ni un coste por
 * registro "bueno", ni un porcentaje de conversión "normal". No los hay
 * porque no los tenemos: dependen del nicho, del país, de la audiencia
 * y del precio, y soltar un número inventado delante de alguien que se
 * está jugando su dinero es la peor cosa que puede hacer esta pantalla.
 *
 * La única referencia válida es la suya. Los tres primeros días de
 * campaña son la vara de medir, y a partir del cuarto se compara contra
 * ellos. Si algo empeora dos días seguidos respecto a su propio
 * arranque, entonces, y solo entonces, hay algo que tocar.
 *
 * Sin 'use server' a propósito: aquí viven tipos y funciones puras.
 */

/** Lo que la persona escribe cada día. */
export interface Parte {
  fecha: string
  gasto: number | null
  visitas: number | null
  grupo: number | null
}

/** Un día ya con las cuentas hechas. */
export interface Dia extends Parte {
  /** Los registros NO se escriben: se cuentan de la página. */
  registros: number
  /** Gasto entre registros del día. null si no hay uno de los dos. */
  coste: number | null
  /** De cada cien que entran en la página, cuántos se registran. */
  conversion: number | null
}

export interface Lectura {
  /** El titular de hoy. Una frase. */
  titulo: string
  /** Qué hacer, o qué no hacer. */
  cuerpo: string
  tono: 'calma' | 'ojo' | 'bien'
}

export const CAMPOS = [
  {
    id: 'gasto' as const,
    etiqueta: 'Gasto de hoy',
    sufijo: '€',
    donde: 'En Business Manager, columna "Importe gastado" del día de hoy.',
  },
  {
    id: 'visitas' as const,
    etiqueta: 'Visitas a tu página',
    sufijo: '',
    donde: 'En Business Manager, "Visitas a la página de destino" del día de hoy.',
  },
  {
    id: 'grupo' as const,
    etiqueta: 'Gente en el grupo',
    sufijo: '',
    donde: 'En WhatsApp, el número total de miembros del grupo ahora mismo.',
  },
]

export function hoyISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 1234.5 → "1.234,5". Sin decimales cuando es redondo. */
export function num(n: number, decimales = 0): string {
  return n.toLocaleString('es-ES', {
    useGrouping: 'always',
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })
}

export function euros(n: number, decimales = 0): string {
  return `${num(n, decimales)} €`
}

/** Los días con sus cuentas hechas, del más antiguo al más nuevo. */
export function calcular(partes: Parte[], registrosPorDia: Map<string, number>): Dia[] {
  return [...partes]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((p) => {
      const registros = registrosPorDia.get(p.fecha) ?? 0
      return {
        ...p,
        registros,
        coste: p.gasto != null && registros > 0 ? p.gasto / registros : null,
        conversion:
          p.visitas != null && p.visitas > 0 ? (registros / p.visitas) * 100 : null,
      }
    })
}

export interface Totales {
  gasto: number
  registros: number
  coste: number | null
  grupo: number | null
  enElGrupo: number | null
  /** Registros al día de los últimos tres, para la proyección. */
  ritmo: number | null
}

export function totales(dias: Dia[]): Totales {
  const gasto = dias.reduce((n, d) => n + (d.gasto ?? 0), 0)
  const registros = dias.reduce((n, d) => n + d.registros, 0)
  // El grupo es un total, no un diario: vale el último que escribió.
  const grupo = [...dias].reverse().find((d) => d.grupo != null)?.grupo ?? null
  const ultimos = dias.slice(-3)
  const conRegistros = ultimos.filter((d) => d.registros > 0 || d.gasto != null)
  return {
    gasto,
    registros,
    coste: registros > 0 && gasto > 0 ? gasto / registros : null,
    grupo,
    enElGrupo: grupo != null && registros > 0 ? (grupo / registros) * 100 : null,
    ritmo: conRegistros.length
      ? conRegistros.reduce((n, d) => n + d.registros, 0) / conRegistros.length
      : null,
  }
}

/** Cuántos de los registrados hay dentro del grupo, en tanto por ciento. */
function proporcionEnGrupo(dias: Dia[]): number | null {
  const registros = dias.reduce((n, d) => n + d.registros, 0)
  const grupo = [...dias].reverse().find((d) => d.grupo != null)?.grupo
  if (grupo == null || registros === 0) return null
  return (grupo / registros) * 100
}

/** La media de un número en los tres primeros días. Su vara de medir. */
function arranque(dias: Dia[], campo: 'coste' | 'conversion'): number | null {
  const base = dias.slice(0, 3).map((d) => d[campo]).filter((v): v is number => v != null)
  if (base.length === 0) return null
  return base.reduce((a, b) => a + b, 0) / base.length
}

/** ¿Los dos últimos días están peor que el arranque? */
function peorDosDias(
  dias: Dia[],
  campo: 'coste' | 'conversion',
  peorEs: 'mayor' | 'menor',
): boolean {
  const base = arranque(dias, campo)
  if (base == null) return false
  const ultimos = dias.slice(-2).map((d) => d[campo])
  if (ultimos.length < 2 || ultimos.some((v) => v == null)) return false
  return ultimos.every((v) =>
    peorEs === 'mayor' ? (v as number) > base : (v as number) < base,
  )
}

/**
 * LO QUE HAY QUE HACER HOY.
 *
 * Una sola lectura, no cinco. Cinco avisos a la vez es lo mismo que
 * ninguno: la persona no sabe cuál mirar y acaba tocando todo.
 */
export function leer(dias: Dia[], diasHastaEvento: number | null): Lectura {
  if (dias.length === 0) {
    return {
      tono: 'calma',
      titulo: 'Escribe los tres números de hoy',
      cuerpo:
        'A partir de mañana esta pantalla te dice qué significan. Hoy solo hace falta empezar.',
    }
  }

  // LOS TRES PRIMEROS DÍAS NO SE TOCA NADA.
  // La campaña está aprendiendo a quién traer, y cada cambio la manda a
  // empezar de cero. Es la regla que más dinero salva y la que menos
  // gente conoce, así que ocupa toda la pantalla esos tres días.
  if (dias.length < 4) {
    return {
      tono: 'calma',
      titulo: `Día ${dias.length}. No toques nada.`,
      cuerpo:
        'La campaña está aprendiendo a quién traerte y cada cambio la devuelve a la casilla de salida. Estos tres primeros días solo miras y apuntas. Son tu vara de medir: a partir del cuarto, todo se compara contra ellos.',
    }
  }

  const hoy = dias[dias.length - 1]

  if (peorDosDias(dias, 'coste', 'mayor')) {
    return {
      tono: 'ojo',
      titulo: 'Cada registro te está costando más que al arrancar',
      cuerpo:
        'Dos días seguidos por encima de tu media de los tres primeros. Eso es el anuncio gastándose: la misma gente lo ha visto ya demasiadas veces. Cambia la creatividad, el vídeo o la imagen. No toques el público ni el presupuesto.',
    }
  }

  if (peorDosDias(dias, 'conversion', 'menor')) {
    return {
      tono: 'ojo',
      titulo: 'Llegan a tu página y no se registran',
      cuerpo:
        'Dos días seguidos registrándose menos gente de la que entra, comparado con tu arranque. El problema no está en el anuncio, que está trayendo gente. Está en la página: el titular y lo que prometes. Míralos antes de tocar la campaña.',
    }
  }

  const t = totales(dias)
  // EL GRUPO, CONTRA SÍ MISMO.
  // Aquí no hay ningún porcentaje "bueno" que poner: depende del país,
  // del nicho y de lo bien escrita que esté la página de gracias. Lo
  // único que sí es una señal es que la proporción BAJE, porque eso
  // quiere decir que cada día entra menos gente de la que se registra.
  const enGrupoHoy = proporcionEnGrupo(dias)
  const enGrupoAntes = proporcionEnGrupo(dias.slice(0, -2))
  if (enGrupoHoy != null && enGrupoAntes != null && enGrupoHoy < enGrupoAntes) {
    return {
      tono: 'ojo',
      titulo: 'Se registran, pero cada vez entran menos al grupo',
      cuerpo: `De ${num(t.registros)} registrados hay ${num(t.grupo ?? 0)} dentro del grupo, y esa proporción va bajando. El registro no termina en tu página, termina en el grupo: los que no entran no van a leer ni un solo mensaje tuyo. Revisa que el botón de la página de gracias lleve donde tiene que llevar y que el texto empuje a entrar ahora, no luego.`,
    }
  }

  if (diasHastaEvento != null && diasHastaEvento > 0 && t.ritmo != null) {
    const previstos = Math.round(t.registros + t.ritmo * diasHastaEvento)
    return {
      tono: 'bien',
      titulo: 'Vas en línea con tu arranque',
      cuerpo: `Nada que tocar hoy. Al ritmo de los últimos días llegas al evento con unos ${num(previstos)} registrados. Si esa cifra no te vale, lo que se sube es el presupuesto, no la campaña entera.`,
    }
  }

  return {
    tono: 'bien',
    titulo: 'Vas en línea con tu arranque',
    cuerpo: `Nada que tocar hoy. Llevas ${num(t.registros)} registrados${
      hoy.coste != null ? ` y cada uno te ha costado ${euros(hoy.coste, 2)} hoy` : ''
    }.`,
  }
}
