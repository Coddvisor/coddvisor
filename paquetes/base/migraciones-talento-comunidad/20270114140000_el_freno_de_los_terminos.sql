-- R21 de Talento, solicitud 2, T24 (RF-TAL-34). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 7 y decisiones 6 a 8.
--
-- El freno: nadie postula ni publica sin haber aceptado los términos. Aquí nace
-- como función y NADIE la llama todavía. Sin los textos del abogado no hay una
-- versión que aceptar, y encendido antes frenaría a todo Talento. Postular y
-- publicar la llaman en la misma solicitud que trae esos textos (T101 y T102).
--
-- Pide haber aceptado una versión igual o posterior al último cambio de fondo
-- que ya rige, en la propia parte. «Rige» y «posterior» se miden por la fecha
-- desde la que rige cada versión, con la hora de la transacción.
-- Error propio nuevo:
--   CV193  falta aceptar los términos (el detalle dice la versión que rige)
-- Usa también CV070: sin una versión que rija, no deja pasar.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.terminos_al_dia(p_parte text, p_pais_codigo text) returns boolean
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_hasta timestamptz := (empleo.version_de_los_terminos(p_parte, p_pais_codigo)).vigente_desde;
  v_desde timestamptz;
begin
  -- El último cambio de fondo que trae la versión que rige: la suya o una
  -- anterior, esté o no activa. Desactivar la 2 porque la 3 le corrige una
  -- errata no deshace el cambio de fondo de la 2. Siempre hay uno: la 1 lo es.
  select max(v.vigente_desde) into strict v_desde from empleo.terminos_version v
    where v.parte = p_parte and v.pais_codigo = p_pais_codigo and v.es_de_fondo and v.vigente_desde <= v_hasta;
  -- Vale haber aceptado desde ese cambio hasta la que rige. Una posterior a la
  -- que rige se retiró: haberla aceptado no dice nada de esta.
  if p_parte = 'persona' then
    return exists (select 1 from empleo.terminos_aceptados a
                   join empleo.terminos_version v on v.id = a.terminos_version_id
                   where a.cuenta_id = nucleo.cuenta_actual() and a.estado = 'activo'
                     and v.pais_codigo = p_pais_codigo and v.vigente_desde between v_desde and v_hasta);
  end if;
  return exists (select 1 from empleo.terminos_aceptados_por_negocio a
                 join empleo.terminos_version v on v.id = a.terminos_version_id
                 where a.tenant_id = nucleo.tenant_actual() and a.estado = 'activo'
                   and v.pais_codigo = p_pais_codigo and v.vigente_desde between v_desde and v_hasta);
end
$$;
comment on function empleo.terminos_al_dia(text, text) is 'Si la persona abierta por el portero (parte persona) o el negocio abierto (parte negocio) ya aceptó los términos de su parte en ese país: una versión desde el último cambio de fondo que trae la que rige, por la fecha desde la que rige cada una, hasta la que rige. Una corrección no se vuelve a pedir, una versión futura todavía no cuenta y desactivar una versión ya corregida no deshace su cambio de fondo. Sin una versión que rija, CV070. La usan el freno (empleo.exigir_terminos) y las lecturas de la pantalla; la aplicación no la ejecuta.';
revoke all on function empleo.terminos_al_dia(text, text) from public;
grant execute on function empleo.terminos_al_dia(text, text) to coddvisor_puertas_empleo;

create function empleo.exigir_terminos(p_parte text, p_pais_codigo text) returns void
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if not empleo.terminos_al_dia(p_parte, p_pais_codigo) then
    raise exception 'Falta aceptar los términos' using errcode = 'CV193',
      detail = (empleo.version_de_los_terminos(p_parte, p_pais_codigo)).numero::text;
  end if;
end
$$;
comment on function empleo.exigir_terminos(text, text) is 'El freno de los términos (RF-TAL-34): si quien está abierto por el portero no aceptó los de su parte en ese país (empleo.terminos_al_dia), CV193, con la versión que rige en el detalle. Sin una versión que rija, CV070: tampoco deja pasar. Todavía no la llama nadie: la llaman empleo.postular y empleo.publicar_aviso desde que los textos del abogado estén cargados (R21, decisión 8), siempre después de buscar su op_id. La aplicación no la ejecuta.';
revoke all on function empleo.exigir_terminos(text, text) from public;
grant execute on function empleo.exigir_terminos(text, text) to coddvisor_puertas_empleo;
