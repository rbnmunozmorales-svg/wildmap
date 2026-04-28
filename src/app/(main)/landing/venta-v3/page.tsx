import { redirect } from 'next/navigation'

// /landing/venta-v3 era una ruta paralela del editor V3 mientras coexistía
// con la V2. Ahora la V3 es la canónica en /landing/venta → redirigimos.
export default function LandingVentaV3Redirect() {
  redirect('/landing/venta')
}
