import Link from 'next/link'

/**
 * WHATSAPP · pantalla honesta de "todavía no está conectado".
 *
 * Antes había un código QR FALSO: una cuadrícula aleatoria en SVG
 * "para que visualmente parezca un QR" (comentario textual del código
 * original), con un "Esperando conexión…" que no esperaba nada. Nunca
 * se simula una capacidad que no existe.
 *
 * Diseño: aire, jerarquía y una sola línea de oro. Sin cajas dentro de
 * cajas. Lo que separa secciones es el espacio y un filete, no un
 * borde más.
 */
export function WhatsappQRConnection() {
  return (
    <div className="flex min-h-[calc(100vh-14rem)] items-center justify-center px-4 py-12">
      <article className="w-full max-w-[560px] rounded-2xl border border-neutral-200/80 bg-cream px-10 py-11 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_40px_-12px_rgba(36,75,75,0.10)]">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
          Todavía no disponible
        </p>

        <h1 className="mt-5 text-[26px] font-bold leading-[1.25] tracking-[-0.015em] text-neutral-900">
          Conectar tu WhatsApp
          <br />
          está por construir
        </h1>

        <div className="mt-5 h-px w-12 bg-nivel-marca" />

        <p className="mt-5 text-[14.5px] leading-[1.7] text-neutral-600">
          La idea es que vincules tu número escaneando un código y gestiones
          las conversaciones de tu lanzamiento desde aquí.
        </p>
        <p className="mt-3 text-[14.5px] leading-[1.7] text-neutral-600">
          Todavía no funciona, y no vamos a enseñarte una pantalla que lo
          simule.
        </p>

        <section className="mt-9">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
            Qué falta
          </h2>
          <ul className="mt-4 space-y-3">
            {[
              'Un servidor propio que hable con WhatsApp',
              'Sus credenciales configuradas',
              'El aviso de buenas prácticas y el calentamiento de envíos',
            ].map((t) => (
              <li key={t} className="flex gap-3.5 text-[14px] leading-[1.6] text-neutral-700">
                <span className="mt-[9px] h-[3px] w-[3px] flex-shrink-0 rounded-full bg-neutral-400" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-9 border-t border-neutral-200/70 pt-8">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-nivel-marca-deep">
            Lo que sí puedes hacer hoy
          </h2>
          <p className="mt-4 text-[14.5px] leading-[1.7] text-neutral-700">
            Crea tu grupo a mano y pega el enlace de invitación. Es
            exactamente lo que hace falta para tu primer lanzamiento: tu
            página lleva al grupo, y el calentamiento ocurre dentro.
          </p>

          <Link
            href="/mi-lanzamiento/calentamiento"
            prefetch
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-salvaje-deep px-5 py-3 text-[13.5px] font-semibold text-white transition-all hover:bg-salvaje hover:shadow-[0_6px_20px_-6px_rgba(36,75,75,0.5)]"
          >
            Ir al plan de calentamiento
            <span aria-hidden className="text-[11px] opacity-70">
              →
            </span>
          </Link>
        </section>
      </article>
    </div>
  )
}
