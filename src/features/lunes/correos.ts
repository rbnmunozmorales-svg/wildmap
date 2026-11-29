import type { Salvaje } from './estado'

/**
 * LOS DOS CORREOS DEL LUNES.
 *
 * El del salvaje: una frase, un gesto, un botón. Nada más. Un correo
 * con cinco tareas no se hace ninguna, y uno con gráficas se lee como
 * un informe del banco.
 *
 * El de Rubén: solo quien necesita que le toquen. Si un lunes no hay
 * nadie en riesgo, el correo lo dice en una línea y se acaba. Un
 * parte donde siempre salen los veintidós deja de mirarse a la
 * tercera semana.
 */

const SITIO = 'https://wildmap.es'

const BASE = `font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;`

function esc(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** ─────────────────────────  EL DE RUBÉN  ───────────────────────── */

export function asuntoRuben(todos: Salvaje[]): string {
  const n = todos.filter((s) => s.alerta).length
  if (n === 0) return 'El lunes: nadie se está cayendo'
  return n === 1 ? 'El lunes: 1 salvaje que tocar' : `El lunes: ${n} salvajes que tocar`
}

export function correoRuben(todos: Salvaje[]): string {
  const tocar = todos
    .filter((s) => s.alerta)
    // Lo más urgente arriba: primero quien tiene un evento encima,
    // luego quien lleva más tiempo sin aparecer.
    .sort((a, b) => {
      const ea = a.evento?.dias ?? 999
      const eb = b.evento?.dias ?? 999
      if (ea !== eb && (ea <= 21 || eb <= 21)) return ea - eb
      return (b.ausente ?? 9999) - (a.ausente ?? 9999)
    })

  const vanSolos = todos.filter((s) => !s.alerta)
  const eventos = todos
    .filter((s) => s.evento?.dias != null && s.evento.dias >= 0 && s.evento.dias <= 45)
    .sort((a, b) => (a.evento!.dias ?? 0) - (b.evento!.dias ?? 0))

  const fila = (s: Salvaje) => `
    <tr><td style="padding:16px 0;border-bottom:1px solid #EDE7DE;">
      <p style="${BASE}margin:0;font-size:15px;font-weight:600;color:#1A1A1C;">
        ${esc(s.nombre)}
        <span style="font-weight:400;color:#A8A196;font-size:12px;">&nbsp;${s.superados}/11</span>
      </p>
      <p style="${BASE}margin:5px 0 0;font-size:13.5px;line-height:1.65;color:#9B3B2E;">
        ${esc(s.alerta ?? '')}
      </p>
      <p style="${BASE}margin:5px 0 0;font-size:13px;line-height:1.65;color:#8A8378;">
        Le toca: ${esc(s.gesto.que.toLowerCase())}
      </p>
    </td></tr>`

  const bloqueTocar = tocar.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tocar.map(fila).join('')}</table>`
    : `<p style="${BASE}margin:0;font-size:15px;line-height:1.7;color:#5C564D;">
         Nadie. Todos han entrado hace poco y nadie está parado. Cierra el correo.
       </p>`

  const bloqueEventos = eventos.length
    ? `<tr><td style="padding:34px 36px 0;">
         <p style="${BASE}margin:0 0 12px;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:#2F6262;font-weight:600;">
           Eventos a la vista
         </p>
         ${eventos.map((s) => `
           <p style="${BASE}margin:0 0 7px;font-size:13.5px;line-height:1.6;color:#5C564D;">
             <strong style="color:#1A1A1C;">${esc(s.nombre)}</strong>,
             ${esc(s.evento!.nombre || 'su evento')},
             en ${s.evento!.dias} días,
             <span style="color:${s.paginaPublicada ? '#2F6262' : '#9B3B2E'};">
               ${s.paginaPublicada ? 'página publicada' : 'página SIN publicar'}
             </span>
           </p>`).join('')}
       </td></tr>`
    : ''

  return `<!doctype html>
<html lang="es"><body style="margin:0;padding:0;background:#F7F3ED;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F3ED;">
<tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FDFAF7;border:1px solid #E8E1D7;border-radius:16px;">

  <tr><td style="padding:36px 36px 0;">
    <p style="${BASE}margin:0;font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:#A67A2C;font-weight:600;">
      Wild Map &middot; el parte del lunes
    </p>
    <h1 style="${BASE}margin:16px 0 0;font-size:24px;line-height:1.25;font-weight:600;color:#244B4B;">
      ${tocar.length === 0
        ? 'Nadie se está cayendo'
        : tocar.length === 1 ? '1 salvaje que tocar esta semana'
        : `${tocar.length} salvajes que tocar esta semana`}
    </h1>
    <p style="${BASE}margin:10px 0 0;font-size:13.5px;line-height:1.7;color:#8A8378;">
      ${vanSolos.length} van solos y no hacen falta. ${todos.length} dentro en total.
    </p>
  </td></tr>

  <tr><td style="padding:28px 36px 0;">${bloqueTocar}</td></tr>
  ${bloqueEventos}

  <tr><td style="padding:34px 36px 36px;">
    <a href="${SITIO}/clientes" style="${BASE}display:inline-block;background:#244B4B;color:#FFFFFF;
       text-decoration:none;padding:13px 28px;border-radius:10px;font-size:13.5px;font-weight:600;">
      Abrir Tus clientes
    </a>
  </td></tr>

</table>
</td></tr></table>
</body></html>`
}
