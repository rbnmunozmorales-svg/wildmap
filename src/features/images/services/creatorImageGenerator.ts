'use server'

import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@/lib/supabase/server'
import {
  type CreatorImageParams,
  type CreatorImageResult,
} from '../types/scenes'

// ─── Configuración ──────────────────────────────────────────────────────────
//
// PROVEEDOR ÚNICO: OpenRouter + Gemini Flash Image (multimodal).
//
// Patrón image-to-image:
//   El mensaje al modelo es un array `content` con DOS partes:
//     1. `{ type: 'image_url', image_url: { url: creatorPhotoUrl } }`
//        → la foto del creador subida en el onboarding (URL pública).
//     2. `{ type: 'text', text: scenePrompt }`
//        → la escena destino + refuerzo "same face, same person…".
//   Gemini condiciona la generación sobre la foto y produce una nueva
//   imagen donde la persona aparece en la escena descrita. Misma key
//   (`OPENROUTER_API_KEY`) que el resto del stack — sin fal.ai, sin
//   Replicate.
//
// Si no hay foto del creador (CREATOR_SCENE sin foto, CONTEXTUAL puro),
// el `content` solo lleva el prompt textual: text-to-image puro con
// persona genérica.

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

const STYLE_HINT: Record<CreatorImageParams['style'], string> = {
  professional: 'editorial photography, clean composition, soft shadows, premium feel',
  lifestyle: 'natural lifestyle photography, warm tones, candid mood, authentic',
  speaking: 'dynamic stage photography, dramatic lighting, professional keynote',
  working: 'documentary photography, focused mood, ambient indoor light',
}

/**
 * Prompt para image-to-image con foto adjunta. Refuerza identidad facial
 * por texto — Gemini respeta razonablemente bien estas instrucciones
 * cuando la imagen viaja en el `content` multimodal.
 *
 * Refuerzo jun 2026: prompt mucho más restrictivo en preservación de
 * rasgos. Práctica recomendada para Gemini Flash Image y gpt-image-1:
 *   - Pedir explícitamente "identical face" varias veces (anchoring)
 *   - Listar cada rasgo individual (eyes, nose, mouth, jaw)
 *   - Prohibir "stylization" y "interpretation"
 *   - Indicar que es un retrato fotográfico
 */
function buildPromptForReference(params: CreatorImageParams, aspectRatio: string): string {
  const styleHint = STYLE_HINT[params.style]
  const brandHint = params.brandColor
    ? `Subtle ${params.brandColor} accent in background props or wardrobe details only.`
    : ''
  return [
    // 1. Define la tarea — retrato fotográfico, no ilustración
    'Photorealistic portrait photograph of the EXACT SAME PERSON shown in the attached reference photo.',
    'This is a photo of a real human, not an illustration, painting, anime or stylized rendering.',

    // 2. Anclajes de identidad — listar cada rasgo
    'Preserve identically: facial structure, jawline, cheekbones, nose shape, mouth shape, lips, eyes shape and color, eyebrows, hairline, hair color and style, skin tone, age range and ethnicity.',
    'The face in the output MUST be unmistakably recognizable as the same individual as the reference.',
    'Do NOT stylize, beautify, idealize, age up, age down, or reinterpret the face. Match the reference 1:1.',

    // 3. La escena
    `Place this exact same person in the following scene: ${params.scene}.`,
    styleHint + '.',
    brandHint,

    // 4. Calidad fotográfica
    'Shot on a high-end mirrorless camera with 50mm lens, shallow depth of field with sharp focus locked on the face.',
    'Natural soft lighting, photographic skin texture (pores, micro-shadows), photorealistic detail.',
    `Aspect ratio: ${aspectRatio}.`,

    // 5. Restricciones (texto/logos)
    'NO text, NO words, NO letters, NO typography, NO signs, NO captions, NO watermarks, NO logos, NO numbers anywhere in the image.',
    'If signs or screens appear in the scene, they must be blank, blurred or out of focus.',

    // 6. Output
    'Output: only the generated photograph, no explanation, no caption.',
  ]
    .filter(Boolean)
    .join(' ')
}

/** Prompt para text-to-image puro (sin foto del creador). */
function buildPromptForGeneric(params: CreatorImageParams, aspectRatio: string): string {
  const styleHint = STYLE_HINT[params.style]
  return [
    'Generate a photorealistic image of an authentic person in the following scene:',
    params.scene + '.',
    styleHint + '.',
    'Neutral but engaging expression, professional photography aesthetic.',
    'High quality, natural lighting, shallow depth of field.',
    `Aspect ratio: ${aspectRatio}.`,
    'NO text, NO words, NO letters, NO typography, NO signs, NO captions, NO watermarks, NO logos, NO numbers.',
    'Output: only the generated image, no explanation.',
  ].join(' ')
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


// ─── Storage cache ──────────────────────────────────────────────────────────

/** La ruta es estable a propósito: es lo que permite preguntar si la
 *  imagen ya existe antes de gastar una generación. */
async function storagePath(slug: string): Promise<string | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user ? rutaFija(user.id, 'imagen', `${slug}.jpg`) : null
}

async function getCachedUrl(_launchId: string, slug: string): Promise<string | null> {
  const supabase = await createClient()
  const ruta = await storagePath(slug)
  if (!ruta) return null
  const corte = ruta.lastIndexOf('/')
  const carpeta = ruta.slice(0, corte)
  const archivo = ruta.slice(corte + 1)
  const { data: list } = await supabase.storage
    .from(ALMACEN)
    .list(carpeta, { search: archivo, limit: 1 })
  if (!list?.some((f) => f.name === archivo)) return null
  const { data } = supabase.storage.from(ALMACEN).getPublicUrl(ruta)
  return data.publicUrl
}

async function uploadToStorage(
  _launchId: string,
  slug: string,
  bytes: ImgBytes
): Promise<string | null> {
  const supabase = await createClient()
  const objectPath = await storagePath(slug)
  if (!objectPath) return null
  const buffer = Buffer.from(bytes.base64, 'base64')
  const { error } = await supabase.storage
    .from(ALMACEN)
    .upload(objectPath, buffer, {
      contentType: bytes.mime || 'image/png',
      upsert: true,
      cacheControl: '3600',
    })
  if (error) {
    console.error('[creatorImageGenerator] storage error:', error.message)
    return null
  }
  const { data } = supabase.storage.from(ALMACEN).getPublicUrl(objectPath)
  return `${data.publicUrl}?v=${Date.now()}`
}

// ─── Llamada a OpenRouter ──────────────────────────────────────────────────

interface CallResult {
  bytes: ImgBytes | null
  /** Mensaje legible para usuario si todo falla. */
  userError?: string
  /** True si fallo es de billing/auth — caller decide si lo silencia. */
  silent?: boolean
}

async function callOpenRouterImage(
  prompt: string,
  referenceImageUrl: string | null,
  calidad: 'rapida' | 'alta' = 'rapida'
): Promise<CallResult> {
  const apiKey = readKey('OPENROUTER_API_KEY')
  if (!apiKey) {
    return { bytes: null, userError: 'OPENROUTER_API_KEY no configurada en .env.local' }
  }

  // Construir el `content` del mensaje. Multimodal si hay foto, solo
  // texto si no — Gemini Flash Image acepta ambos formatos.
  const content: Array<{ type: string; text?: string; image_url?: { url: string } }> = []
  if (referenceImageUrl) {
    content.push({ type: 'image_url', image_url: { url: referenceImageUrl } })
  }
  content.push({ type: 'text', text: prompt })

  let lastUserError: string | undefined
  let billingFatal = false

  const modelos =
    calidad === 'alta'
      ? (['google/gemini-3-pro-image', ...IMAGE_MODELS] as const)
      : IMAGE_MODELS
  for (const model of modelos) {
    try {
      const resp = await fetch(OPENROUTER_API, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://wildmap.es',
          'X-Title': 'Emprendimiento Salvaje Creator Images',
        },
        body: JSON.stringify({
          model,
          modalities: ['image', 'text'],
          messages: [{ role: 'user', content }],
        }),
      })

      if (!resp.ok) {
        const t = await resp.text().catch(() => '')
        console.error(`[creatorImageGenerator] ${model} → HTTP ${resp.status}:`, t.slice(0, 200))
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
      // Path 2: campo `images` (Gemini reciente — el más común)
      if (Array.isArray(message.images)) {
        for (const img of message.images) {
          if (img.image_url?.url) {
            const b = parseDataUrl(img.image_url.url)
            if (b) return { bytes: b }
          }
        }
      }
      // Path 3: content string base64
      if (typeof message.content === 'string' && message.content.startsWith('data:image')) {
        const b = parseDataUrl(message.content)
        if (b) return { bytes: b }
      }

      console.error(
        `[creatorImageGenerator] ${model} → respuesta sin imagen:`,
        JSON.stringify(data).slice(0, 300)
      )
    } catch (e) {
      console.error(
        `[creatorImageGenerator] ${model} → excepción:`,
        e instanceof Error ? e.message : e
      )
    }
  }

  return { bytes: null, userError: lastUserError, silent: billingFatal }
}

// ─── API pública ────────────────────────────────────────────────────────────

/**
 * Genera una imagen del creador en una escena contextual.
 *
 * Estrategia (proveedor único OpenRouter):
 *   1. Caché — si la imagen ya está en el almacén y `forceRegen` es
 *      false, devuelve su URL sin llamar a la IA.
 *   2. Si hay foto del creador → multimodal (foto + prompt).
 *      Gemini Flash Image condiciona sobre la foto.
 *   3. Si NO hay foto → text-to-image puro con persona genérica
 *      (`fallbackToGeneric: true`).
 *   4. Si OpenRouter responde 402/401 → `silent: true` (créditos/auth).
 *      El caller mostrará un mensaje accionable al usuario, no silencio.
 *
 * NUNCA tira excepciones. Devuelve `{ url: null, error }` en error.
 */
export async function generateCreatorImage(
  params: CreatorImageParams
): Promise<CreatorImageResult> {
  // 1. Caché
  if (!params.forceRegen) {
    const cached = await getCachedUrl(params.launchId, params.slug)
    if (cached) {
      console.log(`[creatorImageGenerator] 📦 cache HIT: ${params.slug}`)
      return { url: `${cached}?v=cache`, cached: true }
    }
  }

  const aspectRatio = params.aspectRatio ?? '16:9'
  const hasReference = !!params.creatorPhotoUrl
  const fallbackToGeneric = !hasReference

  const prompt = params.literal
    ? [
        params.scene,
        hasReference
          ? 'The person appearing on the screen must be the EXACT SAME PERSON as in the attached reference photo: identical face, hair, skin tone and age. Do not reinterpret or beautify the face.'
          : '',
      ]
        .filter(Boolean)
        .join(' ')
    : hasReference
      ? buildPromptForReference(params, aspectRatio)
      : buildPromptForGeneric(params, aspectRatio)

  console.log(
    `[creatorImageGenerator] ${hasReference ? '🎯 multimodal (foto+prompt)' : '🌐 text-to-image'} → ${params.slug}`
  )

  const r = await callOpenRouterImage(prompt, params.creatorPhotoUrl, params.calidad)

  if (!r.bytes) {
    if (r.silent) {
      console.warn(
        `[creatorImageGenerator] ⚠ silent failure (${params.slug}): ${r.userError}`
      )
    } else {
      console.error(
        `[creatorImageGenerator] ✗ failure (${params.slug}): ${r.userError}`
      )
    }
    return {
      url: null,
      error: r.userError ?? 'No se pudo generar la imagen',
      silent: r.silent === true,
      fallbackToGeneric,
    }
  }

  // Subir a Storage para tener URL estable
  const stored = await uploadToStorage(params.launchId, params.slug, r.bytes)
  if (!stored) {
    return {
      url: null,
      error: 'No se pudo guardar la imagen en Storage',
      fallbackToGeneric,
    }
  }

  return {
    url: stored,
    provider: IMAGE_MODELS[0],
    fallbackToGeneric,
    cached: false,
  }
}
