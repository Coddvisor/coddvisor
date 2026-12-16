-- La cuenta que entró puede saber si es del equipo de Coddvisor en el sistema
-- de la llave (RF-TAL-06, RNF-SEG-01). Solo agrega una función.
--
-- El menú de Talento ofrecía «Revisión de avisos» a cualquier cuenta que
-- abriera /equipo (F1 de la revisión de privacidad de R12): la web no tenía cómo
-- preguntarlo. La función contesta solo por la cuenta abierta y solo por el
-- sistema que firma la llave; no recibe ningún parámetro, así que no sirve para
-- preguntar por otra persona ni por otro sistema. No pide el segundo paso: dice
-- qué menú ofrecer. Las puertas del panel siguen pidiendo su acceso y su
-- segundo paso, como antes.
--
-- Errores propios: ninguno. Sin persona o sin sistema abiertos, falso.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.soy_del_equipo() returns boolean
  language sql stable
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
    select coalesce(identidad.es_del_equipo_en(nucleo.cuenta_actual(), nucleo.sistema_firmado()), false)
  $$;
comment on function identidad.soy_del_equipo() is 'Si la cuenta abierta tiene hoy su acceso del equipo de Coddvisor en el sistema de la llave con que abrió el portero. Solo sirve para saber qué ofrecer: no abre nada ni reemplaza el segundo paso. Sin persona o sin sistema abiertos, falso.';
select nucleo.preparar_puerta('identidad.soy_del_equipo()');
grant execute on function identidad.soy_del_equipo() to coddvisor_app;
