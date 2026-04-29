import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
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
  // macOS gatekeeper bloquea el SWC native → forzar webpack dev build
  // (npm run dev ya usa --webpack, esto es un safeguard por si se corre next dev sin flag)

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
      // Chunks JS/CSS hasheados — inmutables
      {
        source: '/_next/static/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ]
  },
}

export default nextConfig
