'use client'

/**
 * LA RED DE SEGURIDAD.
 *
 * Una clienta rellenó once pasos, le falló el guardado, refrescó y se
 * quedó en blanco. Tuvo que volver a escribirlo todo. Esto existe para
 * que eso no pueda repetirse en ninguna pantalla, ni en las que
 * todavía no están escritas.
 *
 * QUÉ HACE, en una frase: todo lo que se teclea queda copiado en el
 * propio navegador al instante, y si al volver el texto no está donde
 * lo dejó, se le ofrece recuperarlo.
 *
 * CÓMO, y por qué así:
 *
 * · Escucha en el documento entero, en fase de captura. No hay que
 *   acordarse de enchufar nada en cada pantalla nueva: entra sola.
 * · Guarda en `localStorage`, que es del navegador y sobrevive a un
 *   refresco, a cerrar la pestaña y a que se caiga la conexión. No
 *   viaja a ningún sitio, así que no depende de que el servidor
 *   responda, que es justo lo que falló aquella vez.
 * · NO restaura sola nunca. Enseña una barra y restaura solo si la
 *   persona la pulsa. Meter texto en un campo sin que nadie lo pida es
 *   otra forma de perder trabajo, la contraria.
 * · Cuando lo que hay en pantalla coincide con el borrador, el
 *   borrador se borra: significa que el guardado de verdad funcionó y
 *   la copia ya no pinta nada.
 *
 * Esto NO sustituye a que cada pantalla guarde bien. Es la red de
 * debajo del trapecio, no el trapecio.
 */

import { useCallback, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

/** Cuánto vive un borrador sin recuperar. Pasados tres días, estorba. */
const CADUCA = 3 * 24 * 60 * 60 * 1000
const LLAVE = 'wildmap:borrador:'

interface Borrador {
  texto: string
  cuando: number
}

/** Los campos donde nadie escribe su trabajo, y que no interesa copiar. */
function seIgnora(el: HTMLElement): boolean {
  // Escotilla para apagarla en un campo concreto: data-sin-red="true".
  if (el.dataset.sinRed === 'true') return true
  const t = el as HTMLInputElement
  if (t.type && ['password', 'email', 'hidden', 'file', 'checkbox', 'radio', 'submit'].includes(t.type)) {
    return true
  }
  // Buscadores y filtros: lo que se escribe ahí no es trabajo de nadie.
  const pistas = `${t.name ?? ''} ${t.id ?? ''} ${t.placeholder ?? ''}`.toLowerCase()
  return /buscar|search|filtro|filter/.test(pistas)
}

/**
 * EL NOMBRE DEL CAJÓN.
 *
 * Tiene que ser el mismo al volver a la pantalla y distinto para cada
 * caja. Se construye con la ruta y con lo que identifique al campo, y
 * si no lleva nada, con su sitio entre los de su clase. No es perfecto
 * y por eso nunca se restaura solo: si señalase mal, lo peor que pasa
 * es que se ofrezca un texto que no era, y se ignora.
 */
function cajasDeLaPagina(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll('textarea, input, [contenteditable="true"]'),
  ) as HTMLElement[]
}

/**
 * EL NOMBRE DEL CAJÓN, UNO SOLO.
 *
 * Pasa por el mismo mapa que usa el resto: si el de escribir y el de
 * recuperar contaran distinto, la copia se guardaría con un nombre y
 * se buscaría con otro, y no aparecería nunca.
 */
function nombreDelCajon(el: HTMLElement, ruta: string): string | null {
  return nombresDeLaPagina(cajasDeLaPagina(), ruta).get(el) ?? null
}

/**
 * TODOS LOS NOMBRES DE UNA PASADA.
 *
 * Recorre la lista una vez llevando la cuenta por etiqueta, en vez de
 * volver a recorrer el documento por cada caja sin nombre propio.
 */
function nombresDeLaPagina(
  cajas: HTMLElement[],
  ruta: string,
): Map<HTMLElement, string> {
  const cuenta = new Map<string, number>()
  const salida = new Map<HTMLElement, string>()
  for (const el of cajas) {
    const t = el as HTMLInputElement
    const propio = t.name || t.id || t.getAttribute('aria-label') || t.placeholder || ''
    const n = cuenta.get(t.tagName) ?? 0
    cuenta.set(t.tagName, n + 1)
    salida.set(
      el,
      propio
        ? `${LLAVE}${ruta}|${t.tagName}|${propio}`
        : `${LLAVE}${ruta}|${t.tagName}|#${n}`,
    )
  }
  return salida
}

function leer(cajon: string): Borrador | null {
  try {
    const crudo = localStorage.getItem(cajon)
    if (!crudo) return null
    const b = JSON.parse(crudo) as Borrador
    if (!b?.texto || Date.now() - b.cuando > CADUCA) {
      localStorage.removeItem(cajon)
      return null
    }
    return b
  } catch {
    return null
  }
}

function hace(cuando: number): string {
  const min = Math.round((Date.now() - cuando) / 60000)
  if (min < 1) return 'hace un momento'
  if (min < 60) return `hace ${min} min`
  const horas = Math.round(min / 60)
  if (horas < 24) return `hace ${horas} h`
  return `hace ${Math.round(horas / 24)} días`
}

export function RedDeSeguridad() {
  const ruta = usePathname()
  const [rescate, setRescate] = useState<{ cajon: string; b: Borrador } | null>(null)

  /** Copia al vuelo lo que se escriba en cualquier caja de la página. */
  useEffect(() => {
    const alEscribir = (ev: Event) => {
      const el = ev.target as HTMLElement | null
      if (!el) return
      const esCaja =
        el.tagName === 'TEXTAREA' ||
        (el.tagName === 'INPUT' && !seIgnora(el)) ||
        el.getAttribute('contenteditable') === 'true'
      if (!esCaja) return
      if (el.tagName === 'INPUT' && seIgnora(el)) return

      const texto =
        el.getAttribute('contenteditable') === 'true'
          ? (el as HTMLElement).innerText
          : (el as HTMLInputElement).value
      const cajon = nombreDelCajon(el, ruta)
      if (!cajon) return

      try {
        if (texto.trim()) {
          localStorage.setItem(cajon, JSON.stringify({ texto, cuando: Date.now() }))
        } else {
          localStorage.removeItem(cajon)
        }
      } catch {
        // Sin sitio o en modo privado. No es motivo para romper nada.
      }
    }

    document.addEventListener('input', alEscribir, true)
    return () => document.removeEventListener('input', alEscribir, true)
  }, [ruta])

  /**
   * Al entrar en una pantalla, mira si quedó algo escrito que no está.
   * Espera un poco: el contenido del servidor tiene que estar pintado
   * antes de poder compararlo, o se ofrecería recuperar lo que ya está.
   */
  const revisar = useCallback(() => {
    let encontrado: { cajon: string; b: Borrador } | null = null
    const cajas = Array.from(
      document.querySelectorAll('textarea, input, [contenteditable="true"]'),
    ) as HTMLElement[]

    // Los nombres, calculados de una vez.
    //
    // Antes esto llamaba a nombreDelCajon por cada caja, y esa función
    // recorre el documento entero cuando la caja no tiene nombre
    // propio. Con veinticinco cajas eran veinticinco recorridos: en la
    // pantalla de Calentamiento se notaba.
    const nombres = nombresDeLaPagina(cajas, ruta)

    for (const el of cajas) {
      if (el.tagName === 'INPUT' && seIgnora(el)) continue
      const cajon = nombres.get(el)
      if (!cajon) continue
      const b = leer(cajon)
      if (!b) continue

      const actual =
        el.getAttribute('contenteditable') === 'true'
          ? el.innerText
          : (el as HTMLInputElement).value

      // Está guardado de verdad: fuera la copia.
      if (actual.trim() === b.texto.trim()) {
        try {
          localStorage.removeItem(cajon)
        } catch {}
        continue
      }
      // Hay algo escrito que no está en pantalla. Se ofrece, no se mete.
      if (!encontrado) encontrado = { cajon, b }
    }
    setRescate(encontrado)
  }, [ruta])

  useEffect(() => {
    const t = setTimeout(revisar, 1200)
    return () => clearTimeout(t)
  }, [revisar])

  const recuperar = () => {
    if (!rescate) return
    const cajas = Array.from(
      document.querySelectorAll('textarea, input, [contenteditable="true"]'),
    ) as HTMLElement[]
    const nombres = nombresDeLaPagina(cajas, ruta)
    for (const el of cajas) {
      if (nombres.get(el) !== rescate.cajon) continue
      if (el.getAttribute('contenteditable') === 'true') {
        el.innerText = rescate.b.texto
      } else {
        const caja = el as HTMLInputElement
        // El asignador nativo, para que React se entere del cambio.
        const prototipo =
          caja.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
        const set = Object.getOwnPropertyDescriptor(prototipo, 'value')?.set
        set?.call(caja, rescate.b.texto)
        caja.dispatchEvent(new Event('input', { bubbles: true }))
      }
      el.focus()
      break
    }
    setRescate(null)
  }

  const descartar = () => {
    if (rescate) {
      try {
        localStorage.removeItem(rescate.cajon)
      } catch {}
    }
    setRescate(null)
  }

  if (!rescate) return null

  return (
    <div className="fixed bottom-5 left-1/2 z-50 w-[min(560px,calc(100vw-2rem))] -translate-x-1/2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-neutral-200 bg-white px-5 py-4 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.35)]">
        <div className="min-w-[200px] flex-1">
          <p className="text-[13px] font-bold text-neutral-900">
            Guardamos lo que escribiste {hace(rescate.b.cuando)}
          </p>
          <p className="mt-0.5 truncate text-[12.5px] text-neutral-500">
            &ldquo;{rescate.b.texto.slice(0, 90)}
            {rescate.b.texto.length > 90 ? '…' : ''}&rdquo;
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={recuperar}
            className="rounded-full bg-neutral-900 px-4 py-2 text-[12px] font-bold uppercase tracking-[0.14em] text-white"
          >
            Recuperarlo
          </button>
          <button
            type="button"
            onClick={descartar}
            className="rounded-full border border-neutral-200 px-4 py-2 text-[12px] font-semibold text-neutral-500 hover:text-neutral-900"
          >
            No hace falta
          </button>
        </div>
      </div>
    </div>
  )
}
