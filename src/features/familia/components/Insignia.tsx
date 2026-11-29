import type { FichaSalvaje } from '../tipos'

/**
 * LAS CUATRO INSIGNIAS DEL CAMINO SALVAJE.
 *
 *   Blanca   empezó el camino. Su punto cero.
 *   Verde    ya lanzó, todavía no ha vendido.
 *   Oro      ya tiene ventas.
 *   Negra    Líder Salvaje, pasó de los 10.000 €.
 *
 * Todas son el mismo sello: un disco de metal con un filo de luz
 * arriba y una marca dentro. Lo único que cambia es el metal. Cuatro
 * formas distintas se leerían como cuatro cosas distintas; el mismo
 * sello en cuatro metales se lee como una escalera, que es lo que es.
 *
 * La marca de dentro no es decorativa: el punto es el arranque, la
 * flecha es el lanzamiento, el rombo es la venta y la estrella es la
 * misma con la que termina el mapa del camino.
 */

export type Nivel = 'blanca' | 'verde' | 'oro' | 'negra'

const METALES: Record<
  Nivel,
  { fondo: string; marca: string; brillo: string; titulo: string; glifo: string }
> = {
  blanca: {
    fondo:
      'linear-gradient(140deg,#B9B4AA 0%,#E8E4DC 26%,#FFFFFF 48%,#DAD5CB 68%,#A9A49A 100%)',
    marca: '#6B6459',
    brillo: 'rgba(255,255,255,0.9)',
    titulo: 'En el camino',
    glifo: '·',
  },
  verde: {
    fondo:
      'linear-gradient(140deg,#12201F 0%,#244B4B 24%,#3F7E7C 46%,#8FC2C2 54%,#2C5C5B 72%,#12201F 100%)',
    marca: '#EAF3F2',
    brillo: 'rgba(249,229,172,0.42)',
    titulo: 'Ya ha lanzado',
    glifo: '▲',
  },
  oro: {
    fondo:
      'linear-gradient(140deg,#7A5410 0%,#B8873C 22%,#E4C169 44%,#F9E5AC 54%,#B8873C 76%,#7A5410 100%)',
    marca: '#3A2705',
    brillo: 'rgba(255,251,235,0.75)',
    titulo: 'Con ventas',
    glifo: '◆',
  },
  negra: {
    fondo:
      'linear-gradient(140deg,#08080A 0%,#2A2A30 24%,#5A5A62 46%,#8A8A92 54%,#2A2A30 76%,#08080A 100%)',
    marca: '#F2E7C6',
    brillo: 'rgba(249,229,172,0.5)',
    titulo: 'Líder Salvaje',
    glifo: '★',
  },
}

/**
 * El nivel sale de los datos, nadie lo concede a mano.
 *
 * El orden importa: se mira de arriba abajo y gana el primero que se
 * cumple. Quien pasó de los diez mil no vuelve a ser "con ventas"
 * porque un trimestre facture menos.
 */
export function nivelDe(f: Pick<FichaSalvaje, 'facturado' | 'lanzamientos'>): Nivel {
  const facturado = f.facturado ?? 0
  if (facturado >= 10_000) return 'negra'
  if (facturado > 0) return 'oro'
  if (f.lanzamientos > 0) return 'verde'
  return 'blanca'
}

/**
 * El metal de un nivel, para pintarlo fuera de la insignia.
 *
 * Lo usa el mapa del camino: la marca de cada módulo superado va del
 * color de la insignia que tiene esa persona, así que su camino entero
 * cambia de metal cuando ella sube de nivel.
 */
export const metalDe = (n: Nivel) => ({ fondo: METALES[n].fondo, marca: METALES[n].marca })

/** El nombre de cada insignia, para poder decirlo fuera del dibujo. */
export const NOMBRE_NIVEL: Record<Nivel, string> = {
  blanca: 'En el camino',
  verde: 'Ya ha lanzado',
  oro: 'Con ventas',
  negra: 'Líder Salvaje',
}

export function Insignia({ nivel, tamano = 22 }: { nivel: Nivel; tamano?: number }) {
  const m = METALES[nivel]
  return (
    <span
      title={m.titulo}
      aria-label={m.titulo}
      className="inline-flex flex-shrink-0 items-center justify-center rounded-full align-middle"
      style={{
        width: tamano,
        height: tamano,
        backgroundImage: m.fondo,
        color: m.marca,
        fontSize: tamano * 0.42,
        lineHeight: 1,
        // El filo de luz arriba y la sombra dentro abajo son lo que
        // convierten un círculo de color en una pieza de metal.
        boxShadow: `inset 0 1px 0 ${m.brillo}, inset 0 -1px 2px rgba(0,0,0,0.35), 0 1px 2px rgba(10,10,11,0.28)`,
      }}
    >
      {m.glifo}
    </span>
  )
}

/**
 * LA LEYENDA, bajo el mapa del camino.
 *
 * Cuatro sellos en una línea y su nombre al lado. Sin recuadro, sin
 * título y sin explicar cada uno: si hay que explicarlas, no valen.
 *
 * Va aquí y no en Los Salvajes porque es donde se mira el progreso.
 * Las insignias son la versión corta del mapa: el mapa dice por dónde
 * vas, la insignia dice quién eres ya.
 */
const ESCALERA: { nivel: Nivel; texto: string }[] = [
  { nivel: 'blanca', texto: 'En el camino' },
  { nivel: 'verde', texto: 'Ya ha lanzado' },
  { nivel: 'oro', texto: 'Con ventas' },
  { nivel: 'negra', texto: 'Líder Salvaje' },
]

export function LeyendaInsignias() {
  return (
    <ul className="mt-3 flex flex-wrap items-center gap-x-7 gap-y-2 px-1">
      {ESCALERA.map(({ nivel, texto }) => (
        <li key={nivel} className="flex items-center gap-2">
          <Insignia nivel={nivel} tamano={17} />
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-neutral-400">
            {texto}
          </span>
        </li>
      ))}
    </ul>
  )
}
