/**
 * EL CORREO DE BIENVENIDA DE QUIEN COMPRA EL INTENSIVO EN WHOP.
 *
 * Sale solo, una vez por persona, en cuanto Whop avisa del pago. Breve:
 * ya estás dentro, este es tu botón. Misma piel que el de admisión
 * (estilos en línea: los gestores de correo tiran las hojas de estilo).
 *
 * El nombre llega de Whop, escrito por el comprador: se escapa siempre.
 */
export const ASUNTO_BIENVENIDA = 'Ya estás dentro del Intensivo Salvaje'

const escapar = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function correoBienvenidaCompra(nombre: string, enlace: string) {
  const saludo = escapar(nombre.trim().split(/\s+/)[0] ?? '')
  const titulo = saludo ? `${saludo}, ya estás dentro` : 'Ya estás dentro'
  const texto = 'font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;color:#4a5553;'

  return `<!doctype html>
<html lang="es"><body style="margin:0;padding:0;background:#f4f2ee;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2ee;padding:40px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e2da;border-radius:6px;">
  <tr><td style="height:3px;background:linear-gradient(90deg,#7A5410,#C9A55B 30%,#F2DCA6 50%,#C9A55B 70%,#7A5410);font-size:0;line-height:0;">&nbsp;</td></tr>
  <tr><td style="padding:44px 44px 40px;">

    <p style="margin:0 0 26px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2.6px;text-transform:uppercase;color:#8A6A22;">
      Intensivo Salvaje
    </p>

    <h1 style="margin:0 0 24px;font-family:Georgia,'Times New Roman',serif;font-size:29px;line-height:1.2;font-weight:normal;color:#14201f;">
      ${titulo}
    </h1>

    <p style="margin:0 0 8px;${texto}">
      Tu compra está confirmada y tu acceso al Intensivo Salvaje ya está listo.
    </p>
    <p style="margin:0 0 32px;${texto}">
      Pulsa el botón y entras directo, sin contraseña. Lo primero que verás es tu vídeo de bienvenida.
    </p>

    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="border-radius:6px;background:#1c3b3a;">
        <a href="${enlace}" style="display:inline-block;padding:15px 34px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:6px;">
          Entrar en el Intensivo
        </a>
      </td>
    </tr></table>

    <p style="margin:30px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;line-height:1.6;color:#8d9694;">
      El botón sirve una sola vez. Las siguientes veces entra en
      <a href="https://wildmap.es/acceso" style="color:#8A6A22;">wildmap.es/acceso</a>
      con este mismo correo.
    </p>

    <p style="margin:34px 0 0;padding-top:22px;border-top:1px solid #e5e2da;font-family:Arial,Helvetica,sans-serif;font-size:13.5px;line-height:1.7;color:#4a5553;">
      Con Ofensivo Amor<br>
      <strong>Ruben SALVAJE</strong>
    </p>

  </td></tr>
</table>
</td></tr></table>
</body></html>`
}
