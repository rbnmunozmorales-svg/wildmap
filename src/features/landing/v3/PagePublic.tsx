'use client'

import { useEffect } from 'react'
import { PageRender } from './PageRender'
import type { Page } from './schema'
import type { BrandColors } from '../components/landingTheme'

interface Props {
  page: Page
  brand: BrandColors
  brandFont: string
  slug: string
}

export function PagePublic({ page, brand, brandFont, slug }: Props) {
  useEffect(() => {
    const href = `https://fonts.googleapis.com/css2?family=${brandFont.replace(/ /g, '+')}:wght@300;400;500;700;900&display=swap`
    if (!document.querySelector(`link[href="${href}"]`)) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = href
      document.head.appendChild(link)
    }
  }, [brandFont])

  return (
    <div style={{ fontFamily: `'${brandFont}', Lato, sans-serif`, background: '#0D1514' }}>
      <PageRender page={page} brand={brand} variant="public" slug={slug} />
      <footer className="px-4 py-6 text-center text-[11px] uppercase tracking-[0.18em]" style={{ background: '#0D1514', color: 'rgba(253,250,247,0.45)' }}>
        Powered by <strong>Emprendimiento Salvaje</strong>
      </footer>
    </div>
  )
}
