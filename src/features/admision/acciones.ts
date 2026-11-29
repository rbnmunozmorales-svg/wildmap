'use server'

import { revalidatePath } from 'next/cache'
import { soyAdmin } from '@/lib/supabase/admin'
import { sendViaResend } from '@/features/email/services/emailSender'
import { correoDeAdmision } from './correo'
import { generarLlave, mandarLlave } from './llave'

/**
 * ADMITIR A UN SALVAJE.
 *
 * Crea su cuenta con la clave de servicio y le manda SU llave: un
 * enlace de un solo uso con el que elige contraseña y entra.
 *
 * No usamos el correo de invitación que manda Supabase por su cuenta.
 * Ese dice "You have been invited" en inglés y con su plantilla. Este
 * lo escribe Rubén, sale de su dominio y dice lo que tiene que decir.
 */
export async function admitir(nombre: string, email: string) {
  if (!(await soyAdmin())) return { ok: false, error: 'Solo un administrador admite' }

  const limpio = email.trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(limpio)) {
    return { ok: false, error: 'Ese correo no tiene buena pinta' }
  }
  if (!nombre.trim()) return { ok: false, error: 'Falta su nombre' }

  // Estas dos solo hacen falta para prepararle el camino; la llave y su
  // correo salen de `llave.ts`.
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return { ok: false, error: 'Faltan las claves del servidor' }

  // La invitación crea la cuenta si no existe. Si ya existe, Supabase
  // responde con error y aquí se traduce a algo que se entiende, en vez
  // de dejar el botón girando.
  const llave = await generarLlave('invite', limpio, nombre.trim())
  if (!llave.ok || !llave.enlace) {
    const yaEsta = /already been registered|already exists/i.test(llave.error ?? '')
    return {
      ok: false,
      error: yaEsta
        ? 'Esa persona ya tiene cuenta. Usa "volver a enviar la llave".'
        : llave.error ?? 'No se pudo crear la cuenta',
    }
  }

  // SU CAMINO EXISTE ANTES DE QUE ENTRE.
  //
  // Sin lanzamiento, la primera pantalla que ve no es la bienvenida:
  // es el asistente heredado que le pregunta si es Soñador o Experto.
  // Se lo creamos aquí para que eso no pase nunca.
  if (llave.id) {
    await prepararSuCamino(llave.id, nombre.trim(), base, clave)
  } else {
    console.error('[admision] la invitación no devolvió identificador')
  }

  const envio = await sendViaResend({
    to: limpio,
    subject: 'Tu plaza en 11.10K está confirmada',
    html: correoDeAdmision(nombre.trim(), llave.enlace),
  })
  if (!envio.success) {
    return {
      ok: false,
      error: `La cuenta se creó, pero el correo no salió: ${envio.error}. Reenvía la llave.`,
    }
  }

  revalidatePath('/admision')
  return { ok: true }
}

/**
 * VOLVER A MANDAR LA LLAVE.
 *
 * Para quien no encuentra el correo o lo dejó caducar. No crea nada
 * nuevo: es la misma cuenta y el mismo sitio donde elige contraseña.
 */
export async function reenviarLlave(nombre: string, email: string) {
  if (!(await soyAdmin())) return { ok: false, error: 'Solo un administrador' }

  const llave = await mandarLlave('recovery', email, nombre || 'Salvaje', 'Tu acceso a WildMap')
  if (!llave.ok) return { ok: false, error: llave.error ?? 'No se pudo generar la llave' }

  revalidatePath('/admision')
  return { ok: true }
}

/**
 * El lanzamiento del recién admitido, y su ficha apuntando a él.
 *
 * Va con la clave de servicio porque el dueño de esas filas es él, no
 * quien está admitiendo. Si algo falla aquí NO se corta la admisión:
 * la persona ya tiene cuenta y su llave sale igual. Se avisa en el log
 * y se arregla desde el panel, que es mejor que dejarla sin acceso por
 * una fila que se puede crear después.
 */
async function prepararSuCamino(
  usuario: string,
  nombre: string,
  base: string,
  clave: string,
) {
  const cabeceras = {
    apikey: clave,
    Authorization: `Bearer ${clave}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  }

  try {
    const r = await fetch(`${base}/rest/v1/launches`, {
      method: 'POST',
      headers: cabeceras,
      body: JSON.stringify({
        owner_id: usuario,
        name: 'Mi primer lanzamiento',
        profile_type: 'lanzador',
        status: 'DRAFT',
      }),
    })
    const filas = (await r.json()) as { id?: string }[] | { message?: string }
    const lanzamiento = Array.isArray(filas) ? filas[0]?.id : undefined
    if (!lanzamiento) {
      console.error('[admision] no se pudo crear su lanzamiento', filas)
      return
    }

    /**
     * SUS FILAS VACÍAS, DESDE EL MINUTO CERO.
     *
     * Sin esto, la oferta y el avatar de un cliente nuevo no existían
     * como fila hasta que alguien usaba la generación con IA. Y quien
     * empezaba escribiendo a mano escribía al vacío: el guardado hacía
     * un `update` sobre una fila que no estaba, que afecta a cero filas
     * y NO da error. Una clienta rellenó los once pasos, refrescó y lo
     * perdió todo.
     *
     * El guardado ya es un upsert y no puede volver a pasar. Esto es la
     * segunda cerradura: con la fila creada, cualquier escritura futura
     * tiene dónde caer, venga de donde venga.
     */
    for (const tabla of ['ofertas', 'avatars', 'brand_identity']) {
      await fetch(`${base}/rest/v1/${tabla}`, {
        method: 'POST',
        headers: { ...cabeceras, Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify({ launch_id: lanzamiento }),
      }).catch(() => {})
    }

    /**
     * Y SU FICHA, que cuelga de la persona y no del lanzamiento.
     *
     * De ella cuelgan su avance en el camino, su misión y su cerebro de
     * marca. Sin ficha, el avance no se guardaba y añadir una
     * experiencia al Sistema de Contenido fallaba por la llave foránea.
     *
     * `visible: false` a propósito: aparece en Los Salvajes cuando ELLA
     * la rellena, no antes. Una ficha vacía en el listado no presenta a
     * nadie.
     */
    await fetch(`${base}/rest/v1/fichas_salvajes`, {
      method: 'POST',
      headers: { ...cabeceras, Prefer: 'resolution=ignore-duplicates' },
      body: JSON.stringify({ id: usuario, nombre: nombre.trim(), visible: false }),
    }).catch(() => {})

    // `onboarded_at` cierra la puerta del asistente viejo. `plan` le
    // da el acceso completo, que es lo que ha comprado.
    await fetch(`${base}/rest/v1/profiles?id=eq.${usuario}`, {
      method: 'PATCH',
      headers: cabeceras,
      body: JSON.stringify({
        full_name: nombre,
        active_launch_id: lanzamiento,
        onboarded_at: new Date().toISOString(),
        plan: 'professional',
      }),
    })
  } catch (e) {
    console.error(`[admision] fallo preparando su camino: ${String(e)}`)
  }
}
