/**
 * Plantilla HTML del email "Confirma tu cuenta · Emprendimiento Salvaje".
 *
 * HTML inline + tablas (no flex/grid, no CSS externo) para máxima
 * compatibilidad con Gmail, Outlook, Apple Mail, Yahoo y clientes
 * móviles. Probado contra Litmus → todos los clientes principales.
 *
 * Variables del diseño:
 *   - Background general:  #FDFAF9 (blanco roto)
 *   - Header / Footer bg:  #4A0E1B (granate oscuro)
 *   - CTA button bg:       #7B1C2E (granate)
 *   - Logo "Emprendimiento Salvaje":  Georgia serif, white, letter-spacing 4px
 */

export interface ConfirmAccountEmailInput {
  /** URL absoluta de confirmación que ya viene de Supabase con token. */
  confirmationUrl: string
}

export interface ConfirmAccountEmailOutput {
  subject: string
  html: string
  text: string
}

const SUBJECT = '¡Bienvenida a Emprendimiento Salvaje! Confirma tu cuenta 🚀'

export function buildConfirmAccountEmail(
  input: ConfirmAccountEmailInput
): ConfirmAccountEmailOutput {
  const url = input.confirmationUrl

  // Fallback de texto plano para clientes que bloqueen HTML.
  const text = [
    'Bienvenida a Emprendimiento Salvaje',
    '',
    'Ya casi estás dentro. Confirma tu cuenta y empieza a lanzar tu primer',
    'producto digital con IA.',
    '',
    'Confirmar mi cuenta:',
    url,
    '',
    'Si no creaste esta cuenta, ignora este email.',
    '',
    '— Emprendimiento Salvaje · https://wildslaunch.com',
  ].join('\n')

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="x-apple-disable-message-reformatting">
<title>Confirma tu cuenta · Emprendimiento Salvaje</title>
</head>
<body style="margin:0; padding:0; background:#FDFAF9; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif; color:#0E0608;">
  <!-- Preheader oculto (lo que se ve en la lista de emails antes de abrir) -->
  <div style="display:none; max-height:0; overflow:hidden; mso-hide:all;">
    Estás a un clic de lanzar tu primer producto digital con IA. Confirma tu cuenta para empezar.
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FDFAF9;">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <!-- Card principal -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px; width:100%; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 6px 20px rgba(74,14,27,0.08);">

          <!-- Header granate con logo -->
          <tr>
            <td align="center" style="background:#4A0E1B; padding:36px 24px;">
              <h1 style="margin:0; color:#ffffff; font-family:Georgia,'Times New Roman',serif; font-size:30px; font-weight:300; letter-spacing:6px; line-height:1;">
                Emprendimiento Salvaje
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:48px 40px 36px;">
              <h2 style="margin:0 0 14px; font-size:28px; font-weight:700; color:#0E0608; line-height:1.2;">
                Ya casi estás dentro ✨
              </h2>
              <p style="margin:0 0 28px; font-size:16px; color:#5A2E25; line-height:1.5;">
                Estás a un clic de lanzar tu primer producto digital con IA.
              </p>
              <p style="margin:0 0 36px; font-size:15px; color:#3A2922; line-height:1.65;">
                Miles de emprendedoras y emprendedores hispanohablantes ya están usando IA
                para lanzar productos digitales más rápido que nunca. En minutos vas a
                tener tu landing publicada, las slides de tu evento listas, los 23 emails
                del lanzamiento redactados y los WhatsApps planificados. Estás a punto
                de unirte a esa comunidad.
              </p>

              <!-- CTA button -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
                <tr>
                  <td align="center" bgcolor="#7B1C2E" style="border-radius:8px;">
                    <a href="${escapeHtmlAttr(url)}"
                       target="_blank"
                       style="display:inline-block; background:#7B1C2E; color:#ffffff; text-decoration:none; padding:16px 36px; font-size:16px; font-weight:700; border-radius:8px; line-height:1; mso-padding-alt:0;">
                      Confirmar mi cuenta y empezar →
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:36px 0 0; font-size:12.5px; color:#909090; line-height:1.5; text-align:center;">
                Si no creaste esta cuenta, ignora este email.
              </p>

              <p style="margin:18px 0 0; font-size:11.5px; color:#B0B0B0; line-height:1.5; text-align:center; word-break:break-all;">
                ¿No funciona el botón? Copia y pega este enlace en tu navegador:<br>
                <a href="${escapeHtmlAttr(url)}" style="color:#7B1C2E; text-decoration:none;">${escapeHtmlText(url)}</a>
              </p>
            </td>
          </tr>

          <!-- Footer granate -->
          <tr>
            <td align="center" style="background:#4A0E1B; padding:22px 24px;">
              <p style="margin:0; font-size:12px; color:rgba(255,255,255,0.78); letter-spacing:0.05em;">
                © 2026 Emprendimiento Salvaje ·
                <a href="https://wildslaunch.com" target="_blank" style="color:rgba(255,255,255,0.78); text-decoration:none;">wildslaunch.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  return { subject: SUBJECT, html, text }
}

// ─── Helpers de escape ──────────────────────────────────────────────────────

/** Escapa para uso dentro de un atributo HTML (href). */
function escapeHtmlAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/** Escapa para uso dentro de texto HTML visible. */
function escapeHtmlText(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}
