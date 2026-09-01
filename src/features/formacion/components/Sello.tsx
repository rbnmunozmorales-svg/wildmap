/**
 * EL SELLO 11.10K · el cierre de la página.
 *
 * Va en código y no como imagen a propósito: sale nítido a cualquier
 * tamaño, pesa cero y se ve igual en pantalla y en papel. Si Rubén
 * guarda el logo en PNG, se cambia por una etiqueta de imagen y ya.
 *
 * Sutil: aire por arriba, un filete que lo separa, y el oro solo en la
 * palabra. No compite con nada de la pantalla.
 */
export function Sello() {
  return (
    <div className="mt-16 flex flex-col items-center gap-3 border-t border-neutral-200 pt-10">
      <span
        className="bg-clip-text font-display text-[26px] font-black tracking-[0.02em] text-transparent"
        style={{
          backgroundImage:
            'linear-gradient(135deg,#8B6215 0%,#C79B4A 30%,#F4D47F 48%,#C79B4A 66%,#8B6215 100%)',
        }}
      >
        11.10K
      </span>
      <span className="text-[9.5px] font-semibold uppercase tracking-[0.28em] text-neutral-400">
        Emprendimiento Salvaje
      </span>
    </div>
  )
}
