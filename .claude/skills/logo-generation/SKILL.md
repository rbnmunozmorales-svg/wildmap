---
name: logo-generation
description: |
  Generar 5 propuestas de logo profesionales con carácter — monogramas
  elegantes, logotipos tipográficos con personalidad, símbolos abstractos
  y composiciones intencionales. NUNCA tipografías planas. Pensado para
  el paso 3 de 8 del onboarding (Logo) en WildsLaunch. Activar cuando se
  generen logos desde el LogoBlock o cuando el usuario pida "regenerar
  logo", "logo nuevo", "más opciones de logo".
  Triggers: logo, generar logo, propuesta de logo, monograma, branding,
  isotipo, imagotipo, regenerar logo.
allowed-tools: Read, Write, Edit, Bash, Glob
---

# Logo Generation — propuestas con carácter

> Skill aplicada al endpoint server `generateLogosWithAI` en
> `src/features/onboarding/services/generateLogosAI.ts`. Cada vez que
> el usuario pulsa "Generar propuestas" en el paso 3 del onboarding,
> el prompt enviado al modelo de imagen DEBE seguir las reglas de
> esta skill.

---

## Estilo visual obligatorio

**NUNCA** crear logos que sean simplemente el nombre del producto en
tipografía plana sin criterio. Cada propuesta DEBE pertenecer a una de
estas 4 categorías:

### 1. Monograma elegante

Iniciales del nombre entrelazadas o compuestas con geometría.

Referencias mentales:
- "MA" con corona → letras en serif clásico, símbolo encima
- "MEN'S" con líneas diagonales que cruzan
- "MAHOLI" con un diamante geométrico encima del nombre

Características:
- 1-3 caracteres iniciales como protagonistas
- Geometría limpia: círculo, diamante, cuadrado, triángulo
- Tipografía serif refinada o sans bold con kerning amplio
- El nombre completo aparece SECUNDARIO debajo en tipografía mucho
  más pequeña (≤30% del tamaño del monograma)

### 2. Logotipo tipográfico con personalidad

Tipografía con carácter propio — orgánica, manuscrita o con un detalle
único que la convierte en logo.

Referencias:
- "mora" en tipografía orgánica con curvas suaves
- "spicy" con un trazo manuscrito y energía
- "Aura" con una hoja sustituyendo una letra
- "Awakening" con un trazo que une la primera letra al resto

Características:
- 100% tipográfico pero NO genérico
- Una letra modificada o un detalle ornamental incrustado
- Espaciado y peso muy intencionales
- Mayúsculas, minúsculas o mixto según el carácter del nicho

### 3. Símbolo + nombre

Ícono **estilizado del sector** o abstracto-geométrico acompañado del
nombre en tipografía limpia.

Características:
- El símbolo PUEDE evocar el sector — pero siempre de forma minimal:
  silueta de una sola línea, geometría reducida, contorno limpio.
  Evitar ilustración fotorrealista o cartoon.
- Ejemplos válidos por sector:
  · educación canina → silueta minimal de perro de una línea, una
    huella estilizada, una pluma de correa abstracta
  · bienestar/yoga → onda, hoja simple, círculo concéntrico
  · finanzas → flecha ascendente abstracta, semilla geométrica
  · cocina/comida → llama estilizada, círculo plato, hoja de menta
  · animales en general → huella minimal, silueta orgánica
- También se admite símbolo 100% abstracto si el sector es ambiguo
  o el cliente prefiere distancia conceptual.
- Tipografía sans clean, peso medio o bold
- Composición vertical (símbolo arriba, nombre abajo) o lateral
  (símbolo izquierda, nombre derecha)
- El símbolo debe poder funcionar SOLO como avatar o favicon

### 4. Composición de letras con forma

Las letras del nombre forman una figura o estructura reconocible.

Referencia: "GIMI" donde las letras se entrelazan formando un patrón
geométrico continuo.

Características:
- Las letras NO están sueltas — se tocan, se alinean, se combinan
- Forma global cuadrada o circular
- Mismo peso y altura para todas las letras
- Espaciado mínimo o cero entre letras

---

## Reglas de composición

| Regla | Valor |
|---|---|
| Fondo | Blanco, negro, crema `#F0EBE1` o color primario de marca |
| Colores totales | Máximo 2 (primario + negro o blanco) |
| Efectos | NUNCA gradientes, sombras, brillos ni texturas |
| Proporciones | Cuadrado o vertical — NUNCA apaisado |
| Nombre | Siempre presente, pero NUNCA único elemento |
| Espaciado | Generoso, composición respirada |

---

## Inputs que recibe la skill

```ts
interface LogoGenerationInput {
  nombre_producto: string         // Ej: "Conexión Canina"
  color_primario: string          // Hex: "#6B1A1A"
  color_secundario: string        // Hex: "#F1E8DC"
  estilo_preferido?:              // Default: "aleatorio"
    | 'monograma'
    | 'tipografico'
    | 'simbolo'
    | 'composicion'
    | 'aleatorio'
  sector: string                  // Ej: "educación canina", "bienestar"
}
```

## Output esperado

5 URLs de imagen (subidas a Storage de Supabase, bucket
`wildslaunch-assets`), cada una en una categoría DISTINTA:

```ts
{
  urls: string[]   // 5 elementos
  styles: string[] // ["monograma","tipografico","simbolo","composicion","tipografico"]
}
```

Si el usuario indica `estilo_preferido !== 'aleatorio'`, las 5
propuestas siguen ese estilo con variantes internas (distinto kerning,
distintos elementos geométricos, etc.).

---

## Plantilla de prompt para el modelo

Por cada una de las 5 propuestas, construir el prompt así:

```
Minimal professional logo for "[nombre_producto]", a [sector] brand.

STYLE: [categoría elegida — ver descripción detallada abajo].

COLOR PALETTE: only [color_primario] and [white | black | crema #F0EBE1]
— NO other colors. NO gradients, NO shadows, NO textures, NO 3D effects.

COMPOSITION: square 1:1 aspect ratio. Generous breathing space around
the logo. High contrast. Vector-quality flat design.

TYPOGRAPHY: the brand name "[nombre_producto]" must be readable,
correctly spelled, and rendered with clean professional typography
that matches the chosen style.

CONSTRAINTS:
- NO photographs, NO 3D rendering, NO realistic illustrations
- NO mockups, NO frames, NO watermarks, NO signatures
- NO tagline beyond the brand name (unless the style explicitly
  includes a small tagline ≤4 words underneath)
- The output is the logo only — no surrounding context

Output: only the generated logo image, no explanation.
```

### Bloques de estilo a inyectar

#### Monograma elegante

```
Style: elegant monogram. Use the initials [PRIMERA_LETRA + última si hay]
as the primary visual element, set in refined serif typography or bold
sans with wide kerning. Add a subtle ornament above or surrounding the
initials — preferably a small element that evokes the sector (a tiny
crown for premium brands, a paw print or leash arc for dog niches, a
leaf for wellness, a flame for energy/cooking, a wave for water/calm)
OR a pure geometric shape (circle, diamond, triangle, line) when the
sector is abstract. Place the full brand name in much smaller secondary
typography below (max 30% of the monogram size).
```

#### Logotipo tipográfico con personalidad

```
Style: distinctive typographic wordmark. Render the brand name in a
typeface with character — could be organic, hand-lettered, or have one
modified letter that becomes the visual signature (a leaf replacing a
dot, an extended terminal, a custom ligature). Intentional spacing and
weight. The wordmark IS the logo — no separate icon.
```

#### Símbolo + nombre

```
Style: minimal stylized symbol + wordmark. Design a clean icon that
visually evokes the sector — single-line silhouette, simplified geometric
shape, or abstract mark hinting at the niche. NOT photorealistic, NOT
cartoon, but the sector connection should be readable. If the sector is
"educación canina" or "perros", use a minimal one-line dog silhouette,
a simplified paw print, or a stylized leash curve. If the sector is
"bienestar" or "yoga", use a leaf, wave or concentric circle. If the
sector is ambiguous or the brand wants distance from the niche, fall back
to a pure geometric abstract mark.

Pair the symbol with the brand name in clean sans-serif typography.
Vertical layout (symbol above name) or lateral (symbol left, name right).
The symbol should work standalone as an avatar or favicon.
```

#### Composición de letras con forma

```
Style: lettermark composition where letters of the brand name form a
single geometric structure. Letters touch, align or interlock. All
letters share the same weight and height. Overall shape should fit
inside a square or circle. Minimal or zero spacing between letters.
```

---

## Implementación en el codebase

El servicio que aplica esta skill es:

```
src/features/onboarding/services/generateLogosAI.ts
```

La skill ya está parcialmente implementada vía la constante
`LOGO_STYLES` y la función `buildLogoPrompt`. Para alinearla
completamente con esta skill:

1. Reemplazar `LOGO_STYLES` por las 4 categorías documentadas
2. Reemplazar `buildLogoPrompt` por la plantilla completa de arriba
3. Aceptar el parámetro `sector` como input adicional
4. Garantizar 5 propuestas, cada una con un `style` distinto

---

## Activación

Esta skill se activa automáticamente cada vez que `generateLogosWithAI`
se invoca desde:

- `src/features/onboarding/components/blocks/LogoBlock.tsx` — botón
  "Generar propuestas" en el paso 3 del onboarding
- Cualquier botón "Regenerar logo" en el editor de marca posterior
- Llamadas desde brandbook-generation cuando necesite regenerar el
  logo final con otra paleta

---

## Auto-blindaje

| Error | Fix | Documentado |
|---|---|---|
| Logos quedan como tipografía plana sin carácter | Inyectar SIEMPRE las 4 categorías y rotar entre ellas | esta skill |
| Logos con gradientes o sombras | Reglas explícitas en el prompt: NO gradients, NO shadows | esta skill |
| Símbolo del logo demasiado literal (cara de perro, persona) | Bloque "Símbolo + nombre" exige ABSTRACT, NEVER literal | esta skill |

---

*Skill v1 — 2026-05-03 — alineada con feedback "logos con carácter, no tipografía plana sin criterio".*
