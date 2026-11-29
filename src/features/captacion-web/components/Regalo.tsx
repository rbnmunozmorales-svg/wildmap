/**
 * EL REGALO.
 *
 * La caja abierta con lo que se lleva dentro. Es una imagen y no un
 * dibujo en código porque el volumen, el satén de la cinta y el brillo
 * del metal no se hacen con degradados: se hacen con una imagen bien
 * hecha, y esta lo está.
 *
 * Va en `public` y no subida por cada cliente: es la misma para todos,
 * así se sirve desde el mismo dominio, sin una petición extra ni una
 * imagen que un día alguien borre de su cuenta.
 *
 * El `webp` pesa una séptima parte del `png`. El navegador que no lo
 * entienda se queda con el segundo, que es lo que hace el `picture`.
 */
export function Regalo() {
  return (
    <picture>
      <source srcSet="/images/regalo.webp" type="image/webp" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/regalo.png"
        alt=""
        width={720}
        height={676}
        /* EL TAMAÑO LO MANDA EL ALTO DE LA PANTALLA, no el ancho.
           Esta página tiene que caber entera sin rodar: si la caja
           midiera siempre lo mismo, en un portátil bajo empujaría el
           botón fuera de la vista. Con `vh` encoge cuando hay poco
           alto y crece cuando sobra, siempre entre 88 y 168 píxeles.

           `width` y `height` reservan su hueco antes de cargarse: si
           la página salta cuando entra la imagen, el botón se mueve
           justo cuando alguien iba a pulsarlo. */
        className="mx-auto mt-4 block h-auto w-[clamp(88px,15svh,168px)] max-w-full sm:mt-5 sm:w-[clamp(112px,17svh,186px)]"
      />
    </picture>
  )
}
