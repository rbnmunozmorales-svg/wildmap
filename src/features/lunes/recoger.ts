import { construir, type Crudo, type Salvaje } from './estado'

/**
 * LOS DATOS DE TODOS, EN UNA PASADA.
 *
 * Va por la clave de servicio porque hay que leer las filas de
 * veintidós personas y la última entrada vive en el esquema de
 * autenticación, donde una sesión normal no llega.
 *
 * Quien NO entra aquí: Rubén, las cuentas de Anha, el auditor y la
 * cuenta de pruebas. Mandarles el correo del lunes sería mandárselo
 * a nadie, y encima ensuciaría el parte.
 */
const FUERA = ['anha', 'ana zu', 'auditor', 'ruben test', 'rubén test']

export async function recogerSalvajes(): Promise<Salvaje[]> {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/rest\/v1\/?$/, '')
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !clave) throw new Error('Faltan las claves del servidor')

  const cab = { apikey: clave, Authorization: `Bearer ${clave}` }
  const pide = async (ruta: string) => {
    const r = await fetch(`${base}/rest/v1/${ruta}`, { headers: cab, cache: 'no-store' })
    if (!r.ok) throw new Error(`${ruta}: ${r.status} ${await r.text()}`)
    return r.json()
  }

  const [cuentas, perfiles, lanzamientos, cierres, paginas, presentaciones, resultados] = await Promise.all([
    fetch(`${base}/auth/v1/admin/users?per_page=200`, { headers: cab, cache: 'no-store' }).then(r => r.json()),
    pide('profiles?select=id,full_name,email,active_launch_id'),
    pide('launches?select=id,owner_id,event_name,event_date,event_promise,whatsapp_group_url'),
    pide('cierres_modulo?select=owner_id,bloque,visto,hecho,hecho_2,sin_dudas'),
    pide('paginas_captacion?select=owner_id,publicada,legal_nombre,legal_email'),
    pide('presentaciones?select=launch_id,clave_1'),
    pide('launch_results?select=owner_id'),
  ])

  const usuarios: { id: string; email?: string; created_at: string; last_sign_in_at: string | null }[] =
    cuentas.users ?? []

  const esAdmin = (process.env.ADMIN_EMAILS ?? 'rbn.munozmorales@gmail.com')
    .split(',').map(x => x.trim().toLowerCase())

  const crudos: Crudo[] = []
  for (const p of perfiles as { id: string; full_name: string | null; email: string | null; active_launch_id: string | null }[]) {
    const nombre = (p.full_name ?? '').trim()
    const correo = (p.email ?? '').trim().toLowerCase()
    if (!nombre || !correo) continue
    if (esAdmin.includes(correo)) continue
    if (FUERA.some(f => nombre.toLowerCase().includes(f) || correo.includes(f.replace(' ', '')))) continue

    const u = usuarios.find(x => x.id === p.id)
    if (!u) continue

    const l = (lanzamientos as { id: string; owner_id: string; event_name: string | null; event_date: string | null; event_promise: string | null; whatsapp_group_url: string | null }[])
      .find(x => x.id === p.active_launch_id) ?? null
    const pag = (paginas as { owner_id: string; publicada: boolean; legal_nombre: string | null; legal_email: string | null }[])
      .find(x => x.owner_id === p.id) ?? null

    // El mismo cómputo que usa el camino: un módulo está cerrado
    // cuando están sus tres casillas. Si aquí contara distinto, el
    // correo diría una cosa y la pantalla otra.
    const superados = (cierres as { owner_id: string; visto: boolean; hecho: boolean; sin_dudas: boolean }[])
      .filter(c => c.owner_id === p.id && c.visto && c.hecho && c.sin_dudas).length

    crudos.push({
      id: p.id,
      nombre,
      correo,
      ultimaEntrada: u.last_sign_in_at,
      creada: u.created_at,
      superados,
      eventoNombre: l?.event_name ?? null,
      eventoFecha: l?.event_date ?? null,
      whatsapp: l?.whatsapp_group_url ?? null,
      promesa: l?.event_promise ?? null,
      tienePagina: !!pag,
      paginaPublicada: !!pag?.publicada,
      legalCompleto: !!pag?.legal_nombre?.trim() && !!pag?.legal_email?.trim(),
      tieneResultados: (resultados as { owner_id: string }[]).some(r => r.owner_id === p.id),
    })
  }

  return construir(crudos)
}
