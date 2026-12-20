/**
 * EL CORREO DE ADMISIÓN.
 *
 * El texto es de Rubén, palabra por palabra. No dice "tu cuenta está
 * lista": dice que su plaza está confirmada. Es la primera pieza del
 * programa que toca, y tiene que sonar a admisión, no a alta de
 * software.
 *
 * Va en HTML con estilos en línea: los gestores de correo tiran las
 * hojas de estilo, así que aquí no hay clases que valgan.
 */
export function correoDeAdmision(
  nombre: string,
  enlace: string,
  reenvio = false,
  opciones: { programa?: string | null; directo?: boolean } = {},
) {
  const saludo = nombre.split(' ')[0]
  // El Intensivo Salvaje lleva su propio nombre arriba y su propia frase.
  // Sin `programa`, el correo de 11.10K sale exactamente igual que antes.
  const intensivo = opciones.programa === 'intensivo'
  const programa = intensivo ? 'Intensivo Salvaje' : '11.10K'

  const pasos = [
    'Entra haciendo clic en el enlace',
    'Eliges tu contraseña',
    intensivo ? 'Mira tu vídeo de bienvenida' : 'Accede al vídeo secreto',
  ]

  const li = pasos
    .map(
      (p, i) => `
      <tr>
        <td style="padding:0 12px 12px 0;vertical-align:top;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.4;color:#8A6A22;">${i + 1}.</td>
        <td style="padding:0 0 12px;vertical-align:top;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#4a5553;">${p}</td>
      </tr>`,
    )
    .join('')

  return `<!doctype html>
<html lang="es"><body style="margin:0;padding:0;background:#f4f2ee;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2ee;padding:40px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e2da;border-radius:6px;">
  <tr><td style="height:3px;background:linear-gradient(90deg,#7A5410,#C9A55B 30%,#F2DCA6 50%,#C9A55B 70%,#7A5410);font-size:0;line-height:0;">&nbsp;</td></tr>
  <tr><td style="padding:44px 44px 40px;">

    <p style="margin:0 0 26px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2.6px;text-transform:uppercase;color:#8A6A22;">
      ${programa}
    </p>

    <h1 style="margin:0 0 24px;font-family:Georgia,'Times New Roman',serif;font-size:29px;line-height:1.2;font-weight:normal;color:#14201f;">
      ${reenvio ? `Tu acceso, ${saludo}` : `${saludo}, tu plaza está confirmada`}
    </h1>

    <p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;color:#4a5553;">
      ${opciones.directo ? 'Aquí tienes tu acceso.' : reenvio ? 'Aquí tienes de nuevo tu llave.' : `Enhorabuena, ya estás dentro ${intensivo ? 'del Intensivo Salvaje' : 'de 11.10K'}.`}
    </p>
    <p style="margin:0 0 32px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;color:#4a5553;">
      ${
        opciones.directo
          ? 'Pulsa el botón y entras, sin contraseña.'
          : reenvio
            ? 'Entras, eliges tu contraseña y sigues por donde lo dejaste.'
            : intensivo
              ? 'Aquí empiezan tus 33 días para que lo que sabes se vea, se escuche y atraiga a quien lo necesita.'
              : 'Aquí empieza tu viaje de 11 pasos para llevar tu mensaje al mundo.'
      }
    </p>

    ${
      reenvio
        ? ''
        : `<p style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:1.6px;text-transform:uppercase;color:#8d9694;">
      Pasos a seguir
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 34px;">${li}</table>`
    }

    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="border-radius:6px;background:#1c3b3a;">
        <a href="${enlace}" style="display:inline-block;padding:15px 34px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:6px;">
          ${intensivo ? 'Entrar en el Intensivo' : 'Entrar en WildMap'}
        </a>
      </td>
    </tr></table>

    <p style="margin:30px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;line-height:1.6;color:#8d9694;">
      ${
        opciones.directo
          ? 'El enlace sirve una sola vez y caduca pronto. Si se te pasa, pide otro desde la página de acceso.'
          : 'El enlace caduca en 24 horas. Si se te pasa, dímelo y te mando otro.'
      }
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
