# WildsLaunch — Design System ("ui-designer")

> Este documento es el **agente diseñador** de WildsLaunch. Cualquier
> decisión visual (colores, motion, tipografía, layout, jerarquía,
> componentes) se toma siguiendo estas reglas. Si una propuesta no
> encaja en este sistema, primero se actualiza este doc.
>
> Última revisión: 2026-06-13.

---

## Filosofía visual

**"Lujo silencioso con energía salvaje, materializado en cristal líquido."**

Desde jun 2026 toda la app usa **Liquid Glass** al estilo
Apple Sonoma / visionOS: superficies translúcidas con `backdrop-filter:
blur(20-26px)` sobre un gradiente cálido (`body` con tres radiales
cream + rose + garnet). Los bordes son blancos al 45% para que cojan
luz, las sombras son cálidas (warm shadow), y hay un `inset` en el
borde superior simulando reflejo.

- **Lujo silencioso** = composición sobria, mucho aire, tipografía con
  alma (Playfair Display), tonos terrosos (crema + granate).
- **Energía salvaje** = la marca nunca es plana. Hay siempre UN gesto
  que rompe la sobriedad: un blob ambiental, una palabra-acento en
  italic, un número gigante, un texto en marquee, una sección
  invertida (granate sobre crema o crema sobre granate profundo).
- **Profesional sin ser corporativo** = referente Linear, Mercury,
  Vercel, Attio. Refinado y con personalidad, NUNCA Bootstrap genérico.

---

## Paleta extendida

### Base (no se toca)

```
PAGE_BG            #F0EBE1   crema cálida (fondo principal)
GARNET_DEEP        #6B1A1A   granate profundo (textos y CTAs)
GARNET_BORDER      #7B2D2D   granate borde (1.5px solid)
GARNET_ROSE        #A85565   rosa garnet (acentos)
CARD_BG            #DCCFB4   crema cremoso (cards interiores)
SUBTITLE_GRAY      #5C5249   gris cálido (body secundario)
GARNET_INK         #2A1F1B   marrón tinta (body primario)
```

### Extensiones (nuevas, jun 2026)

```
DARK_GARNET        #1F0E0E   granate casi negro (secciones invertidas)
DARK_GARNET_SOFT   #2A1518   variante con más calor para gradientes
HAIRLINE           rgba(107,26,26,0.12)    bordes finos sobre crema
HAIRLINE_SOFT      rgba(107,26,26,0.08)    separadores aún más sutiles
HAIRLINE_DARK      rgba(255,235,210,0.12)  bordes finos sobre dark
WARM_GLOW          rgba(168, 85, 101, 0.40) halo cálido (CTAs en dark)
AMBIENT_BLOB_1     rgba(168, 85, 101, 0.35) blob ambiente rosa
AMBIENT_BLOB_2     rgba(107, 26, 26, 0.45)  blob ambiente granate
```

### Liquid Glass — tokens canónicos

```
GLASS_BG          rgba(253, 250, 247, 0.62)    cards estándar sobre cream
GLASS_BG_STRONG   rgba(253, 250, 247, 0.72)    cards con más opacidad
GLASS_BG_SOFT     rgba(253, 250, 247, 0.38)    cards subordinadas
GLASS_BG_DARK     rgba(31, 14, 14, 0.78)       cards invertidas (pricing pro)
GLASS_BORDER      rgba(255, 255, 255, 0.45)    borde luminoso estándar
GLASS_BORDER_DARK rgba(255, 235, 210, 0.18)    borde luminoso para dark
GLASS_INSET       inset 0 1px 0 rgba(255,255,255,0.65)  reflejo superior
GLASS_INSET_DARK  inset 0 1px 0 rgba(255,235,210,0.22)  reflejo dark
GLASS_SHADOW      0 12px 36px -12px rgba(107,20,38,0.12)
GLASS_SHADOW_DARK 0 18px 48px -16px rgba(0,0,0,0.45)
BLUR_STD          blur(20-22px) saturate(180%)
BLUR_SOFT         blur(14px) saturate(170%)
BLUR_STRONG       blur(24-26px) saturate(180%)
```

### Utility classes en globals.css

```
.glass            superficie translúcida estándar
.glass-strong     más opacidad para texto crítico
.glass-soft       superficie subordinada (tooltips internos)
.glass-dark       invertida (CTA premium, pricing pro)
.glass-dark-strong  más opacidad para titulares dark
.glass-inner      subcard dentro de glass card (con menos blur)
.glass-inner-dark
```

### Reglas de uso

| Contexto | Fondo | Texto principal | Texto secundario |
|---|---|---|---|
| Sección claro estándar | `#F0EBE1` | `GARNET_DEEP` | `SUBTITLE_GRAY` |
| Sección alterna (suave) | `#EAE3D2` | `GARNET_DEEP` | `SUBTITLE_GRAY` |
| **Sección invertida** | `DARK_GARNET` | `#F0EBE1` | `rgba(240,235,225,0.72)` |
| Card claro | `#FFFFFF` | `GARNET_INK` | `SUBTITLE_GRAY` |
| **Card invertido** | `GARNET_DEEP` | `#FFFFFF` | `rgba(255,255,255,0.78)` |

---

## Tipografía

### Familias

- **Playfair Display** (serif) — titulares, palabras-acento, números
  grandes. Pesos 400-900. Soporta italic.
- **Inter** (sans-serif) — body, navegación, botones, microcopy.

### Escala (modular, no fija)

```
HERO_XXL    clamp(3rem, 7vw, 5.5rem)      Hero del landing
HERO_XL     clamp(2.6rem, 6vw, 4.6rem)    Títulos de página
H1          clamp(2.2rem, 4.8vw, 3.4rem)
H2          clamp(1.9rem, 4vw, 2.6rem)
H3          1.25rem (20px)
BODY        15px / 1.55
SMALL       13px / 1.55
EYEBROW     11px uppercase tracking 0.14em
```

### Reglas de uso

- **NUNCA Caveat / script fonts decorativas.** Las palabras-acento se
  hacen con Playfair italic al mismo tamaño que el resto de la frase
  (no oversized).
- Hero titles: peso 600 max, kerning negativo `-0.025em`.
- Numbers grandes (stats, precios): Playfair 700, kerning `-0.03em`.

---

## Motion (framer-motion)

### Primitivas

```ts
const FADE_UP = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
}

const SCALE_IN = {
  initial: { opacity: 0, scale: 0.96 },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
}
```

### Reglas

- Usar `whileInView={{ once: true }}` para scroll-reveal.
- Stagger children: 0.08s entre items.
- **Blobs ambientales**: motion infinite muy lento (12-20s) con
  `repeat: Infinity, repeatType: 'mirror'`, opacidad max 0.4.
- **CTAs**: hover scale 1.02 + glow más intenso. Nunca shaking.
- **Mantra**: sin animación gratuita. Si una sección no necesita
  motion para entenderse, no se la metas.

---

## Patrones de sección

### A. Hero (siempre primero)

- Fondo: **dark gradient** (`DARK_GARNET → DARK_GARNET_SOFT`) o claro
  con blobs ambientales — alternable.
- 1 eyebrow (sparkle ✶ + texto small uppercase).
- Titular Playfair muy grande con 1 palabra-acento italic.
- Subtítulo body 16-17px, 2 líneas máximo.
- 2 CTAs (primario sólido + secundario outline).
- Microcopy de confianza 12px debajo.
- (Opcional) blobs animados al fondo.

### B. Section claro estándar

- Fondo `#F0EBE1` o `#EAE3D2`.
- Eyebrow + título + subtítulo.
- Contenido principal.
- Padding vertical: `py-24` (96px).

### C. Section invertida (dark)

- Fondo `DARK_GARNET`.
- Mismo layout pero texto claro.
- Border bottom/top: `HAIRLINE_DARK`.
- CTAs en blanco sobre granate (más glow).
- **No abusar**: máximo 2-3 secciones dark por landing. La alternancia
  es lo que crea ritmo.

### D. Bento grid (asimétrico)

- Rompe el ritmo del grid uniforme.
- Patrón clásico 6 items:
  - 1 hero card (col-span-2 row-span-2 o col-span-3)
  - 3 cards normales
  - 2 cards small/wide
- Cada card con: ícono, título, micro-descripción, opcionalmente un
  visual abstracto (gradiente, line-art).

### E. Marquee

- Texto/elementos en scroll horizontal infinito.
- Velocidad: 25-40s una vuelta.
- Pausa en hover (`onMouseEnter` → animation-play-state paused).
- Sin gradient masks en los bordes (que no se vea el "snap").

### F. Stats counter

- Números en Playfair 700, 56-80px.
- Etiqueta debajo en eyebrow 11px.
- Disposición: 3-4 columnas separadas por líneas verticales finas.

### G. Comparison card

- 2 columnas asimétricas:
  - Lado A: lo que se reemplaza (tachado, gris)
  - Lado B: WildsLaunch (granate, contraste)
- Flecha entre las dos.
- Total de ahorro como pill.

### H. Testimonial card

- Card con borde sutil + foto circular + 2 líneas de cita en Playfair
  italic + nombre/rol pequeño.
- Si no hay testimoniales reales, usar placeholder honesto: "Tu caso
  podría ser el primero. Te ayudamos a documentarlo."

### I. FAQ

- Acordeón limpio sobre fondo claro.
- Chevron SVG (no carácter ▾).
- Una pregunta abierta por defecto (la primera).

### J. CTA final con halo

- Sección dark.
- Titular grande centrado.
- 1 CTA gigante con glow `WARM_GLOW`.
- Microcopy debajo.

---

## Componentes reutilizables (a crear en src/features/marketing)

| Componente | Propósito |
|---|---|
| `<Eyebrow />` | Texto eyebrow consistente |
| `<SectionTitle size>` | H2 con clamp y Playfair |
| `<Accent>` | Palabra-acento Playfair italic |
| `<AmbientBlobs />` | Decoración ambiental para hero |
| `<MarqueeRow />` | Marquee horizontal infinito |
| `<StatCounter />` | Número grande + etiqueta |
| `<BentoCard />` | Card con icono + título + descripción + variante |
| `<TestimonialCard />` | Card de testimonio |
| `<CTAHaloButton />` | CTA con glow halo |

---

## NO hacer

- ❌ Emojis como decoración principal (✅ solo como íconos de info
  microscópicos en hints, nunca en hero o titulares).
- ❌ Script fonts tipo Caveat, Pacifico, etc.
- ❌ Más de 3 colores acento en la misma sección.
- ❌ Animaciones que distraen del CTA.
- ❌ Texto centrado en TODAS las secciones (es señal de pereza). Mezcla
  left-align y centrado.
- ❌ Cards con `rounded-3xl` everywhere — el radio se gradúa: 12px
  para cards normales, 16-18px para destacados, 24px solo para hero
  visuals.
- ❌ Drop shadows excesivos. Usar máx una shadow por elemento, con
  intensidad sutil.
- ❌ "Hecho con cariño" en footer. Tono profesional siempre.
