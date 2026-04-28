import { redirect } from 'next/navigation'

// /landing/captacion-v3 era una ruta paralela del editor V3 mientras coexistía
// con la V2. Ahora la V3 es la canónica en /landing/captacion → redirigimos.
export default function LandingCaptacionV3Redirect() {
  redirect('/landing/captacion')
}
