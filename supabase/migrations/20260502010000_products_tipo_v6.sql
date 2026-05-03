-- 2026-05-02 — V6: añadir 'curso_grabado' y 'lead_magnet' al check
-- constraint de products.tipo.
--
-- V5 ya redujo la UI a 3 tipos (formación / membresía / descargable).
-- V6 reorganiza:
--   · formacion_curso → ahora describe un PROGRAMA COMPLETO (academia
--     + sesiones en directo + acompañamiento), no solo módulos grabados
--   · curso_grabado (nuevo) → solo contenido grabado a ritmo del alumno
--   · lead_magnet (nuevo) → recurso gratuito de captación
--   · descargable se mantiene en BD para no romper datos antiguos pero
--     ya no es elegible desde la UI (la prefill lo remapea a lead_magnet)
--
-- Mantenemos los 4 tipos legacy (masterclass_taller, mentoria_consultoria,
-- programa_resultados, comunidad_privada) por compatibilidad con
-- lanzamientos viejos.

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_tipo_check;

ALTER TABLE products
  ADD CONSTRAINT products_tipo_check
  CHECK (tipo = ANY (ARRAY[
    'formacion_curso'::text,
    'masterclass_taller'::text,
    'membresia_suscripcion'::text,
    'mentoria_consultoria'::text,
    'descargable'::text,
    'programa_resultados'::text,
    'comunidad_privada'::text,
    'curso_grabado'::text,
    'lead_magnet'::text
  ]));
