import { miBranding } from '@/features/marca/acciones'
import { Branding } from '@/features/marca/components/Branding'

export const dynamic = 'force-dynamic'

export default async function BrandingPage() {
  return <Branding inicial={await miBranding()} />
}
