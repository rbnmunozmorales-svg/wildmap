import { notFound } from 'next/navigation'
import { soyAdmin } from '@/lib/supabase/admin'
import { listarSalvajes, contarProgreso } from '@/features/admision/servicio'
import { Admision } from '@/features/admision/components/Admision'

/**
 * La puerta de 11.10K. Si no eres administrador, esta pantalla no
 * existe: devuelve un 404, no un "no tienes permiso". Lo segundo
 * confirma que hay algo detrás.
 */
export default async function AdmisionPage() {
  if (!(await soyAdmin())) notFound()

  const [salvajes, progreso] = await Promise.all([listarSalvajes(), contarProgreso()])

  return (
    <Admision salvajes={salvajes} progreso={Object.fromEntries(progreso)} />
  )
}
