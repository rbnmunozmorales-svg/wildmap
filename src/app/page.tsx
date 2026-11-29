import Link from 'next/link'
import Image from 'next/image'
import { Inter, Instrument_Serif } from 'next/font/google'

/**
 * LA LANDING DE WILDMAP.
 *
 * Vacía a propósito. Solo el titular, el subtítulo y la puerta de
 * entrada. Lo que había antes era una página de venta entera con
 * precios, comparativas y preguntas frecuentes, y Rubén la quiso
 * fuera: el producto todavía no se vende aquí.
 *
 * El diseño es el de los archivos de El Método: blanco roto, un halo
 * de oro detrás del titular, la Inter en su peso más fino para el
 * titular y la serif en cursiva para el subtítulo. El lujo está en el
 * aire y en el contraste entre esos dos pesos, no en añadir cosas.
 */
const inter = Inter({
  subsets: ['latin'],
  weight: ['100', '300', '400', '600'],
  display: 'swap',
})
const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
  display: 'swap',
})

const ORO = 'linear-gradient(90deg,#8b6215 0%,#b8873c 15%,#e4c169 40%,#f9e5ac 50%,#e4c169 60%,#b8873c 85%,#8b6215 100%)'

/** ORO METALIZADO de verdad para la superficie del botón.
 *
 *  Lo que distingue el metal del color plano es que la luz NO cae de
 *  forma uniforme: entra de canto y deja una banda clara cruzando la
 *  pieza, con el material oscureciéndose a los dos lados. Por eso el
 *  degradado va en diagonal y vuelve a bajar después del brillo, en
 *  lugar de ir de claro a oscuro y quedarse ahí. */
const ORO_BOTON =
  'linear-gradient(105deg,#7a5410 0%,#a67a2c 16%,#d8b061 34%,#f6dfa2 47%,#fff6dc 52%,#f0d18a 58%,#c9a55b 72%,#9c7126 88%,#7a5410 100%)'

export default function Home() {
  return (
    <main
      className={`${inter.className} relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-20 text-center`}
      style={{ background: '#fdfbf5' }}
    >
      {/* El halo. Es lo único decorativo de la página, y va detrás del
          titular para levantarlo del fondo sin dibujar una caja. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: 'min(1100px, 130vw)',
          height: 'min(560px, 70vh)',
          background:
            'radial-gradient(ellipse at center, rgba(244,212,127,0.30) 0%, rgba(244,212,127,0.08) 45%, transparent 72%)',
        }}
      />

      <div className="relative flex flex-col items-center gap-8">
        <Image
          src="/marca/wildmap-firma-480.png"
          alt="WildMap"
          width={168}
          height={49}
          priority
          quality={95}
        />

        <h1
          className="max-w-[16ch] text-balance"
          style={{
            fontWeight: 100,
            fontSize: 'clamp(38px, 6.4vw, 88px)',
            lineHeight: 1.02,
            letterSpacing: '-0.045em',
            color: '#0a0a0a',
          }}
        >
          Tu lanzamiento digital de principio a fin
        </h1>

        <p
          className={serif.className}
          style={{
            fontSize: 'clamp(17px, 2vw, 25px)',
            lineHeight: 1.45,
            letterSpacing: '-0.01em',
            color: '#5a5a5a',
            maxWidth: '34ch',
          }}
        >
          El paso a paso para convertir tu conocimiento en facturación
        </p>

        {/* Una sola línea de oro en toda la página. */}
        <span
          aria-hidden
          className="mt-2 block h-px w-16"
          style={{ backgroundImage: ORO }}
        />

        {/* LA PUERTA.
            Botón de oro macizo, no de oro plano. El degradado va de
            oscuro a claro y otra vez a oscuro, que es como se comporta
            el metal cuando le da la luz de canto. El brillo interior de
            arriba y la sombra interior de abajo le dan el grosor: sin
            esos dos, un botón dorado parece una mancha amarilla.
            La letra va en tinta oscura y no en blanco, porque sobre oro
            el blanco se disuelve y el negro se apoya. */}
        <Link
          href="/login"
          prefetch
          className="group relative mt-3 inline-flex items-center gap-3 rounded-full px-9 py-[15px] text-[12.5px] font-semibold uppercase tracking-[0.2em] text-[#3a2a08] transition-all duration-200 hover:-translate-y-px"
          style={{
            backgroundImage: ORO_BOTON,
            // El grosor del metal: un filo de luz arriba, sombra
            // interior abajo, y un borde oscuro finísimo alrededor
            // para que la pieza tenga canto y no parezca una pegatina.
            boxShadow:
              'inset 0 1px 0 rgba(255,252,238,0.85), inset 0 -2px 5px rgba(80,52,8,0.32), inset 0 0 0 1px rgba(122,84,16,0.55), 0 1px 2px rgba(80,52,8,0.2), 0 14px 30px -12px rgba(139,98,21,0.5)',
            textShadow: '0 1px 0 rgba(255,246,220,0.5)',
          }}
        >
          Acceder
          <span
            aria-hidden
            className="text-[13px] opacity-45 transition-transform duration-200 group-hover:translate-x-0.5"
          >
            →
          </span>
        </Link>
      </div>
    </main>
  )
}
