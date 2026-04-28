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
}

export default nextConfig
