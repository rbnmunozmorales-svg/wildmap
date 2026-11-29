'use server'

// Generador de logos con OpenRouter + Gemini Flash Image (mismo patrón
// que `creatorImageGenerator`). Genera N propuestas de logo en paralelo
// usando los colores de marca + nombre del negocio. Sin Replicate, sin
// fal.ai — solo OpenRouter, igual que el resto del stack.
//
// Llamada al usuario:
//   const res = await generateLogosWithAI({
//     launchId, productName, primaryColor, secondaryColor, count: 5
//   })
//   if (res.error) showError()
//   else setLogos(res.urls)  // 5 URLs públicas en Storage

import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@/lib/supabase/server'

const OPENROUTER_API = 'https://openrouter.ai/api/v1/chat/completions'

const IMAGE_MODELS = [
  'google/gemini-2.5-flash-image',
  'google/gemini-3.1-flash-image-preview',
  'google/gemini-3-pro-image-preview',
] as const
import { ALMACEN, rutaFija } from '@/lib/almacen'

// ─── Helpers ────────────────────────────────────────────────────────────────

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

interface ImgBytes {
  base64: string
  mime: string
}

function parseDataUrl(url: string): ImgBytes | null {
  const m = url.match(/^data:(image\/[^;]+);base64,(.+)$/)
  if (!m) return null
  return { mime: m[1], base64: m[2] }
}

// V2 (2026-05-03): alineado con la skill `logo-generation` — los logos
// deben tener CARÁCTER, no ser tipografía plana. 4 categorías
// canónicas + bloque de estilo detallado por cada una. Ver:
// .claude/skills/logo-generation/SKILL.md
const LOGO_STYLES = [
  {
    key: 'monograma',
    block: `STYLE: elegant monogram. Use the initials of the brand name
as the primary visual element, set in refined serif typography or bold
sans with wide kerning. Add a subtle ornament above or surrounding the
initials — preferably a small element that evokes the sector (a paw
print or leash arc for dog niches, a leaf for wellness, a flame for
cooking, a wave for water/calm, a crown for premium) OR a pure geometric
shape (circle, diamond, triangle, thin line) when the sector is abstract.
Place the full brand name in much smaller secondary typography below
(max 30% of the monogram size).`,
  },
  {
    key: 'tipografico',
    block: `STYLE: distinctive typographic wordmark. Render the brand
name in a typeface with character — could be organic, hand-lettered,
or have one modified letter that becomes the visual signature (a leaf
replacing a dot, an extended terminal, a custom ligature). Intentional
spacing and weight. The wordmark IS the logo — no separate icon.`,
  },
  {
    key: 'simbolo',
    block: `STYLE: minimal stylized symbol + wordmark. Design a clean
icon that visually EVOKES THE SECTOR — single-line silhouette, simplified
geometric shape, or abstract mark hinting at the niche. NOT photorealistic,
NOT cartoon, but the sector connection should be readable. If the sector
is "educación canina" or relates to dogs, use a minimal one-line dog
silhouette, a simplified paw print, or a stylized leash curve. If the
sector is wellness/yoga/calma, use a leaf, wave or concentric circle. If
the sector is ambiguous, fall back to a pure geometric abstract mark.
Pair the symbol with the brand name in clean sans-serif typography.
Vertical layout (symbol above name) or lateral (symbol left, name right).
The symbol must work standalone as an avatar or favicon.`,
  },
  {
    key: 'composicion',
    block: `STYLE: lettermark composition where the letters of the
brand name form a single geometric structure. Letters touch, align or
interlock. All letters share the same weight and height. Overall shape
should fit inside a square or circle. Minimal or zero spacing between
letters.`,
  },
  {
    // Variante: segundo monograma con un acento distinto para que las
    // 5 propuestas no repitan exactamente las 4 categorías base
    key: 'tipografico_acento',
    block: `STYLE: distinctive typographic wordmark with a single
ornamental accent — a thin underline, a small circle marker over the
final letter, or a delicate seal above the wordmark. Tipografía con
personalidad pero respirada y editorial.`,
  },
] as const

function buildLogoPrompt(params: {
  productName: string
  primaryColor: string
  secondaryColor: string
  variantIdx: number
  sector?: string
}): string {
  const { productName, primaryColor, secondaryColor, variantIdx, sector } = params
  const style = LOGO_STYLES[variantIdx % LOGO_STYLES.length]
  return [
    `Minimal professional logo for "${productName}", a ${sector || 'digital'} brand.`,
    style.block,
    `COLOR PALETTE: only ${primaryColor} and white — NO other colors. NO gradients, NO shadows, NO textures, NO 3D effects.`,
    'COMPOSITION: square 1:1 aspect ratio. Generous breathing space around the logo. High contrast. Vector-quality flat design.',
    `TYPOGRAPHY: the brand name "${productName}" must be readable, correctly spelled, and rendered with clean professional typography that matches the chosen style.`,
    'CONSTRAINTS: NO photographs, NO 3D rendering, NO realistic illustrations. NO mockups, NO frames, NO watermarks, NO signatures. NO tagline beyond the brand name (unless the style explicitly includes a small tagline ≤4 words underneath). The output is the logo only.',
    `Secondary accent color (sparingly, only if the style demands it): ${secondaryColor}.`,
    'Output: only the generated logo image, no explanation.',
  ].join(' ')
}

interface CallResult {
  bytes: ImgBytes | null
  userError?: string
  silent?: boolean
}

async function callOpenRouterImage(prompt: string): Promise<CallResult> {
  const apiKey = readKey('OPENROUTER_API_KEY')
  if (!apiKey) {
    return { bytes: null, userError: 'OPENROUTER_API_KEY no configurada en .env.local' }
  }

  const content: Array<{ type: string; text?: string }> = [
    { type: 'text', text: prompt },
  ]

  let lastUserError: string | undefined
  let billingFatal = false

  for (const model of IMAGE_MODELS) {
    try {
      const resp = await fetch(OPENROUTER_API, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://wildmap.es',
          'X-Title': 'Emprendimiento Salvaje Brand Logos',
        },
        body: JSON.stringify({
          model,
          modalities: ['image', 'text'],
          messages: [{ role: 'user', content }],
        }),
      })

      if (!resp.ok) {
        const t = await resp.text().catch(() => '')
        console.error(`[generateLogosAI] ${model} → HTTP ${resp.status}:`, t.slice(0, 200))
        if (resp.status === 402 || /insufficient credits/i.test(t)) {
          lastUserError = 'OpenRouter sin créditos para imágenes.'
          billingFatal = true
          break
        }
        if (resp.status === 401 || resp.status === 403) {
          lastUserError = 'OPENROUTER_API_KEY inválida o sin permisos.'
          billingFatal = true
          break
        }
        lastUserError = `OpenRouter ${model}: HTTP ${resp.status}`
        continue
      }

      const data = (await resp.json()) as {
        choices?: Array<{
          message?: {
            content?:
              | string
              | Array<{ type: string; text?: string; image_url?: { url: string } }>
            images?: Array<{ image_url?: { url: string }; type?: string }>
          }
        }>
      }

      const message = data.choices?.[0]?.message
      if (!message) continue

      // Path 1: content array con image_url
      if (Array.isArray(message.content)) {
        for (const part of message.content) {
          if (part.type === 'image_url' && part.image_url?.url) {
            const b = parseDataUrl(part.image_url.url)
            if (b) return { bytes: b }
          }
        }
      }
      // Path 2: campo `images` (más común en Gemini reciente)
      if (Array.isArray(message.images)) {
        for (const img of message.images) {
          if (img.image_url?.url) {
            const b = parseDataUrl(img.image_url.url)
            if (b) return { bytes: b }
          }
        }
      }
      // Path 3: content string con data url
      if (typeof message.content === 'string' && message.content.startsWith('data:image')) {
        const b = parseDataUrl(message.content)
        if (b) return { bytes: b }
      }
    } catch (e) {
      console.error(
        `[generateLogosAI] ${model} → excepción:`,
        e instanceof Error ? e.message : e
      )
    }
  }

  return { bytes: null, userError: lastUserError, silent: billingFatal }
}

async function uploadLogo(slug: string, bytes: ImgBytes): Promise<string | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const objectPath = rutaFija(user.id, 'logo', `ai-${slug}-${Date.now()}.png`)
  const buffer = Buffer.from(bytes.base64, 'base64')
  const { error } = await supabase.storage
    .from(ALMACEN)
    .upload(objectPath, buffer, {
      contentType: 'image/png',
      upsert: true,
      cacheControl: '3600',
    })
  if (error) {
    console.error('[generateLogosAI] storage error:', error.message)
    return null
  }
  const { data } = supabase.storage.from(ALMACEN).getPublicUrl(objectPath)
  return `${data.publicUrl}?v=${Date.now()}`
}

// ─── API pública ────────────────────────────────────────────────────────────

export interface GenerateLogosResult {
  urls: string[]
  error?: string
  /** True si todo falló por billing/auth — muestra mensaje accionable. */
  silent?: boolean
}

/**
 * Genera N logos en paralelo usando OpenRouter Gemini Flash Image.
 * Cada llamada usa un `style` distinto del array `LOGO_STYLES` para que
 * los 5 resultados sean visualmente diferentes (no copias del mismo).
 *
 * Devuelve URLs públicas ya subidas a Supabase Storage. Si OpenRouter
 * falla en TODAS las llamadas, devuelve `{ urls: [], error }` — el
 * `LogoBlock` muestra el error al usuario.
 *
 * No tira excepciones — patrón seguro para usar en client component
 * via server action.
 */
export async function generateLogosWithAI(params: {
  launchId: string
  productName: string
  primaryColor: string
  secondaryColor: string
  /** Cuántos logos generar (default 5). */
  count?: number
  /** Sector/nicho — inyectado en el prompt para anclar el feel del logo. */
  sector?: string
}): Promise<GenerateLogosResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { urls: [], error: 'No autenticado' }

  const { data: launch } = await supabase
    .from('launches')
    .select('owner_id')
    .eq('id', params.launchId)
    .single()
  if (!launch || launch.owner_id !== user.id) {
    return { urls: [], error: 'No autorizado' }
  }

  const count = params.count ?? 5
  const tasks: Promise<{ url: string | null; result: CallResult }>[] = []

  for (let i = 0; i < count; i++) {
    const prompt = buildLogoPrompt({
      productName: params.productName,
      primaryColor: params.primaryColor,
      secondaryColor: params.secondaryColor,
      variantIdx: i,
      sector: params.sector,
    })
    tasks.push(
      callOpenRouterImage(prompt).then(async (result) => {
        if (!result.bytes) return { url: null, result }
        const url = await uploadLogo(`v${i + 1}`, result.bytes)
        return { url, result }
      })
    )
  }

  const settled = await Promise.all(tasks)
  const urls = settled
    .map((s) => s.url)
    .filter((u): u is string => !!u)

  if (urls.length === 0) {
    // Buscar el primer error útil
    const firstError = settled.find((s) => s.result.userError)?.result
    const silent = settled.every((s) => s.result.silent === true)
    return {
      urls: [],
      error: firstError?.userError ?? 'No se pudo generar ningún logo',
      silent,
    }
  }

  return { urls }
}
