import type { Salvaje } from './estado'
import { semanalDe, TITULO_SEMANAL } from './semanal'

/**
 * EL CORREO DE CADA LUNES.
 *
 * Escrito por frases, no por párrafos. Un párrafo de cinco líneas en
 * el móvil es un muro y se salta entero. Una frase por renglón se lee
 * entera sin querer.
 *
 * Y no dice "7 de 11", que no significa nada. Dice siete semanas
 * aguantando, que es lo que de verdad ha hecho.
 */

const SITIO = 'https://wildmap.es'
const F = `font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;`

const esc = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Cada frase en su renglón, con el aire justo entre ellas. */
function frases(lineas: string[], color = '#3A352E', tam = '16px'): string {
  return lineas
    .map(
      (l) =>
        `<p style="${F}margin:0 0 4px;font-size:${tam};line-height:1.65;color:${color};">${
          l ? esc(l) : '&nbsp;'
        }</p>`,
    )
    .join('')
}

/**
 * LO QUE SE LEE ANTES DEL GESTO.
 *
 * ⛔ ESTO NO PIDE NADA. Es la regla de la que cuelga todo lo demás.
 *
 * La primera versión decía "estamos esperando a que entres" y
 * "todavía no lo has abierto". Eso habla desde la necesidad: pone al
 * que lee en deuda y al que firma en falta, y es justo lo contrario
 * del Decreto. Quien se siente en deuda no entra, se esconde.
 *
 * Ahora habla desde la no necesidad. El primer escalón "no espera a
 * nadie". El evento no es para "demostrar nada". Los módulos cerrados
 * no son marcas en una lista, son veces que eligió seguir. Se le
 * recuerda quién es, no lo que debe.
 *
 * Sin ablandarse. Ofensivo Amor sigue siendo decir lo que hay que
 * oír: a quien lleva cero se le dice que lleva cero. Lo que cambia es
 * desde dónde se le dice.
 *
 * El orden importa. Quien no ha entrado nunca no tiene evento ni
 * escalones de los que hablar. Y quien tiene un evento encima manda
 * sobre todo lo demás, aunque lleve seis módulos: lo que aprieta es
 * el calendario, no el temario.
 */
function entrada(s: Salvaje): string[] {
  const hola = `Buenos días ${s.nombre},`

  // 1 · Nunca ha entrado.
  if (s.ausente === null) {
    return [
      hola,
      '',
      `Hace ${s.antiguedad} días decidiste algo.`,
      'Esa decisión sigue viva, aunque todavía no la hayas mirado.',
      '',
      'No hace falta que estés preparada,',
      'ni que sea el momento perfecto,',
      'solo que des el primer paso:',
    ]
  }

  // 2 · Su evento ya pasó. Lo ha hecho, y el correo tiene que saberlo.
  const pasado = s.evento?.dias
  if (pasado != null && pasado < 0 && pasado >= -90 && s.gesto.ruta === '/post-lanzamiento') {
    const hace = -pasado
    return [
      hola,
      '',
      'Ya lo has hecho.',
      `Hace ${hace} ${hace === 1 ? 'día' : 'días'} te pusiste delante de los tuyos y diste tu evento.`,
      '',
      'Eso ya no se puede deshacer,',
      'y no hay nadie que pueda quitártelo.',
      '',
      'Lo que queda no es trabajo, es memoria:',
    ]
  }

  // 3 · Tiene un evento encima. Manda el calendario.
  const d = s.evento?.dias
  if (d != null && d >= 0 && d <= 30) {
    return [
      hola,
      '',
      `En ${d} días te pones delante de los tuyos.`,
      'No a demostrar nada,',
      'a devolver lo que llevas años preparando sin saberlo.',
      '',
      'Esta semana no tienes que hacerlo todo,',
      'solo tienes que centrarte en una sola cosa:',
    ]
  }

  // 3 · Ha entrado pero no ha cerrado nada.
  if (s.superados === 0) {
    return [
      hola,
      '',
      `Llevas ${s.antiguedad} días dentro de Wild Map.`,
      'El primer escalón sigue ahí, intacto, y no espera a nadie.',
      '',
      'Lo que te trajo hasta aquí no se ha apagado,',
      'solo está debajo del ruido.',
      '',
      'Hoy no has de hacerlo todo,',
      'solo has de volver a ponerlo delante:',
    ]
  }

  // 4 · Va avanzando.
  const n = s.superados
  const semanas = n === 1 ? '1 semana' : `${n} semanas`
  const veces = n === 1 ? 'una vez que elegiste' : `${n} veces que elegiste`
  return [
    hola,
    '',
    `${semanas} de 11.`,
    `No son ${n === 1 ? 'un módulo marcado' : `${n} módulos marcados`}, son ${veces} seguir`,
    'cuando era más fácil no hacerlo.',
    '',
    'Esta semana no tienes que hacerlo todo,',
    'solo tienes que subir tu siguiente escalón:',
  ]
}

export function asuntoSalvaje(s: Salvaje): string {
  if (s.ausente === null) return `${s.nombre}, tu sitio sigue ahí`
  if (s.gesto.ruta === '/post-lanzamiento') return `${s.nombre}, ya lo has hecho`
  if (s.evento?.dias != null && s.evento.dias >= 0 && s.evento.dias <= 21) {
    return `${s.nombre}, quedan ${s.evento.dias} días para tu evento`
  }
  if (s.superados === 0) return `${s.nombre}, el primer escalón`
  return `${s.nombre}, tu semana ${s.superados + 1}`
}

export function correoSalvaje(s: Salvaje, hoy = new Date()): string {
  const sem = semanalDe(hoy)
  const enlace = `${SITIO}${s.gesto.ruta}`

  return `<!doctype html>
<html lang="es"><body style="margin:0;padding:0;background:#F7F3ED;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F3ED;">
<tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"
       style="max-width:540px;background:#FDFAF7;border:1px solid #E8E1D7;border-radius:16px;">

  <tr><td style="padding:38px 38px 0;">
    ${frases(entrada(s))}
  </td></tr>

  <tr><td style="padding:24px 38px 0;">
    <p style="${F}margin:0;font-size:21px;line-height:1.35;font-weight:600;color:#244B4B;">
      ${esc(s.gesto.que)}
    </p>
    <p style="${F}margin:9px 0 0;font-size:15px;line-height:1.7;color:#8A8378;">
      ${esc(s.gesto.porque)}
    </p>
  </td></tr>

  <tr><td style="padding:26px 38px 0;">
    <p style="${F}margin:0 0 12px;font-size:15px;line-height:1.65;color:#3A352E;">
      Click aquí para continuar:
    </p>
    <a href="${enlace}" style="${F}display:inline-block;background:#244B4B;color:#FFFFFF;
       text-decoration:none;padding:14px 32px;border-radius:10px;font-size:15px;font-weight:600;">
      Hacerlo ahora
    </a>
  </td></tr>

  <!-- LO QUE CAMBIA CADA SEMANA.
       Sin esto el correo es un recordatorio, y los recordatorios se
       dejan de abrir. Esto es lo que hace que merezca la pena. -->
  <tr><td style="padding:34px 38px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td style="border-top:1px solid #EDE7DE;padding-top:26px;">
        <p style="${F}margin:0 0 12px;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#A67A2C;font-weight:600;">
          ${esc(TITULO_SEMANAL)}
        </p>
        ${frases(sem.lineas, '#5C564D', '15px')}
      </td></tr>
    </table>
  </td></tr>

  <tr><td style="padding:32px 38px 38px;">
    ${frases(['Con Ofensivo Amor'], '#3A352E', '15px')}
    <p style="${F}margin:0;font-size:15px;line-height:1.65;color:#1A1A1C;font-weight:600;">
      Rubén Salvaje
    </p>
  </td></tr>

</table>
<p style="${F}margin:20px 0 0;font-size:11px;color:#A8A196;">
  Te llega cada lunes porque estás dentro de 11.10K.
</p>
</td></tr></table>
</body></html>`
}
