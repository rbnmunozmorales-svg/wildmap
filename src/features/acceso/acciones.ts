'use server'

import { z } from 'zod'
import { cookies } from 'next/headers'
import { mandarLlave } from '@/features/admision/llave'
import { excepcionDe } from './excepciones'
import { patronCorreo } from './patron-correo'

/**
 * EL ENLACE DE ACCESO DE «ACCESO EXCLUSIVO PARA SALVAJES».
 *
 * Quien no tiene sesión escribe su correo y recibe un enlace que le
 * deja dentro sin contraseña, en el programa que eligió.
 *
 * ⛔ SOLO SALE si ese correo es de un cliente (tiene ficha en «Tus
 * clientes»), de un administrador o de una excepción. Así un enlace
 * nunca crea una cuenta nueva.
 *
 * Si el correo no es de nadie, se le dice (Rubén, 22 dic 2026): se le
 * ofrece la lista de espera para poder escribirle y venderle. Rubén
 * eligió esto sabiendo que así se puede comprobar si un correo es
 * cliente. Excepción: quien viene de pagar en Whop hace menos de una
 * hora (cookie wm-compra) y su aviso aún no ha llegado: a ese se le
 * pide que espere unos segundos, nunca la lista de espera.
 */
const entrada = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  destino: z.enum(['is', 'k']),
})

async function esDeAlguien(
  email: string,
): Promise<{ si: boolean; nombre: string; fallo?: boolean }> {
  if (excepcionDe(email)) return { si: true, nombre: 'Salvaje' }
  const admins = (process.env.ADMIN_EMAILS ?? 'rbn.munozmorales@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
  if (admins.includes(email)) return { si: true, nombre: 'Rubén' }

  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return { si: false, nombre: '', fallo: true }
  try {
    const r = await fetch(
      `${base}/rest/v1/clientes?select=nombre&email=ilike.${patronCorreo(email)}&limit=1`,
      { headers: { apikey: clave, Authorization: `Bearer ${clave}` }, cache: 'no-store' },
    )
    if (!r.ok) return { si: false, nombre: '', fallo: true }
    const filas = (await r.json()) as { nombre: string }[]
    return filas[0] ? { si: true, nombre: filas[0].nombre } : { si: false, nombre: '' }
  } catch {
    return { si: false, nombre: '', fallo: true }
  }
}

export async function pedirEnlaceAcceso(email: string, destino: string) {
  const datos = entrada.safeParse({ email, destino })
  if (!datos.success) return { ok: false, error: 'Ese correo no tiene buena pinta' }

  const { si, nombre, fallo } = await esDeAlguien(datos.data.email)
  // Si no hemos podido mirarlo, se dice: nada de «te lo hemos enviado» sin enviarlo.
  if (fallo) return { ok: false, error: 'No hemos podido comprobarlo ahora. Prueba en un minuto.' }
  if (si) {
    const is = datos.data.destino === 'is'
    const r = await mandarLlave(
      'magiclink',
      datos.data.email,
      nombre,
      is ? 'Tu acceso al Intensivo Salvaje' : 'Tu acceso a WildMap',
      { next: is ? '/intensivo?desde=acceso' : '/camino?entrada=acceso', programa: is ? 'intensivo' : undefined },
    )
    // Si el correo no sale, se dice: nunca «revisa tu correo» sin haberlo enviado.
    if (!r.ok) {
      console.error(`[acceso] el enlace no salió: ${r.error}`)
      return { ok: false, error: 'No hemos podido enviarte el correo. Prueba otra vez en un momento.' }
    }
    return { ok: true }
  }
  console.warn(`[acceso] enlace pedido por un correo sin ficha`)
  if ((await cookies()).get('wm-compra')) {
    return { ok: false, error: 'Tu compra está terminando de llegar. Vuelve a pulsar en unos segundos.' }
  }
  return { ok: true, sinCompra: true }
}
