import Image from 'next/image'

/**
 * EL SELLO 11.10K · el cierre de todas las páginas de formación.
 *
 * Antes era el texto "11.10K" pintado con un degradado. Ahora es el
 * logo de verdad, el mismo que usa Rubén fuera de la plataforma.
 *
 * Se sirve reducido a 420px y no el original de 1139: bajar de golpe
 * en el navegador endurece los bordes del oro y lo hace parecer más
 * contrastado de lo que es.
 *
 * Sutil a propósito: aire por arriba y un filete que lo separa. Es una
 * firma, no un titular, y aparece once veces.
 */
export function Sello() {
  return (
    <div className="mt-16 flex flex-col items-center gap-3.5 border-t border-neutral-200 pt-10">
      <Image
        src="/marca/sello-1110k-420.png"
        alt="11.10K"
        width={132}
        height={35}
        quality={95}
      />
      <span className="text-[9.5px] font-semibold uppercase tracking-[0.28em] text-neutral-400">
        Emprendimiento Salvaje
      </span>
    </div>
  )
}
