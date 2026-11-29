-- MI MISIÓN.
--
-- No es un campo más de la ficha: es la frase con la que alguien decide
-- el resto. Por eso vive en `fichas_salvajes`, que es de la PERSONA, y
-- no colgando de un lanzamiento, que se cierra y se abre otro.
--
-- `mision` son las dos frases ya escritas. `mision_respuestas` son las
-- seis contestaciones de las que salieron, guardadas porque el día que
-- quiera reescribirla no va a querer empezar de cero.
alter table public.fichas_salvajes
  add column if not exists mision text,
  add column if not exists mision_respuestas jsonb;
