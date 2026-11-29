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
        // Oro metalizado para TEXTO SOBRE FONDO CLARO.
        //
        // El `oro-texto` normal tiene un brillo casi blanco en el
        // centro (#FFF6DC) que funciona sobre el teal del menu y
        // desaparece sobre la crema. Comprobado en pantalla: un 73%
        // en `oro-texto` sobre #FDFAF7 no se lee. Este mantiene el
        // metal pero sin pasar del #C9A55B en el punto mas alto.
        'oro-tinta':
          'linear-gradient(92deg,#7A5410 0%,#A67A2C 24%,#C9A55B 50%,#A67A2C 76%,#7A5410 100%)',
        // Metales para TEXTO PEQUEÑO sobre fondo claro.
        //
        // Los metalizados normales llevan un brillo casi blanco en el
        // centro. En una superficie eso es el reflejo, pero en una
        // cifra de diez pixeles se come el trazo y no se lee. Estos
        // mantienen el metal sin pasar del tono medio.
        'verde-tinta':
          'linear-gradient(96deg,#0E1A19 0%,#244B4B 30%,#3F7E7C 50%,#244B4B 70%,#0E1A19 100%)',
        'rojo-tinta':
          'linear-gradient(96deg,#4A0B0B 0%,#8E1E1E 30%,#C13030 50%,#8E1E1E 70%,#4A0B0B 100%)',
        // Rojo metalizado, el punto de los directos. Es el rojo de
        // grabando, y por eso solo se usa ahi: si aparece en otro
        // sitio deja de significar algo.
        'metal-rojo':
          'linear-gradient(135deg,#5E0E0E 0%,#A92727 24%,#E24A4A 46%,#F79A9A 54%,#C13030 68%,#7A1414 86%,#4A0B0B 100%)',
        // Verde metalizado del escalon 11.10K. Mismo esqueleto que el
        // oro y el negro para que los tres podios se lean como una
        // familia y no como tres adornos distintos.
        'metal-verde':
          'linear-gradient(135deg,#12201F 0%,#244B4B 20%,#3A7A7A 40%,#8FC2C2 50%,#3A7A7A 60%,#244B4B 80%,#12201F 100%)',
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
