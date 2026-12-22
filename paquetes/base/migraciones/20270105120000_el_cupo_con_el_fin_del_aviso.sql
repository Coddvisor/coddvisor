-- R8 de Talento, solicitud 2, T13 (RF-TAL-23, RF-TAL-15). Plan:
-- arquitectura/talento/rondas/r8-cerrar-un-aviso, decisión 3.
--
-- El cupo mira el fin del aviso, al leer. Una postulación ocupa cupo si sigue
-- enviada, no venció su espera y se lee enviada (empleo.postulacion_a_la_vista):
-- la de un aviso vencido, o la de uno que no volvió dentro de su plazo para
-- corregir, ya no ocupa, sin un trabajo que la escriba. Se libera en lo que
-- llegue primero: su propia espera, el vencimiento del aviso o el fin del
-- plazo para corregir.
--
-- Los números: por persona, el índice postulacion_cupo (cuenta_id, situacion,
-- vence_en) recorre como mucho unas 24 filas (las del cupo, más las de avisos
-- que terminaron y no cumplen sus 10 días), cada una con una lectura por clave
-- del aviso público: menos de un milisegundo, tenga la tabla 36 millones de
-- filas o 360. El índice no cambia.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.cupo_ocupado (20261209100000_empleo_postulaciones.sql). Cuenta solo lo que se lee enviada y se libera también con el fin del aviso (RF-TAL-23). La firma y los permisos no cambian.
create or replace function empleo.cupo_ocupado(
  p_cuenta uuid, p_pais_codigo text, out ocupadas integer, out se_libera_en timestamptz
) returns record
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select count(*)::integer, min(least(p.vence_en, a.vence_en, a.corregir_hasta)) from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where p.cuenta_id = p_cuenta and p.situacion = 'enviada' and p.vence_en > pg_catalog.now() and p.estado = 'activo'
        and a.pais_codigo = p_pais_codigo
        and empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) = 'enviada'
  $$;
comment on function empleo.cupo_ocupado(uuid, text) is 'Cuántas postulaciones de la cuenta a avisos de ese país ocupan cupo hoy y cuándo se libera la primera (RF-TAL-15). Ocupa la que sigue enviada, no venció su espera y se lee enviada (empleo.postulacion_a_la_vista): la de un aviso vencido o fuera de su plazo para corregir ya no ocupa, sin un trabajo que la escriba (RF-TAL-23). Se libera en lo primero que llegue: su espera, el vencimiento del aviso o el fin del plazo para corregir.';
