'use server'

import fs from 'node:fs'
import path from 'node:path'

/**
 * Búsqueda de imágenes de stock en Unsplash. Usa el endpoint público
 * de búsqueda con `client_id`. Free tier: 50 req/hora — suficiente
 * para uso normal en el editor.
 *
 * Necesita `UNSPLASH_ACCESS_KEY` en .env.local. Si no existe, devuelve
 * un error legible que el modal mostrará al usuario con instrucciones.
 *
 * Registro gratuito en https://unsplash.com/developers
 */

function readKey(name: string): string | null {
  const env = process.env[name]?.trim()
  if (env) return env
  try {
    const file = path.join(process.cwd(), '.env.local')
    const content = fs.readFileSync(file, 'utf8')
    const re = new RegExp('^' + name + '\\s*=\\s*(.+)$', 'm')
    const m = content.match(re)
    if (m) return m[1].trim().replace(/^["']|["']$/g, '')
  } catch {}
  return null
}

export interface StockImage {
  id: string
  /** URL para descargar (alta calidad). */
  url: string
  /** URL para preview en el grid (compresa). */
  thumb: string
  /** Crédito al autor (obligatorio por TOS de Unsplash). */
  credit: string
  width: number
  height: number
}

export interface SearchStockResult {
  images: StockImage[]
  error?: string
  needsKey?: boolean
}

export async function searchUnsplashImages(
  query: string,
  page = 1
): Promise<SearchStockResult> {
  const trimmed = query.trim()
  if (!trimmed) return { images: [] }

  const key = readKey('UNSPLASH_ACCESS_KEY')
  if (!key) {
    return {
      images: [],
      error:
        'Falta UNSPLASH_ACCESS_KEY en .env.local. Regístrate gratis en unsplash.com/developers (50 búsquedas/hora).',
      needsKey: true,
    }
  }

  try {
    const url = new URL('https://api.unsplash.com/search/photos')
    url.searchParams.set('query', trimmed)
    url.searchParams.set('page', String(page))
    url.searchParams.set('per_page', '20')
    url.searchParams.set('orientation', 'landscape')

    const resp = await fetch(url.toString(), {
      headers: {
        Authorization: `Client-ID ${key}`,
        'Accept-Version': 'v1',
      },
      // Cacheable por 5 min — los resultados de búsqueda no cambian
      next: { revalidate: 300 },
    })

    if (!resp.ok) {
      const text = await resp.text().catch(() => '')
      console.error('[searchUnsplashImages]', resp.status, text.slice(0, 200))
      if (resp.status === 401) {
        return {
          images: [],
          error: 'UNSPLASH_ACCESS_KEY inválida.',
          needsKey: true,
        }
      }
      if (resp.status === 403) {
        return {
          images: [],
          error: 'Límite de búsquedas alcanzado (50/hora). Espera o sube de plan.',
        }
      }
      return { images: [], error: `Unsplash HTTP ${resp.status}` }
    }

    const data = (await resp.json()) as {
      results?: Array<{
        id: string
        urls: { regular: string; small: string; thumb: string }
        width: number
        height: number
        user: { name: string; username: string }
        alt_description?: string | null
      }>
    }

    const images: StockImage[] = (data.results ?? []).map((r) => ({
      id: r.id,
      url: r.urls.regular,
      thumb: r.urls.small,
      credit: `${r.user.name} · Unsplash`,
      width: r.width,
      height: r.height,
    }))

    return { images }
  } catch (e) {
    return {
      images: [],
      error: e instanceof Error ? e.message : 'Error desconocido',
    }
  }
}
