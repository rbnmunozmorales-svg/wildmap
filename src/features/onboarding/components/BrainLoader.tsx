'use client'

import { useEffect, useMemo, useState } from 'react'

/**
 * Cerebro neuronal animado en SVG puro — para la pantalla "LA FÁBRICA ESTÁ
 * CONSTRUYENDO TU LANZAMIENTO" del onboarding.
 *
 * Diseño:
 *  · Silueta del cerebro construida con un único `path` curvo translúcido
 *    en granate `#7A1F2B` con stroke fino — se ve como un contorno suave.
 *  · 18 nodos (neuronas) distribuidos orgánicamente DENTRO del contorno.
 *  · Líneas de conexión entre nodos cercanos: ~22 conexiones, cada una con
 *    un dasharray + animación CSS que recorre la línea como impulso nervioso.
 *  · Cada nodo pulsa de 1.0 → 1.3 con delays aleatorios (calculados en
 *    `useEffect` para evitar diferencias SSR/CSR de hidratación).
 *  · Una partícula global recorre los paths de las conexiones, dando la
 *    sensación de "pensamiento activo".
 *
 * Sin dependencias externas. Tamaño del componente: 280×220 px.
 */

interface NodePos {
  x: number
  y: number
  r: number
  /** Delay aleatorio del pulso, en segundos. */
  pulseDelay: number
}

interface Connection {
  from: number
  to: number
  /** Delay aleatorio de la animación del impulso, en segundos. */
  delay: number
}

// Coordenadas pensadas dentro de un viewBox 280×220, alineadas a la silueta
// aproximada del cerebro (lóbulos superior/frontal/temporal/occipital).
// Si las muevo, ajustar también las conexiones.
const RAW_NODES: Array<[number, number, number]> = [
  // [x, y, r]
  [80, 60, 4.5],   // 0  frontal sup izq
  [110, 50, 5],    // 1  frontal sup der izq
  [145, 48, 5.5],  // 2  vértice
  [180, 52, 5],    // 3  frontal sup der
  [210, 62, 4.5],  // 4  parietal sup der
  [70, 95, 5],     // 5  temporal izq
  [105, 85, 4.5],  // 6  central izq sup
  [140, 80, 5],    // 7  centro
  [175, 86, 4.5],  // 8  central der sup
  [210, 100, 5],   // 9  temporal der
  [85, 130, 5.5],  // 10 central izq inf
  [125, 125, 4.5], // 11 hipocampo izq
  [160, 128, 5],   // 12 hipocampo der
  [195, 132, 5.5], // 13 central der inf
  [100, 165, 4.5], // 14 cerebelo izq sup
  [135, 170, 5],   // 15 cerebelo centro sup
  [170, 170, 5],   // 16 cerebelo centro der
  [200, 162, 4.5], // 17 cerebelo der sup
]

// Conexiones manualmente curadas — cada par (from, to) genera una línea
// recta entre los nodos. Elegidas para parecer una red neuronal coherente
// (no un caos): vecinos espaciales + algunas largas atravesando lóbulos.
const RAW_EDGES: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [1, 6], [2, 7], [3, 8], [4, 9],
  [5, 6], [6, 7], [7, 8], [8, 9],
  [5, 10], [6, 11], [7, 12], [8, 13], [9, 13],
  [10, 11], [11, 12], [12, 13],
  [10, 14], [11, 15], [12, 16], [13, 17],
  [14, 15], [15, 16], [16, 17],
  // Conexiones largas (atajos de pensamiento)
  [2, 12], [7, 15], [1, 10], [3, 13],
]

/**
 * Path SVG que dibuja la silueta aproximada del cerebro. Construido a mano
 * con curvas Bézier para que parezca orgánico.
 */
const BRAIN_OUTLINE = `
M 50 95
C 50 60, 80 25, 140 25
C 200 25, 230 60, 230 95
C 232 110, 230 130, 220 145
C 215 165, 205 185, 185 195
C 165 205, 140 205, 140 200
C 140 205, 115 205, 95 195
C 75 185, 65 165, 60 145
C 50 130, 48 110, 50 95
Z
`.trim().replace(/\s+/g, ' ')

export function BrainLoader({
  width = 280,
  height = 220,
}: {
  width?: number
  height?: number
}) {
  // Calculamos delays aleatorios SOLO en cliente para evitar mismatches SSR.
  // En el primer render servidor todos arrancan con delay 0 → animación
  // sincronizada, después en el cliente se reparten.
  const [randomized, setRandomized] = useState(false)
  const [delays, setDelays] = useState<{ nodes: number[]; edges: number[] }>(
    () => ({
      nodes: RAW_NODES.map(() => 0),
      edges: RAW_EDGES.map(() => 0),
    })
  )

  useEffect(() => {
    setDelays({
      nodes: RAW_NODES.map(() => Math.random() * 2.4),
      edges: RAW_EDGES.map(() => Math.random() * 3.2),
    })
    setRandomized(true)
  }, [])

  const nodes = useMemo<NodePos[]>(
    () =>
      RAW_NODES.map(([x, y, r], i) => ({
        x,
        y,
        r,
        pulseDelay: delays.nodes[i] ?? 0,
      })),
    [delays.nodes]
  )

  const connections = useMemo<Connection[]>(
    () =>
      RAW_EDGES.map(([from, to], i) => ({
        from,
        to,
        delay: delays.edges[i] ?? 0,
      })),
    [delays.edges]
  )

  return (
    <div
      className="brain-loader"
      style={{ width, height }}
      role="img"
      aria-label="Animación de cerebro neuronal pensando"
    >
      <svg
        viewBox="0 0 280 220"
        width={width}
        height={height}
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: 'block', overflow: 'visible' }}
      >
        {/* Silueta del cerebro */}
        <path
          d={BRAIN_OUTLINE}
          fill="none"
          stroke="#7A1F2B"
          strokeOpacity="0.18"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Halo suave detrás */}
        <path
          d={BRAIN_OUTLINE}
          fill="#7A1F2B"
          fillOpacity="0.04"
        />

        {/* Conexiones (líneas con pulso de impulso nervioso) */}
        {connections.map((c, i) => {
          const a = nodes[c.from]
          const b = nodes[c.to]
          // Longitud aproximada — usada para que el dasharray del impulso
          // luzca consistente sin importar qué tan larga sea la conexión.
          const len = Math.hypot(b.x - a.x, b.y - a.y)
          return (
            <g key={`edge-${i}`}>
              {/* Línea base muy tenue */}
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#7A1F2B"
                strokeOpacity="0.12"
                strokeWidth="0.8"
              />
              {/* Línea brillante que se ilumina secuencialmente */}
              <line
                className="brain-spark"
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#7A1F2B"
                strokeWidth="1.4"
                strokeOpacity="0"
                strokeLinecap="round"
                strokeDasharray={`${Math.max(4, len * 0.18)} ${len}`}
                style={{
                  animationDelay: `${c.delay}s`,
                  // Distribuye duración entre 2.6s y 3.4s para evitar pulso uniforme
                  animationDuration: `${2.6 + ((i * 13) % 9) / 10}s`,
                }}
              />
            </g>
          )
        })}

        {/* Nodos (neuronas) */}
        {nodes.map((n, i) => (
          <g key={`node-${i}`}>
            <circle
              cx={n.x}
              cy={n.y}
              r={n.r + 4}
              fill="#7A1F2B"
              fillOpacity="0.06"
              className="brain-node-halo"
              style={{ animationDelay: `${n.pulseDelay}s` }}
            />
            <circle
              cx={n.x}
              cy={n.y}
              r={n.r}
              fill="#7A1F2B"
              className="brain-node"
              style={{ animationDelay: `${n.pulseDelay}s` }}
            />
          </g>
        ))}

        {/* Partícula viajera — recorre algunas conexiones secuencialmente */}
        {randomized && <TravellingParticle nodes={nodes} />}
      </svg>

      <style jsx>{`
        .brain-loader :global(.brain-spark) {
          animation-name: spark-travel;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }
        .brain-loader :global(.brain-node) {
          transform-box: fill-box;
          transform-origin: center;
          animation: node-pulse 2.4s ease-in-out infinite;
        }
        .brain-loader :global(.brain-node-halo) {
          transform-box: fill-box;
          transform-origin: center;
          animation: node-halo 2.4s ease-in-out infinite;
        }
        @keyframes node-pulse {
          0%, 100% { transform: scale(1); opacity: 0.85; }
          50% { transform: scale(1.3); opacity: 1; }
        }
        @keyframes node-halo {
          0%, 100% { transform: scale(1); opacity: 0.06; }
          50% { transform: scale(1.5); opacity: 0.18; }
        }
        @keyframes spark-travel {
          0% { stroke-dashoffset: 0; stroke-opacity: 0; }
          15% { stroke-opacity: 0.95; }
          85% { stroke-opacity: 0.95; }
          100% { stroke-dashoffset: -100; stroke-opacity: 0; }
        }
      `}</style>
    </div>
  )
}

// ─── Partícula que viaja por algunas conexiones (impulso nervioso) ─────────

function TravellingParticle({ nodes }: { nodes: NodePos[] }) {
  // Construimos un path que conecta varios nodos con líneas rectas — la
  // partícula viaja a lo largo de ese path con `animateMotion`.
  const route = useMemo(() => {
    if (nodes.length === 0) return ''
    // Selección manual de un recorrido fluido por el cerebro
    const order = [0, 5, 10, 14, 15, 16, 17, 13, 9, 4, 3, 2, 7, 12, 11, 6, 1, 0]
    return order
      .map((i, idx) => {
        const n = nodes[i]
        return `${idx === 0 ? 'M' : 'L'} ${n.x} ${n.y}`
      })
      .join(' ')
  }, [nodes])

  if (!route) return null

  return (
    <>
      {/* Path invisible solo para la animación */}
      <path id="brain-route" d={route} fill="none" stroke="none" />
      <circle r="2.2" fill="#7A1F2B" opacity="0.95">
        <animateMotion dur="9s" repeatCount="indefinite" rotate="auto">
          <mpath href="#brain-route" />
        </animateMotion>
        <animate
          attributeName="opacity"
          values="0.9;1;0.9"
          dur="1.4s"
          repeatCount="indefinite"
        />
      </circle>
    </>
  )
}
