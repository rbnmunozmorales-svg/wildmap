import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { soyAdmin } from '@/lib/supabase/admin'
import { getLaunchCapacity } from '@/features/launch/services/launchService'
import { AsistenteLanzamiento } from '@/features/launch/components/AsistenteLanzamiento'

export const dynamic = 'force-dynamic'
// El paso 2 llama a la IA para aterrizar la promesa, y una llamada así
// pasa del corte por defecto del servidor. Sin esto, el botón devuelve un
// error sin explicación a los pocos segundos.
export const maxDuration = 60

export default async function NuevoLanzamientoPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // ⛔ Solo admin. El asistente de crear lanzamiento vive únicamente en el
  // WildMap de Rubén hasta el GO de la 2.0; ningún cliente lo ve ni aunque
  // adivine la URL. La decisión la toma la base de datos, no el navegador.
  if (!(await soyAdmin())) redirect('/')

  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', user.id)
    .single()
  if (!profile?.onboarded_at) redirect('/onboarding')

  const capacity = await getLaunchCapacity()
  if (!capacity.canCreate) redirect('/cuenta?upgrade=1')

  const planPill = `Plan ${capacity.plan.label} · ${capacity.used + 1}/${
    capacity.max === 999 ? '∞' : capacity.max
  }`

  return (
    <div className="relative">
      <span
        className="absolute right-6 top-6 z-10 rounded-full sm:right-10 sm:top-8"
        style={{
          backgroundColor: 'rgba(36, 75, 75,0.08)',
          color: '#244B4B',
          fontFamily: "'Inter', system-ui, sans-serif",
          fontSize: '11px',
          fontWeight: 700,
          letterSpacing: '0.02em',
          padding: '6px 12px',
          display: 'inline-block',
        }}
      >
        {planPill}
      </span>
      <AsistenteLanzamiento />
    </div>
  )
}
