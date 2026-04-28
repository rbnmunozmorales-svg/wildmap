---
name: Muestras reales de web de captación
description: 13 screenshots + 1 PDF de la web de captación de "El Método" — referencia visual para Fase 3
type: reference
---

# Web de Captación — muestras reales del curso

**Ubicación:** `docs/Metodologia/WEB CAPTACION/`

**Contenido:**
- 13 PNGs (Captura de pantalla 2026-04-23 a las 9.16.*.png y 9.19.*.png)
- 1 PDF: `Web captacion el metodo.pdf`

## Uso en Fase 3 (Landing de captación publicable)

Cuando implemente el prompt `landing/prompts/captacion.ts`, usar estos archivos como:
1. **Referencia visual directa** de secciones, copy, estructura
2. **Patrones de conversión** que ya sabemos que funcionan en el ecosistema Emprendimiento Salvaje
3. **Combinar con** `15_Como Escribir anuncios ganadores.pdf` para la parte de copywriting
4. **Capturar patrones de UI** — disposición de hero, formulario, testimonios, features

## Leer imágenes con Claude Code

Las imágenes se pueden analizar directamente con la herramienta Read pasándoles el filepath absoluto. Al arrancar Fase 3, leer primero las de `9.16.*` (probablemente portada/hero) y luego `9.19.*` (secciones siguientes) en orden.

## Reglas de aplicación

- El layout del mockup `wilslaunch-mockup.html` sigue siendo el shell (sidebar + topbar)
- La sub-página `/landing` mostrará el builder con preview que imite esta estética
- Al **publicar** (slug público en `(public)/[slug]/page.tsx`), la landing real será un clon estructural de estos screenshots, personalizado con los colores/copy del usuario
