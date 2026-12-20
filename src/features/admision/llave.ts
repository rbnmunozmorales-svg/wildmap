import { sendViaResend } from '@/features/email/services/emailSender'
import { correoDeAdmision } from './correo'

/**
 * LA LLAVE DE ENTRADA, EN UN SOLO SITIO.
 *
 * Tres pantallas mandan la misma cosa: la admisión de un cliente nuevo,
 * el reenvío cuando se le caduca, y el "he olvidado mi contraseña". Las
 * tres tienen que generar el mismo tipo de enlace y mandarlo por el
 * mismo camino, o pasa lo que pasaba: cada una iba por su lado y una de
 * ellas, la de la contraseña olvidada, salía por el correo de Supabase,
 * que en este proyecto está enganchado a OTRO dominio que no es
 * WildMap. El cliente recibía un correo que no parecía de Rubén, o no
 * lo recibía.
 *
 * El enlace apunta a `/entrar`, que canjea el vale en el servidor. NO
 * usamos el `action_link` que devuelve Supabase: ese rebota con los
 * tokens detrás de una almohadilla y los navegadores de dentro de
 * WhatsApp o del correo se la comen.
 *
 * Este fichero no lleva 'use server' a propósito: lo llaman acciones de
 * servidor, y de un fichero con esa directiva solo pueden salir
 * funciones asíncronas exportadas.
 */

export type TipoLlave = 'invite' | 'recovery' | 'magiclink'

export interface OpcionesLlave {
  /** El programa de la cuenta nueva (solo invitación): lo copia la base de datos a su perfil. */
  programa?: 'intensivo' | '11.10k' | '11.100k'
  /** Enlace directo (magiclink): a dónde va al entrar. */
  next?: string
}

interface Llave {
  ok: boolean
  /** El enlace listo para meter en el correo. */
  enlace?: string
  /** El identificador de la persona, cuando la llave la crea. */
  id?: string
  error?: string
  /** La cuenta no existe. Quien pide la llave desde fuera NO debe saberlo. */
  noExiste?: boolean
}

/**
 * EL DOMINIO DE WILDMAP, ESCRITO A MANO Y A PROPÓSITO.
 *
 * NO sale de `NEXT_PUBLIC_SITE_URL`. Esa variable venía heredada del
 * SaaS del que nació este, y en producción valía `wildslaunch.com`: los
 * correos de acceso salieron con enlaces a OTRO dominio, y quien los
 * pulsaba se encontraba un 404. Un enlace que va dentro de un correo a
 * un cliente no puede depender de una variable de entorno que alguien
 * puede cambiar sin enterarse de lo que rompe.
 *
 * Si algún día hay un dominio nuevo, se cambia aquí, en un sitio, y se
 * ve en el historial de cambios.
 */
const SITIO = 'https://wildmap.es'

export async function generarLlave(
  tipo: TipoLlave,
  email: string,
  nombre?: string,
  opciones: OpcionesLlave = {},
): Promise<Llave> {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return { ok: false, error: 'Faltan las claves del servidor' }

  const r = await fetch(`${base}/auth/v1/admin/generate_link`, {
    method: 'POST',
    headers: {
      apikey: clave,
      Authorization: `Bearer ${clave}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: tipo,
      email: email.trim().toLowerCase(),
      ...(nombre || opciones.programa
        ? {
            data: {
              ...(nombre ? { full_name: nombre.trim() } : {}),
              ...(opciones.programa ? { programa: opciones.programa } : {}),
            },
          }
        : {}),
      // Supabase lo exige aunque nosotros no usemos su `action_link`.
      redirect_to: `${SITIO}/update-password`,
    }),
  })

  const cuerpo = (await r.json()) as {
    hashed_token?: string
    msg?: string
    error_code?: string
    id?: string
    user?: { id?: string }
  }

  if (!r.ok || !cuerpo.hashed_token) {
    const noExiste = /user not found|not found/i.test(cuerpo.msg ?? '')
    return { ok: false, error: cuerpo.msg ?? 'No se pudo generar la llave', noExiste }
  }

  return {
    ok: true,
    id: cuerpo.id ?? cuerpo.user?.id,
    enlace:
      `${SITIO}/entrar?token_hash=${encodeURIComponent(cuerpo.hashed_token)}&type=${tipo}` +
      (opciones.next ? `&next=${encodeURIComponent(opciones.next)}` : ''),
  }
}

/** Genera la llave y la manda por correo, desde el dominio de Rubén. */
export async function mandarLlave(
  tipo: TipoLlave,
  email: string,
  nombre: string,
  asunto: string,
  opciones: OpcionesLlave = {},
): Promise<Llave> {
  // el programa solo viaja a la cuenta al invitarla; en el resto es para el correo
  const llave = await generarLlave(tipo, email, tipo === 'invite' ? nombre : undefined, {
    next: opciones.next,
    ...(tipo === 'invite' ? { programa: opciones.programa } : {}),
  })
  if (!llave.ok || !llave.enlace) return llave

  const envio = await sendViaResend({
    to: email.trim().toLowerCase(),
    subject: asunto,
    html: correoDeAdmision(nombre || 'Salvaje', llave.enlace, tipo !== 'invite', {
      programa: opciones.programa,
      directo: tipo === 'magiclink',
    }),
  })
  if (!envio.success) {
    return { ok: false, error: envio.error ?? 'La llave se generó pero el correo no salió' }
  }
  return llave
}
