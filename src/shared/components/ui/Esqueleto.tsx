/**
 * Esqueleto de carga.
 *
 * Con la base de datos en Europa y el navegador en Lombok, cada
 * consulta cuesta ~1 segundo. Ese tiempo no se puede eliminar desde
 * el codigo, es distancia fisica.
 *
 * Lo que si se puede eliminar es la SENSACION de espera. Next.js
 * pinta este esqueleto en el instante en que pulsas, mientras los
 * datos siguen viajando. El clic responde al momento y el contenido
 * aterriza encima.
 *
 * En produccion, con el servidor junto a la base de datos, el
 * esqueleto apenas se vera. No sobra por eso: es lo que sostiene la
 * experiencia en conexiones lentas, que las tendran tus clientes.
 */
export function Esqueleto() {
  return (
    <div className="animate-pulse space-y-5 p-1" aria-busy="true" aria-live="polite">
      <div className="h-7 w-56 rounded-md bg-neutral-200/70" />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-lg border border-neutral-200/70 bg-neutral-100/60" />
        ))}
      </div>

      <div className="space-y-2.5">
        <div className="h-4 w-full rounded bg-neutral-200/60" />
        <div className="h-4 w-11/12 rounded bg-neutral-200/60" />
        <div className="h-4 w-8/12 rounded bg-neutral-200/60" />
      </div>

      <div className="h-40 rounded-lg border border-neutral-200/70 bg-neutral-100/50" />
    </div>
  )
}
