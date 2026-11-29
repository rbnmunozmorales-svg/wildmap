import { ImageResponse } from 'next/og'
import { createClient } from '@/lib/supabase/server'
import { paleta, type PaginaCaptacion } from '@/features/captacion-web/tipos'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'Evento gratuito'

/**
 * LA IMAGEN QUE SALE AL PEGAR SU ENLACE.
 *
 * Se dibuja con su color de marca y su promesa. No hace falta que
 * suba nada: un enlace sin imagen se ve pobre justo en el momento en
 * que más gente lo mira, que es cuando lo reenvían por WhatsApp.
 */
export default async function Imagen({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase.rpc('pagina_captacion', { p_slug: slug })
  const p = (Array.isArray(data) ? data[0] : null) as PaginaCaptacion | null

  const c = paleta(p?.colores ?? null)
  const evento = p?.evento ?? 'Evento gratuito'
  const promesa = p?.promesa ?? ''

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '90px',
          background: c.fondo,
          color: c.tinta,
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: 26,
            fontWeight: 700,
            letterSpacing: 6,
            textTransform: 'uppercase',
            color: c.principal,
          }}
        >
          {evento}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 26,
            fontSize: promesa.length > 90 ? 54 : 68,
            fontWeight: 700,
            lineHeight: 1.12,
            letterSpacing: -1.5,
            maxWidth: 980,
          }}
        >
          {promesa || evento}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 44,
            width: 120,
            height: 6,
            background: c.principal,
          }}
        />
        <div
          style={{
            display: 'flex',
            marginTop: 30,
            fontSize: 24,
            color: c.principal,
          }}
        >
          Evento online y gratuito
        </div>
      </div>
    ),
    size,
  )
}
