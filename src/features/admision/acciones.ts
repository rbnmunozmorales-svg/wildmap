'use server'

import { revalidatePath } from 'next/cache'
import { soyAdmin } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { normalizarPrograma, PROGRAMA_POR_DEFECTO, type Programa } from '@/features/intensivo/programa'
import { sendViaResend } from '@/features/email/services/emailSender'
import { darAltaIntensivo } from '@/features/whop/alta'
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
export async function admitir(nombre: string, email: string, programaPedido?: string) {
  if (!(await soyAdmin())) return { ok: false, error: 'Solo un administrador admite' }
  // 11.10K si no se dice otra cosa: así la admisión de siempre sale igual.
  const programa: Programa = normalizarPrograma(programaPedido) ?? PROGRAMA_POR_DEFECTO
  const intensivo = programa === 'intensivo'

  const limpio = email.trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(limpio)) {
    return { ok: false, error: 'Ese correo no tiene buena pinta' }
  }
  if (!nombre.trim()) return { ok: false, error: 'Falta su nombre' }

  // EL INTENSIVO, PAGADO POR TRANSFERENCIA: exactamente el mismo camino
  // que una compra en Whop (cuenta, perfil, ficha y el MISMO correo de
  // bienvenida con la academia y el grupo de WhatsApp). Si ya tenía cuenta
  // (p. ej. es de 11.10K) no falla: la encuentra y le suma el Intensivo.
  if (intensivo) {
    const hoy = new Date().toISOString()
    const r = await darAltaIntensivo({
      pago: `transferencia ${hoy.slice(0, 10)}`,
      email: limpio,
      nombre: nombre.trim(),
      importe: null,
      moneda: null,
      fecha: hoy,
      origen: 'transferencia',
    })
    if (!r.ok) return { ok: false, error: r.revisar ? `Revísalo a mano: ${r.error}` : r.error }
    revalidatePath('/admision')
    if (!r.correo) {
      return {
        ok: false,
        error: 'Ya tenía la bienvenida del Intensivo enviada antes. No se ha vuelto a mandar; si la necesita, usa "volver a enviar la llave".',
      }
    }
    return { ok: true }
  }

  // Estas dos solo hacen falta para prepararle el camino; la llave y su
  // correo salen de `llave.ts`.
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return { ok: false, error: 'Faltan las claves del servidor' }

  // La invitación crea la cuenta si no existe. Si ya existe, Supabase
  // responde con error y aquí se traduce a algo que se entiende, en vez
  // de dejar el botón girando.
  const llave = await generarLlave('invite', limpio, nombre.trim(), { programa })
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
    // El camino de 11.10K solo a quien es de 11.10K: el Intensivo vive
    // en su academia y no necesita lanzamiento.
    // Primero su perfil: hoy nada lo crea al nacer la cuenta (no hay
    // disparador en auth.users) y sin él lo de abajo no se guarda.
    await asegurarPerfil(llave.id, limpio, nombre.trim(), programa, base, clave)
    if (!intensivo) await prepararSuCamino(llave.id, nombre.trim(), base, clave)
    await fijarPrograma(llave.id, programa, base, clave)
    await asegurarFicha(llave.id, nombre.trim(), limpio, programa)
  } else {
    console.error('[admision] la invitación no devolvió identificador')
  }

  const envio = await sendViaResend({
    to: limpio,
    subject: intensivo
      ? 'Tu plaza en el Intensivo Salvaje está confirmada'
      : 'Tu plaza en 11.10K está confirmada',
    html: correoDeAdmision(nombre.trim(), llave.enlace, false, { programa }),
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
 * SU PERFIL, AL NACER.
 *
 * `handle_new_user` existe en la base de datos pero ningún disparador lo
 * llama (comprobado el 20 dic 2026): una cuenta recién invitada nace sin
 * fila en `profiles`. Sin ella, `prepararSuCamino` y `fijarPrograma`
 * actualizan cero filas y la persona se queda dando vueltas en la
 * bienvenida. Aquí se crea, sin pisar uno que ya exista.
 *
 * Si la columna `programa` aún no existe (migración sin aplicar), se
 * reintenta sin ella: el programa se deduce entonces de su ficha.
 */
async function asegurarPerfil(
  usuario: string,
  email: string,
  nombre: string,
  programa: Programa,
  base: string,
  clave: string,
) {
  const crear = (fila: Record<string, unknown>) =>
    fetch(`${base}/rest/v1/profiles`, {
      method: 'POST',
      headers: {
        apikey: clave,
        Authorization: `Bearer ${clave}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates,return=minimal',
      },
      body: JSON.stringify(fila),
    })
  try {
    const fila = { id: usuario, email, full_name: nombre }
    let r = await crear({ ...fila, programa })
    if (r.status === 400) r = await crear(fila)
    if (!r.ok) console.error(`[admision] perfil sin crear: ${r.status} ${await r.text()}`)
  } catch (e) {
    console.error('[admision] perfil sin crear', e)
  }
}

/**
 * SU PROGRAMA, EN SU PERFIL.
 *
 * La base de datos ya lo copia de la invitación al nacer la cuenta; esto
 * es el cinturón con los tirantes. Si la columna aún no existe (la
 * migración no está aplicada) falla en silencio: el cierre de acceso lo
 * deduce entonces de su ficha.
 */
async function fijarPrograma(usuario: string, programa: Programa, base: string, clave: string) {
  try {
    const r = await fetch(`${base}/rest/v1/profiles?id=eq.${usuario}`, {
      method: 'PATCH',
      headers: { apikey: clave, Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ programa }),
    })
    if (!r.ok) console.warn(`[admision] programa sin guardar en el perfil: ${r.status}`)
  } catch (e) {
    console.warn('[admision] programa sin guardar en el perfil', e)
  }
}

/**
 * SU FICHA EN «TUS CLIENTES», SI NO LA TIENE.
 *
 * Desde el cierre de acceso solo entra quien tiene ficha. Quien se
 * admite desde el panel de Admisión (sin pasar por «Tus clientes») se
 * quedaría fuera; por eso aquí se le crea, a nombre de quien admite y
 * ya atada a su cuenta. Si ya existía, no se toca.
 */
async function asegurarFicha(usuario: string, nombre: string, email: string, programa: Programa) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return
    const { data: hay } = await supabase
      .from('clientes')
      .select('id')
      .eq('owner_id', user.id)
      .ilike('email', email)
      .maybeSingle()
    if (hay) return
    const { error } = await supabase.from('clientes').insert({
      owner_id: user.id,
      nombre,
      email,
      producto: programa === 'intensivo' ? 'Intensivo Salvaje' : programa === '11.100k' ? '11.100K' : '11.10K',
      estado: 'admitido',
      usuario_id: usuario,
    })
    if (error) console.error(`[admision] no se pudo crear su ficha: ${error.message}`)
  } catch (e) {
    console.error('[admision] no se pudo crear su ficha', e)
  }
}

/**
 * VOLVER A MANDAR LA LLAVE.
 *
 * Para quien no encuentra el correo o lo dejó caducar. No crea nada
 * nuevo: es la misma cuenta y el mismo sitio donde elige contraseña.
 */
export async function reenviarLlave(nombre: string, email: string, producto?: string | null) {
  if (!(await soyAdmin())) return { ok: false, error: 'Solo un administrador' }

  // Al cliente del Intensivo, su correo del Intensivo (no el de 11.10K).
  const intensivo = /intensivo/i.test(producto ?? '')
  const llave = await mandarLlave(
    'recovery',
    email,
    nombre || 'Salvaje',
    intensivo ? 'Tu acceso al Intensivo Salvaje' : 'Tu acceso a WildMap',
    { programa: intensivo ? 'intensivo' : undefined },
  )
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
