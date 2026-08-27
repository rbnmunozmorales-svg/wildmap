'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import type { Block } from './schema'
import { BlockRender } from './BlockRender'
import { BLOCK_DEFAULT_THEME } from './themes'
import {
  resolveTheme,
  type BrandColors,
} from '../components/landingTheme'

interface Props {
  blocks: Block[]
  brand: {
    color_primario: string
    color_secundario: string
    tipografia: string
  }
  slug: string
}

export function LandingPublicV2({ blocks, brand, slug }: Props) {
  const fontFamily = `'${brand.tipografia}', Lato, sans-serif`

  useEffect(() => {
    const href = `https://fonts.googleapis.com/css2?family=${brand.tipografia.replace(/ /g, '+')}:wght@300;400;500;700;900&display=swap`
    if (!document.querySelector(`link[href="${href}"]`)) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = href
      document.head.appendChild(link)
    }
  }, [brand.tipografia])

  const brandColors: BrandColors = {
    primary: brand.color_primario,
    secondary: brand.color_secundario,
    font: brand.tipografia,
  }

  return (
    <div style={{ fontFamily, background: '#0D1514' }}>
      {blocks.map((b) => {
        if (b.hidden) return null
        const theme = resolveTheme(BLOCK_DEFAULT_THEME[b.type], brandColors)
        // Bloques compactos no necesitan ocupar pantalla completa
        const isCompact = b.type === 'spacer' || b.type === 'divider' || b.type === 'heading' || b.type === 'paragraph' || b.type === 'button' || b.type === 'image' || b.type === 'video' || b.type === 'quote' || b.type === 'bullets' || b.type === 'countdown'
        return (
          <motion.section
            key={b.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="flex w-full flex-col justify-center px-4 py-12 sm:py-20"
            style={{ background: theme.bg, minHeight: isCompact ? 'auto' : '100vh' }}
          >
            <BlockRender block={b} theme={theme} variant="public" slug={slug} />
          </motion.section>
        )
      })}
      <footer className="px-4 py-6 text-center text-[11px] uppercase tracking-[0.18em]" style={{ background: '#0D1514', color: 'rgba(253,250,247,0.45)' }}>
        Powered by <strong>Emprendimiento Salvaje</strong>
      </footer>
    </div>
  )
}
