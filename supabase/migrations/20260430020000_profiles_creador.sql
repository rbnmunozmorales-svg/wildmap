-- 2026-04-30 — Añadir 'creador' como profile_type válido (V6.1)
--
-- Antes el constraint solo permitía 'sonador' (Soñador, sin negocio
-- aún) y 'lanzador' (Experto, ya tiene negocio). Añadimos 'creador'
-- — perfil intermedio: profesional que ya hace 1:1 (psicólogo,
-- coach, terapeuta) y quiere crear su primera formación escalable.
--
-- Por ahora el flow del 'creador' reutiliza el del 'lanzador'
-- (preguntas de negocio + branding) — el routing en
-- onboardingService.ts decide a dónde enviar.

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_profile_type_check;

ALTER TABLE profiles
  ADD CONSTRAINT profiles_profile_type_check
  CHECK (profile_type = ANY (ARRAY['sonador'::text, 'creador'::text, 'lanzador'::text]));
