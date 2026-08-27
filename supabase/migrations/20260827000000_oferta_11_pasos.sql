-- =============================================================
--  LA OFERTA, EN LOS 11 PASOS DE RUBEN
--
--  La tabla `ofertas` tenia los 8 bloques que diseño Anha. La
--  metodologia real de Rubén (la Oferta Rompe-Mercados que se
--  construye en el Dia 2 de El Metodo) tiene ONCE pasos, y siete de
--  ellos no existian: alternativas de nombre, beneficios, para quien
--  si y para quien no, los 2 bonus, el valor real, el bonus de accion
--  rapida y la antiventa.
--
--  Justo los que faltaban son los que construyen valor percibido.
--
--  Fuente: `Producto/1. EL METODO/dia-2.html`
--
--  Las columnas viejas NO se borran: sigue habiendo codigo que las
--  lee (generacion con IA, landings, slides). Quedan marcadas como
--  heredadas y se retiran cuando ese codigo migre.
-- =============================================================

alter table public.ofertas
  -- PASO 1 · Alternativas de nombre. 3 opciones, sin descripcion.
  add column if not exists nombres_alternativos jsonb,

  -- PASO 2 · La promesa. Medible, con plazo, sin frases vagas.
  add column if not exists promesa text,

  -- PASO 3 · Beneficios claros, traducidos a la vida real del cliente.
  add column if not exists beneficios jsonb,

  -- PASO 4 · Para quien es y para quien no. Filtra antes de vender.
  add column if not exists para_quien_si jsonb,
  add column if not exists para_quien_no jsonb,

  -- PASO 5 · Entregables. La formacion completa, modulo a modulo.
  add column if not exists entregables jsonb,

  -- PASO 6 · Los 2 bonus. Anti-objeciones convertidas en regalos.
  --  [{ nombre, descripcion, valor }]
  add column if not exists bonus jsonb,
  add column if not exists valor_bonus numeric(12, 2),

  -- PASO 7 · Valor real de lo que entregas. Anclaje, no precio.
  add column if not exists valor_total numeric(12, 2),
  add column if not exists precio_venta numeric(12, 2),

  -- PASO 8 · La garantia, sola. Antes iba mezclada con escasez.
  add column if not exists garantia text,

  -- PASO 9 · Bonus de accion rapida, para quien decide en 48h.
  --  { descripcion, valor, plazo_horas }
  add column if not exists bonus_accion_rapida jsonb,

  -- PASO 10 · Antiventa. Seleccionar con quien eliges trabajar.
  add column if not exists antiventa text,

  -- PASO 11 · El enlace donde agendan. El texto del CTA sigue en `cta`.
  add column if not exists cta_enlace text;

comment on column public.ofertas.headline is
  'HEREDADO de la estructura de 8 bloques. El paso 2 real es `promesa`.';
comment on column public.ofertas.incluye is
  'HEREDADO. El paso 5 real es `entregables`.';
comment on column public.ofertas.escasez_urgencia_garantia is
  'HEREDADO. El paso 8 real es `garantia`.';

-- ---- Migrar lo que ya habia a su paso correspondiente ----
update public.ofertas
   set promesa = coalesce(promesa, headline)
 where headline is not null;

update public.ofertas
   set entregables = coalesce(entregables, incluye)
 where incluye is not null;

update public.ofertas
   set garantia = coalesce(garantia, escasez_urgencia_garantia)
 where escasez_urgencia_garantia is not null;
