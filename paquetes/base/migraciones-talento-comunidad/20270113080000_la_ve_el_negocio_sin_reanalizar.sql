-- R30 de Talento, antes de T1 (RF-TAL-39, RF-TAL-10). Ordena, no cambia lo que
-- hace. Plan: arquitectura/talento/rondas/r30-enterarse-a-tiempo.
--
-- empleo.la_ve_el_negocio llama a otras dos funciones. Escrita en sql, la base
-- vuelve a analizar esas dos en cada fila: con 10,000 postulaciones, 1.9 s. En
-- plpgsql las analiza una vez por transacción: 0.14 s (PostgreSQL 17 local). La
-- lista trae 50 y no se notaba; los números de Mis avisos cuentan todas.
-- La condición es la misma, palabra por palabra.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.la_ve_el_negocio (20270107090000_retirar_y_bloquear_cortan_el_acceso.sql). Misma firma. Solo cambia de sql a plpgsql, para no analizar otra vez sus dos llamadas en cada fila. La condición es la misma.
create or replace function empleo.la_ve_el_negocio(p_negocio uuid, p_postulacion empleo.postulacion) returns boolean
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  return p_postulacion.estado = 'activo' and p_postulacion.situacion not in ('retirada', 'olvidada')
    and p_postulacion.quitada_en is null
    and not empleo.retirada_por_el_equipo(p_negocio, p_postulacion.aviso_publicado_id,
                                          p_postulacion.numero_de_version_del_aviso)
    and not empleo.negocio_bloqueado(p_postulacion.cuenta_id, p_negocio);
end
$$;
