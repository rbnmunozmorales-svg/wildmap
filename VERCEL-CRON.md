# El disparador del envío de correos

`/api/cron/email-sender` busca los correos programados cuya hora ya pasó y
los manda. Cuanto más a menudo se ejecute, más se parece la hora real de
envío a la hora que el cliente configuró.

## Lo que hay ahora

`vercel.json` lo dispara **una vez al día, a las 06:00 UTC**. No es lo
deseable: es lo máximo que permite una cuenta Hobby de Vercel. Con esto,
un correo programado para las 19:00 sale a las 06:00 del día siguiente.

Se deja puesto igualmente porque un envío tarde es mejor que ningún envío.

## El arreglo, cualquiera de los dos

**Opción A, desde el VPS que ya existe.** Una línea en el crontab del
servidor donde vive el canal automatizado:

    */5 * * * * curl -s -H "x-cron-secret: <EL_SECRETO>" https://<dominio>/api/cron/email-sender > /dev/null

Coste cero, y el endpoint ya está protegido por ese header.

**Opción B, subir Vercel a Pro.** Entonces se devuelve el `*/5 * * * *`
a `vercel.json` y se borra la línea del VPS.

El valor de `CRON_SECRET` está en las variables de entorno del proyecto
en Vercel. No se escribe en este archivo a propósito.
