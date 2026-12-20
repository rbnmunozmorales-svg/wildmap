import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Permite compilar de verdad sin pisar el .next del servidor de
  // desarrollo:  NEXT_DIST_DIR=.next-check npx next build
  // Hace falta porque `tsc` no ve las reglas de Next (directivas de
  // fichero, frontera servidor/cliente) y muchas pantallas estan
  // detras del login, asi que no basta con pedirlas por curl.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Activa el MCP server en /_next/mcp (Next.js 16+)
  experimental: {
    mcpServer: true,
    // Server Actions tienen un default de 1MB. Las fotos del creador
    // (incluida la 2ª "medio plano") superan eso desde el móvil → la
    // request falla ANTES de llegar al action, devolviendo HTML en vez
    // de JSON y disparando "An unexpected response was received from
    // the server" en el cliente. Subimos a 12MB (encaja con nuestro
    // tope de 10MB en `uploadCreatorPhoto` + headroom de FormData).
    serverActions: {
      bodySizeLimit: '12mb',
    },
  },
  // pdf-parse tiene un arranque con `module.parent` que rompe al ser bundleado.
  // Lo dejamos como paquete externo en el runtime del servidor.
  serverExternalPackages: ['pdf-parse'],

  // El indicador de desarrollo de Next.js (el circulo con la N) se
  // pinta encima de la app en local. Por defecto sale abajo a la
  // izquierda, justo sobre el menu. Lo mandamos a la derecha.
  // En produccion no existe.
  devIndicators: {
    position: 'bottom-right',
  },
  // NOTA (26 ago 2026): el problema de "macOS gatekeeper bloquea el SWC
  // native" esta RESUELTO. Eran dos causas encadenadas:
  //   1. El .node de @next/swc (~120 MB) venia con firma provisional y
  //      el atributo com.apple.provenance. macOS lo evaluaba como
  //      'rejected' y su validacion no terminaba nunca. Arreglado en
  //      scripts/fix-swc-macos.sh, que corre solo como postinstall.
  //   2. El proyecto vivia dentro de ~/Documents, sincronizado con
  //      iCloud Drive. Cada lectura hacia cola detras del demonio de
  //      sincronizacion. Movido a ~/Developer, fuera de iCloud.
  // Con las dos resueltas, turbopack arranca en 275 ms y las pantallas
  // cargan por debajo del segundo. `npm run dev` ya usa turbopack.
  // Queda `npm run dev:webpack` como respaldo.

  /**
   * Cache headers — Safari es agresivo cacheando el HTML y a veces
   * sirve la versión vieja después de un deploy aunque el server tenga
   * la nueva. El truco estándar es:
   *   · Páginas HTML  → no-cache, no-store, must-revalidate (Safari
   *                     siempre hace fetch fresco del HTML).
   *   · Assets static → max-age 1y immutable (los chunks de Next ya
   *                     llevan content hash en el nombre, son
   *                     inmutables por definición).
   *
   * Esto resuelve el "el cambio funciona en Chrome pero no en Safari"
   * — Chrome también cachea pero respeta los headers del server más
   * estrictamente; Safari ignora algunas heuristics y aplica las
   * suyas. Con headers explícitos, ambos cumplen.
   */
  async headers() {
    // V2 (2026-05-14) — security hardening: añadidos headers anti
    // clickjacking, XSS, sniffing, referrer leak, mixed content, FLoC,
    // HSTS y permissions-policy. Se aplican a TODAS las rutas con un
    // bloque adicional al final (mantiene el cache-control existente).
    const SECURITY_HEADERS = [
      // Anti-clickjacking — la página solo puede embeberse en iframes
      // del mismo origen. Bloquea ataques tipo overlay-malicioso.
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      // Bloquea sniffing del Content-Type (anti-MIME-sniffing XSS).
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      // Filtro XSS legacy (algunos browsers viejos lo respetan).
      { key: 'X-XSS-Protection', value: '1; mode=block' },
      // Forzar HTTPS — DigitalOcean ya redirige pero esto evita
      // ataques de downgrade y SSL-strip. 2 años + subdominios.
      {
        key: 'Strict-Transport-Security',
        value: 'max-age=63072000; includeSubDomains; preload',
      },
      // Referrer mínimo — evita filtrar URLs internas (que pueden
      // contener IDs de launch / propuestas) al hacer click en links
      // externos.
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      // Permissions Policy — apagar APIs sensibles que no usamos.
      // Mantenemos microphone (MicButton del onboarding) e
      // identity-credentials-get=* (Google FedCM necesita comunicarse
      // con accounts.google.com como IDP; con =(self) Chrome bloquea
      // silenciosamente y el sign-in se queda en blanco).
      // publickey-credentials-get=* por si más adelante añadimos
      // passkeys.
      {
        key: 'Permissions-Policy',
        value:
          'camera=(), geolocation=(), payment=(), usb=(), bluetooth=(), accelerometer=(), gyroscope=(), magnetometer=(), microphone=(self), identity-credentials-get=*, publickey-credentials-get=*',
      },
      // Cross-Origin Opener Policy — aísla el contexto del browser
      // contra XS-Leaks PERO permite que popups del propio origen +
      // OAuth de Google puedan hacer postMessage al opener (sin
      // 'allow-popups' Google OAuth rompe el flujo y se queda en
      // blanco / redirige al login en bucle).
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
    ]

    return [
      // Páginas + API — no cachear nunca
      {
        source: '/((?!_next/static|_next/image).*)',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Pragma', value: 'no-cache' },
          { key: 'Expires', value: '0' },
        ],
      },
      // La academia del Intensivo (JS, CSS e imágenes de public/intensivo-app):
      // «no-cache» en vez de «no-store». El navegador guarda la copia pero
      // pregunta siempre si ha cambiado: nunca ve una versión vieja y, si no
      // cambió, no la vuelve a descargar (antes, en el móvil, bajaba todas
      // las imágenes en cada visita). Va después de la regla general para
      // pisarla solo aquí.
      {
        source: '/intensivo-app/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
      },
      // Chunks JS/CSS hasheados — inmutables SOLO en produccion.
      //
      // En desarrollo este header rompe el hot reload: el navegador se
      // queda con los chunks viejos durante un ano y no vuelve a
      // pedirlos nunca, asi que los cambios de codigo no se ven hasta
      // vaciar cache o abrir una ventana privada. El propio Next avisa
      // por consola ("Custom Cache-Control headers detected ... can
      // break Next.js development behavior").
      ...(process.env.NODE_ENV === 'production'
        ? [
            {
              source: '/_next/static/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
          ]
        : [
            {
              // En desarrollo, PROHIBIDO cachear. Next avisa por consola
              // de que hay headers propios aqui, pero el aviso es menos
              // dañino que Safari sirviendo CSS de hace dos horas, que
              // ya paso el 28 ago 2026: el codigo era correcto, Tailwind
              // generaba las clases, y la pantalla se veia sin estilos.
              source: '/_next/:path*',
              headers: [
                { key: 'Cache-Control', value: 'no-store, must-revalidate' },
              ],
            },
          ]),
      // Security headers — aplicar a TODO
      {
        source: '/:path*',
        headers: SECURITY_HEADERS,
      },
    ]
  },
}

export default nextConfig
