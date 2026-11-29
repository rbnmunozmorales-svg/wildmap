import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'WildMap',
  description:
    'El mapa de tu lanzamiento. De tu conocimiento a tus primeros 10.000 €, paso a paso.',
  // EL ICONO DE LA PESTAÑA.
  //
  // Tres cosas que costaron encontrar y que no hay que volver a
  // romper:
  //
  //  1. Los archivos van SIN TRANSPARENCIA, aplanados sobre blanco.
  //     Un icono sin fondo se lo compone cada navegador como quiere, y
  //     Safari lo hace sobre negro: por eso salía un cuadrado oscuro
  //     con el trazo dentro.
  //
  //  2. El PNG va PRIMERO y el .ico sin `sizes="any"`. Ese atributo es
  //     la forma moderna de decir "prefiere este", y hacía que los
  //     navegadores eligieran el .ico, que es justo el formato que
  //     guardan con más fuerza.
  //
  //  3. Cuando cambie el icono se cambia el NOMBRE del archivo, no se
  //     le añade un `?v=` al final. Safari se salta lo que va después
  //     del interrogante en los iconos.
  icons: {
    icon: [
      { url: '/marca/wm-blanco-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/marca/wm-blanco-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/wm-blanco.ico' },
    ],
    apple: '/marca/wm-blanco-180.png',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,400;0,700;0,900;1,400;1,700&family=DM+Mono:wght@400;500&family=Playfair+Display:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600&family=Caveat:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&family=Montserrat:wght@400;600;700;800&family=Poppins:wght@400;600;700&family=Instrument+Serif:ital@0;1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
