# Lanzamientos reales · fuente de verdad para el CRM

Esta carpeta contiene los datos consolidados de cada lanzamiento real de Rubén.

Cada archivo `.json` es la **fuente de verdad** de un lanzamiento concreto, lista para importar al CRM del SaaS.
Cada archivo `.md` (opcional) es el resumen humano para leer sin abrir el JSON.

## Convención de nombres

`[producto]-[edicion]-[año].json`

Ejemplo: `el-metodo-agosto-2026.json`

## Cómo importar al CRM

Los datos ya están estructurados para mapearlos directamente a las entidades del CRM:

- `launch` → nueva entrada en la tabla `launches`
- `reservations_calendly.list` + `reservations_extra_replay.list` → nuevas entradas en `leads` con `source = "sesion_estrategica_calendly"` y campo `launch_id` apuntando al `launch.id`
- `final_sales.list_ids` → marcar los leads correspondientes con `status = "venta_verbal_sin_cobrar"` hasta que se cobre
- `replay_hot_leads.list` → nuevas entradas en `leads` con `source = "replay_" + canal`, sin `session_date`
- `existing_clients_attended_do_not_count_as_sales` → NO importar (ya están en la BD como clientes)
- `historic_comparison.editions` → alimentar el módulo de comparativa entre lanzamientos

## Estado de cobros

Un lanzamiento se considera cerrado en datos económicos cuando `cash_reconciliation_pending_date` haya pasado.
Hasta entonces, `gross_revenue_promised_eur` es una PROMESA, no facturación real. `cash_collected_eur` es lo único cobrable en caja.

Se actualizará el JSON con `cash_collected_eur` real cada vez que llegue un pago o se caiga una venta.

## Archivos actuales

| Lanzamiento | Ventas verbales | Cobradas | Reconciliación pendiente |
|---|---|---|---|
| [El Método Agosto 2026](./el-metodo-agosto-2026.json) | 4 | 1 (Marta Gellida, 7 sep) | 2026-09-20 |
