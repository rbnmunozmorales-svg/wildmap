-- =============================================================
--  LA FAMILIA SALVAJE · la vista pasa a ser CURADA
--
--  EL PROBLEMA, comprobado midiendo y no suponiendo.
--
--  La vista se creo con `security_invoker = true`, que hace que se
--  ejecute con los permisos de QUIEN la lee. Suena a lo mas seguro, y
--  para `fichas_salvajes` lo es. Pero la vista tambien se apoya en
--  `profiles`, `launches`, `ofertas` y `launch_results`, y esas cuatro
--  son de dueño unico: cada uno solo ve las suyas.
--
--  Resultado real, leyendo como Ruben con dos fichas creadas:
--
--    ZZTEST Ruben  evento "El Metodo"  promesa si  facturado 32.500
--    ZZTEST Otra   evento null         promesa no  facturado null
--
--  Es decir, cada salvaje veia su propia tarjeta completa y las de los
--  demas vacias justo en los tres campos que las convierten en un caso
--  de exito. El escaparate entero se caia.
--
--  LA SOLUCION, y por que esta y no otra.
--
--  Se podria haber abierto `launches` y `ofertas` a todos los
--  autenticados con una politica nueva. Seria peor: esas tablas tienen
--  decenas de columnas y se estaria regalando el negocio entero de
--  cada uno para enseñar tres datos.
--
--  Una vista curada hace lo contrario. Se ejecuta con los permisos de
--  su dueño, asi que puede leer los cuatro sitios, pero SOLO DEVUELVE
--  LAS COLUMNAS ESCRITAS AQUI. La lista de abajo es el contrato: lo
--  que no esta en ella no sale de la base de datos por ningun camino.
--
--  Lo que se comparte, y por decision expresa de Ruben, es el nombre
--  del evento, la promesa y lo facturado: sin eso no hay ni caso de
--  exito ni competicion. El email, el estado de suscripcion, los ids
--  de pago y el motivo de baja siguen sin aparecer en ninguna parte.
--
--  Y como ya no es RLS quien protege, los permisos se escriben a mano
--  al final: `anon` no lee nada.
-- =============================================================

drop view if exists public.familia_salvaje;

create view public.familia_salvaje
with (security_invoker = false) as
select
  f.id,
  f.nombre,
  f.foto_url,
  f.ciudad,
  f.instagram,
  f.youtube,
  -- El telefono y el cumple siguen filtrandose por columna, que es lo
  -- que RLS nunca podria hacer: si el interruptor esta apagado, el
  -- dato NO SALE de la base de datos. No se envia y se oculta luego.
  case when f.mostrar_telefono then f.telefono end as telefono,
  case when f.mostrar_cumple   then f.cumple_dia end as cumple_dia,
  case when f.mostrar_cumple   then f.cumple_mes end as cumple_mes,
  f.modulo_actual,
  f.modulos_totales,
  case
    when coalesce(f.modulos_totales, 0) > 0
    then round(100.0 * coalesce(f.modulo_actual, 0) / f.modulos_totales)
  end as porcentaje,
  f.testimonio,
  l.name       as evento,
  l.event_date as proximo_lanzamiento,
  o.promesa    as promesa,
  -- Solo lo cobrado y confirmado. `null` significa "no lo sabemos" y
  -- nunca se suma como cero.
  (
    select sum(r.facturacion)
    from public.launch_results r
    where r.owner_id = f.id and r.facturacion is not null
  ) as facturado
from public.fichas_salvajes f
left join public.profiles p on p.id = f.id
left join public.launches l on l.id = p.active_launch_id
left join public.ofertas  o on o.launch_id = l.id
where f.visible;

-- Sin RLS delante, el permiso es la unica puerta. Se cierra a todo el
-- mundo y se abre solo a quien ha iniciado sesion.
revoke all on public.familia_salvaje from public, anon;
grant select on public.familia_salvaje to authenticated;
