import type { Config } from 'tailwindcss'

/**
 * Brandbook Salvaje v1.0
 *  - Beige protagonista (70%): F7F3ED canvas / FDFAF7 surfaces / EDE7DE secondary
 *  - Teal identidad (20%): 244B4B / 2F6262 / 3A7A7A  (verde de marca 11.10K)
 *  - Tinta y mut: 2A1A1E / 4A3038 / 8A7070
 *  - Fuente principal: Lato (300/400/700/900)
 *
 *  Base heredada de WildsLaunch (Anha Zuniga). Estado original congelado en el tag v1-anha.
 */
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Teal — acento de identidad (verde de marca 11.10K)
        salvaje: {
          DEFAULT: '#2F6262',   // g2 — Hover · Acentos · Bordes activos
          deep: '#244B4B',      // g1 — Sidebar · Logo · Botones · Headers
          mid: '#3A7A7A',       // g3 — Sello IA · Badges · Elementos clave
          light: '#5A9A9A',
          pale: '#C5DCDC',      // gp — Bordes pálidos
          faint: '#EDF5F5',     // gu — Fondos de estado · Tags · Highlights
          border: '#C5DCDC',
        },
        // ---- ESCALERA DE VALOR ----
        // Un color por escalon. Se usa en el menu lateral para que
        // el usuario vea de un vistazo que tiene abierto y que no.
        // Las secciones bloqueadas van en gris, nunca en su color.
        nivel: {
          // AURA DORADA · crea tu marca · oro
          marca: '#A67A2C',
          'marca-deep': '#8B6215',
          'marca-faint': '#FBF3E4',
          // Oro claro para texto sobre fondo oscuro. El #A67A2C se apaga
          // sobre el teal del menu.
          'marca-light': '#F4D47F',
          // Punto mas alto del oro metalizado, el brillo del degradado.
          'marca-brillo': '#F9E5AC',

          // 11.10K · monetiza tu marca · verde de marca
          monetiza: '#244B4B',
          'monetiza-deep': '#163333',
          'monetiza-faint': '#EDF5F5',

          // 11.100K · sistematiza tu negocio · negro metalizado
          sistematiza: '#1A1A1C',
          'sistematiza-deep': '#000000',
          'sistematiza-faint': '#F0F0F1',

          // Bloqueado
          cerrado: '#B8B2A8',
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
      backgroundImage: {
        // Negro metalizado del escalon 11.100K
        'metal-negro':
          'linear-gradient(135deg,#000000 0%,#2A2A2E 22%,#4A4A50 42%,#6B6B72 50%,#4A4A50 58%,#2A2A2E 78%,#000000 100%)',
        // Oro metalizado del escalon Aura Dorada
        // Oro metalizado horizontal, pensado para TEXTO pequeno. El
        // vertical de 135 grados se ve sucio en tipografia de 10px.
        'oro-texto':
          'linear-gradient(92deg,#C9A55B 0%,#F4D47F 26%,#FFF6DC 48%,#F4D47F 70%,#C9A55B 100%)',
        'metal-oro':
          'linear-gradient(135deg,#8B6215 0%,#B8873C 20%,#E4C169 40%,#F9E5AC 50%,#E4C169 60%,#B8873C 80%,#8B6215 100%)',
      },
      boxShadow: {
        soft: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        md: '0 4px 12px rgba(0,0,0,0.08), 0 2px 4px rgba(0,0,0,0.04)',
        'salvaje-glow': '0 4px 16px rgba(36, 75, 75, 0.35)',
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
