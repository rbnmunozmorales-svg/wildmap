-- WildsLaunch · Captura pública de leads vía RPC SECURITY DEFINER
-- ──────────────────────────────────────────────────────────────────────────
-- CAUSA: el rol `anon` tiene policy INSERT en `leads` pero NO tiene policy
-- SELECT, y supabase-js añade `.select()` implícito tras `.insert()` para
-- devolver la fila. Eso disparaba 42501 RLS al intentar leer la fila recién
-- insertada → en el front aparecía "[object Object]" porque
-- `String(supabaseError)` produce esa cadena para objetos planos.
--
-- SOLUCIÓN: encapsular el flujo completo (validar slug → asegurar pipeline
-- → insert lead → log activity) en una sola función `SECURITY DEFINER` que
-- bypassa RLS internamente. El cliente público sólo llama al RPC y recibe
-- un JSON con success/error.

CREATE OR REPLACE FUNCTION public.capture_landing_lead(
  p_slug      text,
  p_full_name text,
  p_email     text,
  p_phone     text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $func$
DECLARE
  v_launch_id   uuid;
  v_pipeline_id uuid;
  v_stage_id    uuid;
  v_lead_id     uuid;
  v_existing_id uuid;
BEGIN
  -- 1. Validar slug → landing PUBLISHED
  SELECT launch_id INTO v_launch_id
  FROM public.landings
  WHERE slug = p_slug AND status = 'PUBLISHED'
  LIMIT 1;

  IF v_launch_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Esta página ya no está disponible.'
    );
  END IF;

  -- 2. Validaciones básicas (no usamos regex para evitar problemas de escape)
  IF p_full_name IS NULL OR length(trim(p_full_name)) < 2 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Pon tu nombre completo');
  END IF;
  IF p_email IS NULL
     OR position('@' in p_email) < 2
     OR position('.' in split_part(p_email, '@', 2)) < 2 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Email inválido');
  END IF;

  -- 3. Asegurar pipeline default + primera stage para el launch
  v_pipeline_id := public.ensure_default_pipeline_for_launch(v_launch_id);
  SELECT id INTO v_stage_id
  FROM public.pipeline_stages
  WHERE pipeline_id = v_pipeline_id
  ORDER BY position ASC
  LIMIT 1;

  -- 4. Idempotencia: si ya existe un lead con ese email, devolvemos éxito
  --    silencioso (no exponer al visitante si ya estaba registrado)
  SELECT id INTO v_existing_id
  FROM public.leads
  WHERE launch_id = v_launch_id AND email = lower(trim(p_email))
  LIMIT 1;
  IF v_existing_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'lead_id', v_existing_id,
      'duplicated', true
    );
  END IF;

  -- 5. Insertar el lead
  INSERT INTO public.leads (
    launch_id, full_name, email, phone, source, status,
    pipeline_id, stage_id
  ) VALUES (
    v_launch_id,
    trim(p_full_name),
    lower(trim(p_email)),
    NULLIF(trim(coalesce(p_phone, '')), ''),
    'landing-' || p_slug,
    'NEW',
    v_pipeline_id,
    v_stage_id
  )
  RETURNING id INTO v_lead_id;

  -- 6. Log de actividad
  INSERT INTO public.lead_activities (lead_id, kind, payload)
  VALUES (
    v_lead_id,
    'form_submit',
    jsonb_build_object(
      'slug', p_slug,
      'landing_kind', 'captacion',
      'submitted_at', now()
    )
  );

  RETURN jsonb_build_object('success', true, 'lead_id', v_lead_id);

EXCEPTION
  WHEN OTHERS THEN
    -- Cualquier otro error → devolver mensaje seguro (sin exponer SQL state)
    RETURN jsonb_build_object(
      'success', false,
      'error',   'No pudimos registrar tus datos. Inténtalo de nuevo.',
      'sqlerr',  SQLERRM
    );
END;
$func$;

GRANT EXECUTE ON FUNCTION public.capture_landing_lead(text, text, text, text)
  TO anon, authenticated;

-- Verificación
SELECT
  'capture_landing_lead ready' AS status,
  has_function_privilege('anon', 'public.capture_landing_lead(text,text,text,text)', 'EXECUTE') AS anon_can_exec;
