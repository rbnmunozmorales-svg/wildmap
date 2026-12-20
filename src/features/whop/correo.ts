/**
 * EL CORREO DE BIENVENIDA DE QUIEN COMPRA EL INTENSIVO EN WHOP.
 *
 * El texto es de Rubén, palabra por palabra (20 dic 2026). Sale solo, una
 * vez por persona, en cuanto Whop avisa del pago. Misma piel que el de
 * admisión (estilos en línea: los gestores de correo tiran las hojas de
 * estilo). Los 1️⃣ 2️⃣ son emojis de verdad: Gmail y Apple Mail los pintan
 * en color; el `charset` utf-8 evita que salgan como símbolos raros.
 */
export const ASUNTO_BIENVENIDA = 'Ya estás dentro del Intensivo Salvaje'

export const GRUPO_WHATSAPP_INTENSIVO = 'https://chat.whatsapp.com/J0UCEIdpKHkJpHYZCeZ2fS?mode=gi_t'
const WEB_OFICIAL = 'https://www.emprendimientosalvaje.com'

const escapar = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const texto = 'font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;color:#4a5553;'

function boton(enlace: string, etiqueta: string, fondo: string, color: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="border-radius:6px;background:${fondo};">
        <a href="${escapar(enlace)}" target="_blank" rel="noopener" style="display:inline-block;padding:15px 34px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;color:${color};text-decoration:none;border-radius:6px;">
          ${etiqueta}
        </a>
      </td>
    </tr></table>`
}

export function correoBienvenidaCompra(enlace: string) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f2ee;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2ee;padding:40px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e2da;border-radius:6px;">
  <tr><td style="height:3px;background:linear-gradient(90deg,#7A5410,#C9A55B 30%,#F2DCA6 50%,#C9A55B 70%,#7A5410);font-size:0;line-height:0;">&nbsp;</td></tr>
  <tr><td style="padding:44px 44px 40px;">

    <p style="margin:0 0 26px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2.6px;text-transform:uppercase;color:#8A6A22;">
      Intensivo Salvaje
    </p>

    <h1 style="margin:0 0 24px;font-family:Georgia,'Times New Roman',serif;font-size:29px;line-height:1.25;font-weight:normal;color:#14201f;">
      Enhorabuena, ya estás dentro del Intensivo SALVAJE.
    </h1>

    <p style="margin:0 0 28px;${texto}">
      Tu compra está confirmada y tu acceso al Intensivo Salvaje ya está listo.
    </p>

    <p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:1.6px;text-transform:uppercase;color:#8A6A22;">
      Dos cosas importantes:
    </p>
    <p style="margin:0 0 6px;${texto}">1️⃣&nbsp; Accede a la Academia</p>
    <p style="margin:0 0 30px;${texto}">2️⃣&nbsp; Accede al Grupo de Whatsapp</p>

    <p style="margin:0 0 8px;${texto}">
      Pulsa el botón y podrás acceder a la plataforma que cambiará todo tu 2027.
    </p>
    <p style="margin:0 0 28px;${texto}">
      El video de bienvenida te está esperando con un Gran Mensaje.
    </p>

    ${boton(enlace, 'Entrar en el Intensivo', '#1c3b3a', '#ffffff')}

    <p style="margin:26px 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.65;color:#6f7977;">
      El botón sirve una sola vez.
    </p>
    <p style="margin:0 0 28px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.65;color:#6f7977;">
      La próxima vez que quieras acceder a la academia podrás hacerlo desde la página oficial de
      <a href="${WEB_OFICIAL}" target="_blank" rel="noopener" style="color:#8A6A22;">www.emprendimientosalvaje.com</a>
      o desde el enlace que tendrás en la descripción del grupo de Whatsapp del Intensivo.
    </p>

    ${boton(GRUPO_WHATSAPP_INTENSIVO, 'Entrar al Grupo de WhatsApp', '#25D366', '#0b3d1f')}

    <p style="margin:38px 0 0;padding-top:24px;border-top:1px solid #e5e2da;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#4a5553;">
      <strong>Con Ofensivo Amor</strong>
    </p>
    <p style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.5;color:#14201f;">
      <em>Rubén SALVAJE</em>
    </p>

  </td></tr>
</table>
</td></tr></table>
</body></html>`
}
