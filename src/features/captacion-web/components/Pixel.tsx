import Script from 'next/script'

/**
 * EL PÍXEL DE META EN LA PÁGINA DE UN SALVAJE.
 *
 * Sin esto, su campaña paga anuncios a ciegas: Meta no sabe quién se
 * registró y no puede buscar más gente parecida. Con esto, cada
 * registro le enseña a la campaña a quién traer.
 *
 * `evento` es "PageView" en la página de captación y "Lead" en la de
 * gracias, que es donde la conversión ya ha ocurrido de verdad.
 */
export function Pixel({ id, evento }: { id: string | null; evento: 'PageView' | 'Lead' }) {
  if (!id?.trim()) return null
  const limpio = id.trim().replace(/[^0-9]/g, '')
  if (!limpio) return null

  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${limpio}');fbq('track','PageView');${
          evento === 'Lead' ? `fbq('track','Lead');` : ''
        }`}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: 'none' }}
          alt=""
          src={`https://www.facebook.com/tr?id=${limpio}&ev=${evento}&noscript=1`}
        />
      </noscript>
    </>
  )
}
