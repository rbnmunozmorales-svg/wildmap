-- 2026-05-14 — SECURITY LOCKDOWN: cerrar acceso anónimo a tablas legacy
--
-- CONTEXTO:
-- Supabase nos avisó por email de 2 issues críticos:
--   1) `rls_disabled_in_public` — tablas en schema `public` sin Row-Level
--      Security activado → cualquiera con la URL del proyecto puede leer,
--      editar o borrar datos vía el endpoint /rest/v1/
--   2) `sensitive_columns_exposed` — la tabla `User` (Prisma legacy)
--      expone columnas con HASHES DE CONTRASEÑA + emails, accesible
--      sin auth con solo la anon key (pública)
--
-- Verificado con curl: GET /rest/v1/User con anon key devuelve email,
-- password hash bcrypt, role y plan.
--
-- ORIGEN:
-- Las tablas Capitalizadas (User, Account, Session, …) son del setup
-- inicial con Prisma/NextAuth. El app actual usa Supabase Auth +
-- tablas snake_case (profiles, launches, products, …). Las tablas
-- Prisma quedaron en BD pero NADIE las usa desde el código.
--
-- ESTRATEGIA:
-- 1. ENABLE ROW LEVEL SECURITY en todas las tablas legacy.
-- 2. NO añadir políticas → el efecto es "deny all" para anon y
--    authenticated. El service_role sigue accediendo (bypassa RLS),
--    así el Dashboard sigue mostrando los datos si más adelante quieres
--    exportarlos o dropearlos.
-- 3. NO dropeo las tablas todavía — preservamos los 3 users / 5 launches
--    / 26 emails históricos. Cuando confirmes que no los necesitas,
--    drop en una migración futura.

-- ─── Habilitar RLS en TODAS las tablas legacy Prisma/NextAuth ──────────

ALTER TABLE IF EXISTS public."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."Account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."VerificationToken" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."Organization" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."Launch" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."Lead" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."LeadEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."Email" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."EmailSend" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."EventSlide" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."LandingPage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."Sale" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."WhatsappMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."WhatsappNumber" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public._prisma_migrations ENABLE ROW LEVEL SECURITY;

-- También revocamos explícitamente el SELECT del rol anon sobre estas
-- tablas (defensa en profundidad — además del RLS deny-all, quitamos
-- el privilegio base por si alguien añade una policy laxa por error).

REVOKE ALL ON public."User" FROM anon, authenticated;
REVOKE ALL ON public."Account" FROM anon, authenticated;
REVOKE ALL ON public."Session" FROM anon, authenticated;
REVOKE ALL ON public."VerificationToken" FROM anon, authenticated;
REVOKE ALL ON public."Organization" FROM anon, authenticated;
REVOKE ALL ON public."Launch" FROM anon, authenticated;
REVOKE ALL ON public."Lead" FROM anon, authenticated;
REVOKE ALL ON public."LeadEvent" FROM anon, authenticated;
REVOKE ALL ON public."Email" FROM anon, authenticated;
REVOKE ALL ON public."EmailSend" FROM anon, authenticated;
REVOKE ALL ON public."EventSlide" FROM anon, authenticated;
REVOKE ALL ON public."LandingPage" FROM anon, authenticated;
REVOKE ALL ON public."Sale" FROM anon, authenticated;
REVOKE ALL ON public."WhatsappMessage" FROM anon, authenticated;
REVOKE ALL ON public."WhatsappNumber" FROM anon, authenticated;
REVOKE ALL ON public._prisma_migrations FROM anon, authenticated;

-- ─── Comprobación: barrer cualquier OTRA tabla pública sin RLS ─────────
-- En caso de que se nos haya escapado alguna, activamos RLS en TODO el
-- schema public. Las tablas que ya tienen políticas correctas no se ven
-- afectadas (RLS habilitado + políticas existentes = comportamiento normal).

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
