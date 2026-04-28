import type { Config } from 'tailwindcss'

/**
 * WildsLaunch Brandbook v1.0
 *  - Beige protagonista (70%): F7F3ED canvas / FDFAF7 surfaces / EDE7DE secondary
 *  - Granate identidad (20%): 6B1426 / 8B1A2B / A82035
 *  - Tinta y mut: 2A1A1E / 4A3038 / 8A7070
 *  - Fuente principal: Lato (300/400/700/900)
 */
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Granate — acento de identidad
        garnet: {
          DEFAULT: '#8B1A2B',   // g2 — Hover · Acentos · Bordes activos
          deep: '#6B1426',      // g1 — Sidebar · Logo · Botones · Headers
          mid: '#A82035',       // g3 — Sello IA · Badges · Elementos clave
          light: '#C4384D',
          pale: '#F0D4D8',      // gp — Bordes pálidos
          faint: '#F9ECEE',     // gu — Fondos de estado · Tags · Highlights
          border: '#F0D4D8',
        },
        // Beige — protagonista
        'off-white': '#F7F3ED',  // b1 — Canvas / fondo de página
        cream: '#FDFAF7',        // wh — Superficies activas / cards principales
        sand: '#EDE7DE',         // b2 — Cards secundarios / separadores
        // Neutrales mapeados al brandbook (Tinta + Mut)
        neutral: {
          50: '#F7F3ED',         // b1
          100: '#EDE7DE',        // b2
          200: '#D9CFBF',        // b3 — Bordes
          300: '#B8A990',        // bd — Bordes oscuros
          400: '#A89888',
          500: '#8A7070',        // mut — Texto muted
          700: '#4A3038',        // ink2 — Texto medio
          900: '#2A1A1E',        // ink — Texto principal
        },
        status: {
          'green': '#1A6B4A',
          'green-bg': '#E8F5EF',
          'orange': '#A05A00',
          'orange-bg': '#FFF4E0',
          'blue': '#1A5080',
          'blue-bg': '#E5EFF8',
          'red': '#8B1A1A',
          'red-bg': '#F7E8E8',
        },
      },
      fontFamily: {
        // Lato para todo — titulos usan font-bold (700) o font-black (900)
        sans: ['Lato', 'system-ui', 'sans-serif'],
        display: ['Lato', 'system-ui', 'sans-serif'],
        mono: ['"DM Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '1rem' }],
      },
      borderRadius: {
        DEFAULT: '0.625rem',
        sm: '0.4375rem',
      },
      boxShadow: {
        soft: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        md: '0 4px 12px rgba(0,0,0,0.08), 0 2px 4px rgba(0,0,0,0.04)',
        'garnet-glow': '0 4px 16px rgba(139,26,43,0.35)',
      },
      width: {
        sidebar: '228px',
      },
      height: {
        topbar: '58px',
      },
      letterSpacing: {
        upper: '0.08em',
      },
    },
  },
  plugins: [],
}

export default config
