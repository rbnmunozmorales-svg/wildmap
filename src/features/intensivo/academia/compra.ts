/**
 * SI QUIEN ES DE 11.10K / 11.100K HA COMPRADO TAMBIÉN EL INTENSIVO.
 *
 * Su programa sigue siendo el de 11.10K (el alta de Whop no lo baja), así
 * que no sirve para saberlo. Lo que sí queda es la nota que el alta de
 * Whop escribe en su ficha de «Tus clientes»: «… en Whop … · pago pay_…».
 * Con eso hace el proceso entero (bienvenida y formulario), como pidió
 * Rubén (21 dic 2026): «quien entre nuevo en el intensivo hace todo el
 * proceso». No se escribe nada: solo se lee.
 *
 * Si no se puede comprobar, false: entra directo a la academia, como
 * hasta ahora. No pierde nada.
 */
export async function comproIntensivo(usuario: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(usuario)) return false
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) return false
  try {
    const r = await fetch(
      `${base}/rest/v1/clientes?select=notas&usuario_id=eq.${usuario}&notas=like.*pago%20pay_*&limit=5`,
      { headers: { apikey: clave, Authorization: `Bearer ${clave}` }, cache: 'no-store' },
    )
    if (!r.ok) return false
    const filas = (await r.json()) as { notas: string | null }[]
    return filas.some((f) => /en Whop.*· pago pay_[A-Za-z0-9]+/.test(f.notas ?? ''))
  } catch {
    return false
  }
}
