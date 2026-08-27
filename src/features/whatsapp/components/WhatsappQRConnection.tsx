import Link from 'next/link'

/**
 * WHATSAPP · pantalla honesta de "todavía no está conectado".
 *
 * ---------------------------------------------------------------
 *  QUÉ HABÍA AQUÍ ANTES, Y POR QUÉ SE HA QUITADO
 * ---------------------------------------------------------------
 * Un código QR FALSO. El componente generaba una cuadrícula aleatoria
 * en SVG "para que visualmente parezca un QR" (comentario textual del
 * código original), con un estado "Esperando conexión…" que no
 * esperaba nada porque no había ninguna sesión detrás.
 *
 * Eso es lo peor que puede tener un producto: algo que finge
 * funcionar. El cliente escanea, no pasa nada, y concluye que su
 * móvil falla. Nunca se muestra una interfaz que simula una
 * capacidad que no existe.
 *
 * Para que WhatsApp funcione de verdad hacen falta dos cosas que hoy
 * no están: un servidor de Evolution API y sus credenciales en
 * EVOLUTION_API_URL y EVOLUTION_API_KEY.
 *
 * Mientras tanto, esta pantalla dice la verdad y ofrece el camino que
 * sí funciona hoy: el grupo de WhatsApp por enlace de invitación.
 */
export function WhatsappQRConnection() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-xl border border-neutral-200 bg-cream p-7">
        <span className="inline-block rounded-full bg-neutral-200 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-600">
          Todavía no disponible
        </span>

        <h1 className="mt-3 text-[20px] font-bold text-neutral-900">
          Conectar tu WhatsApp está por construir
        </h1>

        <p className="mt-2.5 text-[14px] leading-[1.65] text-neutral-600">
          La idea es que vincules tu número escaneando un código y gestiones
          las conversaciones de tu lanzamiento desde aquí. Todavía no funciona
          y no vamos a enseñarte una pantalla que lo simule.
        </p>

        <div className="mt-5 rounded-lg border border-neutral-200 bg-white p-4">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-500">
            Qué falta para que funcione
          </h2>
          <ul className="mt-2 space-y-1.5 text-[13px] text-neutral-700">
            <li>· Un servidor propio que hable con WhatsApp</li>
            <li>· Sus credenciales configuradas en la aplicación</li>
            <li>· El aviso de buenas prácticas y el calentamiento de envíos</li>
          </ul>
        </div>

        <div className="mt-5 rounded-lg border border-salvaje/20 bg-salvaje-faint p-4">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje">
            Lo que sí puedes hacer hoy
          </h2>
          <p className="mt-2 text-[13px] leading-[1.6] text-neutral-700">
            Crea tu grupo de WhatsApp a mano y pega aquí el enlace de
            invitación. Es exactamente lo que hace falta para el primer
            lanzamiento: tu página lleva al grupo, y el calentamiento ocurre
            dentro.
          </p>
          <Link
            href="/mi-lanzamiento/calentamiento"
            prefetch
            className="mt-3 inline-flex rounded-md bg-salvaje px-3.5 py-2 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
          >
            Ir al plan de calentamiento
          </Link>
        </div>
      </div>
    </div>
  )
}
