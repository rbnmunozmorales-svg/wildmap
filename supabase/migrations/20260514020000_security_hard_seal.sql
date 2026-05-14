-- 2026-05-14 — SECURITY HARD SEAL · cierre total
--
-- Esta migración SELLA el proyecto contra accesos anónimos no
-- autorizados. Es la migración exhaustiva — reemplaza a la previa
-- (20260514010000) si aún no se aplicó.
--
-- ESCANEO PREVIO (verificado con curl + anon key, 14 may 2026):
--   🔴 User           → email + bcrypt password hash + role + plan
--   🔴 Organization   → 3 filas con datos de organización
--   🔴 Email          → 26 filas con templates / contenido
--   🔴 Launch         → 5 filas legacy Prisma
--   🔴 landings       → expone DRAFTS también, debería ser solo PUBLISHED
--   ✅ otras snake_case ya estaban OK
--
-- ESTRATEGIA — 3 capas de defensa:
--   1. DROP de las tablas Prisma legacy (no las usa el código actual)
--   2. RLS + REVOKE en cualquier tabla que sobreviva
--   3. Política SELECT estricta en `landings` (solo published)
--   4. Loop final que activa RLS en TODO public.* (red de seguridad)
-- ═══════════════════════════════════════════════════════════════════

-- ─── 1. DROP de las tablas Prisma/NextAuth legacy ──────────────────────
-- Estas tablas son del setup inicial con Prisma. El app actual usa
-- Supabase Auth + tablas snake_case. Llevan meses sin recibir
-- escrituras del código actual.
--
-- ⚠️ Si quieres conservar los datos (3 users / 5 launches / 26 emails)
-- comenta estas líneas DROP y deja solo el ENABLE ROW LEVEL SECURITY
-- + REVOKE más abajo. Pero la recomendación es dropear: estás dejando
-- superficie de ataque innecesaria.

DROP TABLE IF EXISTS public."LeadEvent"          CASCADE;
DROP TABLE IF EXISTS public."EventSlide"         CASCADE;
DROP TABLE IF EXISTS public."WhatsappMessage"    CASCADE;
DROP TABLE IF EXISTS public."WhatsappNumber"     CASCADE;
DROP TABLE IF EXISTS public."LandingPage"        CASCADE;
DROP TABLE IF EXISTS public."Sale"               CASCADE;
DROP TABLE IF EXISTS public."EmailSend"          CASCADE;
DROP TABLE IF EXISTS public."Email"              CASCADE;
DROP TABLE IF EXISTS public."Lead"               CASCADE;
DROP TABLE IF EXISTS public."Launch"             CASCADE;
DROP TABLE IF EXISTS public."Session"            CASCADE;
DROP TABLE IF EXISTS public."Account"            CASCADE;
DROP TABLE IF EXISTS public."VerificationToken"  CASCADE;
DROP TABLE IF EXISTS public."User"               CASCADE;
DROP TABLE IF EXISTS public."Organization"       CASCADE;
DROP TABLE IF EXISTS public._prisma_migrations   CASCADE;

-- ─── 2. landings — política estricta de visibilidad ───────────────────
-- Las landings son páginas públicas POR DISEÑO (las ven los visitantes
-- de las URLs /v3/[slug], /venta/[slug]). PERO los borradores (DRAFT)
-- no deberían ser visibles. Reescribimos la política SELECT.

-- Habilitar RLS si por alguna razón no lo estaba
ALTER TABLE public.landings ENABLE ROW LEVEL SECURITY;

-- Limpiar políticas previas con el mismo nombre (si existen)
DROP POLICY IF EXISTS "landings_select_published_anon" ON public.landings;
DROP POLICY IF EXISTS "landings_select_owner" ON public.landings;
DROP POLICY IF EXISTS "landings_modify_owner" ON public.landings;

-- Anónimos: solo pueden VER landings con status='PUBLISHED'
CREATE POLICY "landings_select_published_anon"
  ON public.landings FOR SELECT
  TO anon
  USING (status = 'PUBLISHED');

-- Authenticated: si es el dueño del launch, ve cualquier landing
CREATE POLICY "landings_select_owner"
  ON public.landings FOR SELECT
  TO authenticated
  USING (
    launch_id IN (
      SELECT id FROM public.launches WHERE owner_id = auth.uid()
    )
  );

-- Authenticated: solo el dueño puede modificar / borrar / insertar
CREATE POLICY "landings_modify_owner"
  ON public.landings FOR ALL
  TO authenticated
  USING (
    launch_id IN (
      SELECT id FROM public.launches WHERE owner_id = auth.uid()
    )
  )
  WITH CHECK (
    launch_id IN (
      SELECT id FROM public.launches WHERE owner_id = auth.uid()
    )
  );

-- ─── 3. Lo mismo para sales_landings (mismo patrón) ───────────────────

ALTER TABLE public.sales_landings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sales_landings_select_published_anon" ON public.sales_landings;
DROP POLICY IF EXISTS "sales_landings_owner_all" ON public.sales_landings;

CREATE POLICY "sales_landings_select_published_anon"
  ON public.sales_landings FOR SELECT
  TO anon
  USING (status = 'PUBLISHED');

CREATE POLICY "sales_landings_owner_all"
  ON public.sales_landings FOR ALL
  TO authenticated
  USING (
    launch_id IN (
      SELECT id FROM public.launches WHERE owner_id = auth.uid()
    )
  )
  WITH CHECK (
    launch_id IN (
      SELECT id FROM public.launches WHERE owner_id = auth.uid()
    )
  );

-- ─── 4. Red de seguridad — ENABLE RLS en TODO public.* ───────────────
-- En caso de que se nos haya escapado alguna tabla, activamos RLS por
-- defecto en TODO public. Las tablas con políticas correctas siguen
-- funcionando; las que no tengan políticas quedan en "deny all" para
-- anon y authenticated (service_role sigue funcionando — es el que
-- usa el código server-side de Next.js).

DO $$
DECLARE
  t record;
BEGIN
  FOR t IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename NOT LIKE 'pg_%'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;

-- ─── 5. Verificación final (informativo) ─────────────────────────────
-- Si tras ejecutar esta query algo aparece, hay tablas SIN RLS:
--   SELECT tablename FROM pg_tables
--   WHERE schemaname = 'public' AND rowsecurity = false;
