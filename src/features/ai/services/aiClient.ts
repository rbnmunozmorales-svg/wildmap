/**
 * Cliente de IA de Emprendimiento Salvaje.
 *
 * Provider por defecto: **Anthropic directo**.
 * Lee la API key con fallback robusto:
 *   1. `process.env.ANTHROPIC_API_KEY` si está definida y no vacía.
 *   2. Si no, lee `.env.local` directamente (evita que un shell con la var
 *      exportada vacía tire de Next y bloquee la carga desde dotenv).
 *
 * Lazy: la resolución ocurre en la primera llamada, no al importar el módulo.
 *
 * SEGURIDAD: `import 'server-only'` aborta el build si algún componente
 * cliente (use client) intenta importar este módulo — evita que la API
 * key acabe en el bundle del navegador por accidente (V2 2026-05-14).
 */

import 'server-only'
import fs from 'node:fs'
import path from 'node:path'
import { createAnthropic, type AnthropicProvider } from '@ai-sdk/anthropic'
import type { LanguageModel } from 'ai'

export type ModelTier = 'sonnet' | 'haiku'

let cachedKey: string | null = null
let cachedClient: AnthropicProvider | null = null

function readKeyFromDotEnv(): string | null {
  try {
    const file = path.join(process.cwd(), '.env.local')
    const content = fs.readFileSync(file, 'utf8')
    for (const line of content.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const match = trimmed.match(/^ANTHROPIC_API_KEY\s*=\s*(.+)$/)
      if (match) {
        const value = match[1].trim().replace(/^["']|["']$/g, '')
        if (value) return value
      }
    }
  } catch {
    // .env.local inexistente o ilegible — no es error
  }
  return null
}

function resolveKey(): string {
  const fromEnv = process.env.ANTHROPIC_API_KEY?.trim()
  if (fromEnv) return fromEnv
  const fromFile = readKeyFromDotEnv()
  if (fromFile) return fromFile
  throw new Error(
    'ANTHROPIC_API_KEY no está configurada. Revisa que .env.local la tenga con valor no vacío y reinicia el dev server.'
  )
}

function getClient(): AnthropicProvider {
  const key = resolveKey()
  if (cachedClient && cachedKey === key) return cachedClient
  // Forzamos baseURL explícita porque algunos entornos (Claude Code CLI)
  // exportan `ANTHROPIC_BASE_URL=https://api.anthropic.com` (sin /v1)
  // y el SDK lo respeta, rompiendo el endpoint /v1/messages.
  cachedClient = createAnthropic({
    apiKey: key,
    baseURL: 'https://api.anthropic.com/v1',
  })
  cachedKey = key
  return cachedClient
}

export function pickModel(tier: ModelTier = 'sonnet'): LanguageModel {
  const client = getClient()
  const modelId = tier === 'haiku' ? 'claude-haiku-4-5' : 'claude-sonnet-4-5'
  return client(modelId) as LanguageModel
}
