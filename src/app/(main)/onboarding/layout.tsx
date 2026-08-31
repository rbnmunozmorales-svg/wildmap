/**
 * Layout del onboarding.
 *
 * Antes este layout añadía un wrapper con `bg-neutral-50` y una barra
 * superior blanca con el branding "Emprendimiento Salvaje · Onboarding". Esa
 * cadena (body → wrapper neutral-50 → header blanco → main) creaba
 * una "caja dentro de caja" visible: la franja gris claro asomaba
 * entre el fondo de página y la tarjeta del formulario.
 *
 * Ahora el layout es completamente transparente: cada pantalla del
 * onboarding monta su propio shell (OnboardingShell, OnboardingFinalizarForm
 * o page.tsx con `<main bg #F7F3ED>`) que cubre la pantalla con el
 * crema canvas. Así el único fondo diferenciado posible es la
 * tarjeta interior del formulario.
 */
export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
