-- Quién puede cambiar el nombre de un negocio (RF-TAL-54; R46 de Talento, T4).
--
-- nucleo.tenant está en las dos bases, así que su permiso va en una común. Es de
-- una sola columna: la puerta que la escribe, identidad.cambiar_nombre_del_negocio,
-- vive solo en la base pública, donde el nombre nuevo espera al equipo.
-- Quién administra el negocio lo preguntan los dos servidores: la ruta que entrega
-- su identificador tributario es una sola.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant update (nombre) on nucleo.tenant to coddvisor_puertas_identidad;

create function identidad.administra_el_negocio() returns boolean
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$ select identidad.tiene_permiso_en_todo('identidad.administrar') $$;
comment on function identidad.administra_el_negocio() is 'Si la cuenta abierta por el portero administra hoy todo el negocio abierto, no solo un local. Sin membresía vigente, no. La usa quien entrega su identificador tributario y, en Talento, la ficha del negocio (RF-TAL-54, RF-TAL-04).';
select nucleo.preparar_puerta('identidad.administra_el_negocio()');
grant execute on function identidad.administra_el_negocio() to coddvisor_app;
