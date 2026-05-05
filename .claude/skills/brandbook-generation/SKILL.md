---
name: brandbook-generation
description: |
  Generar el brandbook visual del cliente al finalizar el onboarding.
  No es un documento técnico — es una guía visual que muestra cómo se
  ve la marca en redes, contenido y comunicación. Inspira al cliente.
  Incluye portada, paleta, tipografía, moodboard 3x3 y aplicaciones
  (stories, post, email/landing). Activar tras finalizar el paso 8 del
  onboarding o cuando el usuario pida "ver brandbook", "generar manual
  de marca", "ver mi marca completa".
  Triggers: brandbook, manual de marca, brand book, brandbook visual,
  generar brandbook, ver mi marca, manual visual, identidad de marca.
allowed-tools: Read, Write, Edit, Bash, Glob
---

# Brandbook Generation — guía visual de la marca

> Skill que se invoca al cerrar el onboarding (post `finalizarOnboarding`).
> Genera un brandbook PDF/slides en una sola página con la identidad
> visual completa del lanzamiento del cliente.

---

## Concepto

> El brandbook NO es un documento técnico.
> Es una guía visual que muestra cómo se ve la marca en la vida real:
> en redes sociales, en contenido, en comunicación.
> Debe **inspirar al cliente, no abrumarlo con teoría**.

Por eso:
- 5 secciones máximo
- Sin párrafos de texto largos — solo etiquetas, hex y mockups
- Coherencia visual extrema: si la paleta es cálida y oscura, las
  imágenes del moodboard también
- Output exportable a PDF de UNA página o como conjunto de slides

---

## Estructura del brandbook (orden estricto)

### 1. PORTADA

- Logo elegido del paso 3 sobre fondo de color primario de marca
- Nombre del producto (Playfair Display, blanco o crema)
- Tagline = `resultado_prometido` resumido a 5 palabras (Lato italic,
  blanco al 80%)
- Esquinas inferiores: pequeño número de versión + fecha en mono

### 2. PALETA DE COLOR

- 4 colores en círculos o cuadrados redondeados (radius 16px):
  - Primario (`color_primario`)
  - Secundario (`color_secundario`)
  - Neutro 1 (derivado oscuro: 80% black mezclado con primario)
  - Neutro 2 (derivado claro: crema `#F0EBE1` o blanco off `#FAF7F0`)
- Bajo cada círculo: el código HEX en tipografía mono (`DM Mono`)
- Fondo de la sección: crema `#F0EBE1` o blanco
- Layout: 4 columnas en desktop, 2x2 en mobile

### 3. TIPOGRAFÍA

- **Tipografía principal** — display de los headlines (serif o sans
  según `estilo_visual`)
- **Tipografía secundaria** — cuerpo de texto largo (siempre Lato o
  Inter por legibilidad)
- Ejemplo de jerarquía mostrado en vivo:
  ```
  H1 — 48px / 1.05 line-height
  H2 — 32px / 1.15 line-height
  Párrafo — 14px / 1.6 line-height (Lato 400)
  ```
- Pares recomendados según `estilo_visual`:
  - `minimalista` → Inter / Inter
  - `editorial` → Playfair Display / Lato
  - `vibrante` → Space Grotesk / Inter
  - `elegante` → Cormorant Garamond / Lato
  - `orgánico` → Fraunces / Inter

### 4. MOODBOARD VISUAL

- Grid 3x3 (9 imágenes) o 2x4 (8 imágenes)
- Imágenes alineadas con `sector` y `avatar` del cliente
- Colores predominantes deben coincidir con la paleta de marca
- Estilo fotográfico coherente con `estilo_visual`:
  - `minimalista` → fondos neutros, mucho aire, productos centrados
  - `editorial` → composiciones cinemáticas, luz dramática, encuadres amplios
  - `vibrante` → colores saturados, energía, gente en movimiento
  - `elegante` → texturas suaves, cálido, joyería de detalles
  - `orgánico` → naturaleza, tonos tierra, manos, papel
- Generadas por OpenRouter Gemini con prompt que inyecta paleta + sector
- Referencias de feeling: sawa.pilates, AURA Studio, DELEYA, moodboard
  marrón cálido

### 5. APLICACIONES DE MARCA (mockups)

Tres mockups simples sobre fondo crema:

1. **Stories de Instagram** (9:16) — fondo color primario, logo
   centrado, tagline abajo, indicador de progreso de stories arriba
2. **Post cuadrado** (1:1) — composición editorial con tipografía
   primaria como protagonista + acento de color secundario
3. **Cabecera de email/landing** (16:6) — logo a la izquierda, navegación
   minimalista, fondo crema o blanco

---

## Inputs que recibe la skill

```ts
interface BrandbookGenerationInput {
  nombre_producto: string         // "Conexión Canina"
  logo_elegido: string            // URL del logo final del paso 3
  color_primario: string          // "#6B1A1A"
  color_secundario: string        // "#F1E8DC"
  sector: string                  // "educación canina"
  avatar: string                  // descripción del cliente ideal
  resultado_prometido: string     // frase Hormozi del paso 1 / propuesta
  estilo_visual:                  // determina tipografía y moodboard
    | 'minimalista'
    | 'editorial'
    | 'vibrante'
    | 'elegante'
    | 'orgánico'
}
```

---

## Reglas de estilo (no negociables)

| Regla | Valor |
|---|---|
| Coherencia tonal | Si la paleta es cálida-oscura, las fotos del moodboard también — NUNCA mezclar fríos con cálidos |
| Familias tipográficas | Máximo 2 |
| Colores totales | Máximo 4 incluyendo neutros |
| Output | PDF de una sola página o conjunto de imágenes exportables |
| Filename | `brandbook_[nombre_producto]_[YYYY-MM-DD].pdf` |
| Tamaño portada | A4 vertical (210x297mm) o slide 16:9 |

---

## Generación de imágenes del moodboard

Cada celda del grid se genera con OpenRouter Gemini Flash Image.
Prompt template:

```
Editorial lifestyle photograph for a [sector] brand.

PALETTE: dominant tones [color_primario] and warm cream/sand. NO bright
saturated colors outside the brand palette.

STYLE: [estilo_visual mapeado a:
  minimalista → "minimal, clean, spacious, neutral background"
  editorial → "cinematic, dramatic light, wide composition"
  vibrante → "high energy, saturated within palette, motion"
  elegante → "soft textures, warm light, intimate detail"
  orgánico → "natural, earthy, hands, paper, organic textures"
]

CONTEXT: [breve descripción de un escenario coherente con sector y
avatar — ej. "a calm dog in a sunlit park", "a person journaling at
dusk", "leather notebook on a wooden table"].

NO text overlays. NO logos. NO mockups. Just the photograph.
```

---

## Implementación en el codebase

Cuando se cree:
1. `src/features/brandbook/services/generateBrandbook.ts` — orquestador
   que recibe los inputs, genera 9 imágenes del moodboard en paralelo,
   compone el PDF con `pdf-lib` o `react-pdf`, lo sube a Supabase Storage
   bucket `wildslaunch-assets/brandbooks/`
2. `src/features/brandbook/components/BrandbookPreview.tsx` — visor
   in-app de las 5 secciones antes de exportar
3. `src/app/(main)/mi-marca/page.tsx` — ruta donde el cliente descarga
   o regenera secciones específicas

Hook de activación: tras
`finalizarOnboarding` en `src/features/onboarding/services/finalizarOnboarding.ts`
añadir un fire-and-forget de `generateBrandbook(...)` en background.

---

## Output esperado

```ts
{
  pdf_url: string                 // URL pública del PDF
  cover_url: string               // URL de la portada como imagen suelta
  moodboard_urls: string[]        // 9 URLs del moodboard
  palette: {
    primary: string
    secondary: string
    neutral_dark: string
    neutral_light: string
  }
  typography: {
    primary: string               // 'Playfair Display'
    secondary: string             // 'Lato'
  }
  generated_at: string            // ISO timestamp
}
```

Persistir en `launches.brandbook` (jsonb) para regeneraciones rápidas
sin reemitir a la IA.

---

## Auto-blindaje

| Error | Fix | Documentado |
|---|---|---|
| Moodboard con paleta incoherente (fotos brillantes en marca cálida) | El prompt fuerza explícitamente la paleta + tonos del estilo | esta skill |
| Brandbook técnico/aburrido | Solo 5 secciones visuales, NUNCA párrafos largos de teoría | esta skill |
| 3+ familias tipográficas | Limit hardcodeado a 2 en el componente preview | esta skill |
| Output no exportable | Composición vía `pdf-lib` con tamaño fijo A4 vertical o slide 16:9 | esta skill |

---

*Skill v1 — 2026-05-03 — output: brandbook PDF coherente, inspiracional, no técnico.*
