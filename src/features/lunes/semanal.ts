/**
 * LO QUE HACE QUE ABRAN EL CORREO.
 *
 * Un correo que solo dice "te toca el módulo 8" se lee una vez y a la
 * tercera semana va a la papelera sin abrirse. Esto es lo que cambia
 * cada lunes y lo que hace que merezca la pena abrirlo.
 *
 * ⛔ AQUÍ NO HAY ANÉCDOTAS DE RUBÉN. No porque no peguen, pegarían
 * mejor que nada de lo que hay aquí. Es que inventármelas sería
 * ponerle en la boca cosas que no ha vivido, y eso se nota y se paga.
 * Cuando él escriba las suyas, sustituyen a estas una por una.
 *
 * Cada una enseña algo pequeño. No motivan, enseñan: es la diferencia
 * entre "tú puedes" y "esto es lo que pasa de verdad".
 *
 * PARA CAMBIARLAS: se edita la lista. Rota por semana del año, así
 * que da igual cuántas haya.
 */
export interface Semanal {
  lineas: string[]
}

/**
 * El encabezado del bloque.
 *
 * Era "Lo de esta semana" y sonaba a cartel de oficina. Esto anuncia
 * lo que viene y además promete que la semana que viene hay otra.
 */
export const TITULO_SEMANAL = 'Frase de la semana'

export const SEMANALES: Semanal[] = [
  {
    lineas: [
      'Lo que persigues desde la necesidad se aleja.',
      'Lo que creas desde la paz se queda.',
      'No es una idea bonita, es la diferencia entre vender y suplicar.',
    ],
  },
  {
    lineas: [
      'No lo necesitas para ser quien eres.',
      'Lo manifiestas porque eres quien eres.',
      'El día que dejes de necesitar la venta, empezarás a venderlo todo.',
    ],
  },
  {
    lineas: [
      'Tu techo no es de dinero.',
      'Es de identidad.',
      'Nadie cobra más de lo que cree que vale, por muy buena que sea su oferta.',
    ],
  },
  {
    lineas: [
      'Si te cuesta decir tu precio en voz alta,',
      'el problema no es el precio.',
      'Es que todavía no te has dado permiso para recibir.',
    ],
  },
  {
    lineas: [
      'Cada acción es un voto a quién estás siendo.',
      'No hace falta ganar la votación hoy.',
      'Hace falta votar.',
    ],
  },
  {
    lineas: [
      'Nadie compra tu formación.',
      'Compran dejar de sentirse como se sienten hoy.',
      'Cuando entiendes eso, dejas de explicar y empiezas a acompañar.',
    ],
  },
  {
    lineas: [
      'La claridad no llega pensando, llega andando.',
      'Llevas semanas esperando a estar segura,',
      'y la seguridad es lo que aparece después, nunca antes.',
    ],
  },
  {
    lineas: [
      'Lo que a ti te parece obvio,',
      'a alguien le está cambiando el año.',
      'Lo que callas por evidente es justo lo que viniste a decir.',
    ],
  },
  {
    lineas: [
      'El miedo a que no venga nadie',
      'y las ganas de que venga mucha gente',
      'son el mismo miedo con dos caras. Publica desde el centro de los dos.',
    ],
  },
  {
    lineas: [
      'No te compara nadie tanto como tú.',
      'Te mides con el día mil de otro desde tu día diez,',
      'y encima decides que la que falla eres tú.',
    ],
  },
  {
    lineas: [
      'Una objeción no es un no.',
      'Es alguien diciéndote en voz alta lo que le da miedo.',
      'Si la esquivas por incomodidad tuya, se queda con el miedo y sin tu ayuda.',
    ],
  },
  {
    lineas: [
      'No estás construyendo un negocio.',
      'Estás construyendo la prueba de que se podía.',
      'Y esa prueba la van a necesitar muchos más que tú.',
    ],
  },
]

/** La que toca esta semana. Rota sola, da igual cuántas haya. */
export function semanalDe(fecha: Date): Semanal {
  const inicio = Date.UTC(fecha.getUTCFullYear(), 0, 1)
  const semana = Math.floor((fecha.getTime() - inicio) / (7 * 86_400_000))
  return SEMANALES[((semana % SEMANALES.length) + SEMANALES.length) % SEMANALES.length]
}
