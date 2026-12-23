-- R21 de Talento, solicitud 2, T27 (RF-TAL-34). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 9.
--
-- La pantalla sabe si tiene que pedir los términos antes de que la persona
-- toque Postular o Publicar. Lo dice la misma función que usa el freno
-- (empleo.terminos_al_dia): la casilla y el rechazo no pueden decir cosas
-- distintas. Solo leen.
-- Usa CV042, CV044, CV055, CV058 y CV099.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.estado_de_los_terminos(p_parte text, p_pais_codigo text) returns jsonb
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_version empleo.terminos_version;
begin
  begin
    v_version := empleo.version_de_los_terminos(p_parte, p_pais_codigo);
  exception when sqlstate 'CV070' then
    -- Todavía no hay textos en ese país: no es un error de quien mira.
    return pg_catalog.jsonb_build_object('vigente', null, 'alDia', false);
  end;
  return pg_catalog.jsonb_build_object(
    'vigente', pg_catalog.jsonb_build_object('numero', v_version.numero, 'vigenteDesde', v_version.vigente_desde),
    'alDia', empleo.terminos_al_dia(p_parte, p_pais_codigo));
end
$$;
comment on function empleo.estado_de_los_terminos(text, text) is 'La versión de los términos que rige en una parte y un país (vigente: numero y vigenteDesde; vacío si todavía no hay) y si quien está abierto por el portero está al día (alDia, de empleo.terminos_al_dia). Sin una versión que rija, nadie está al día. La usan empleo.mis_terminos y empleo.terminos_de_mi_negocio; la aplicación no la ejecuta.';
revoke all on function empleo.estado_de_los_terminos(text, text) from public;
grant execute on function empleo.estado_de_los_terminos(text, text) to coddvisor_puertas_empleo;

create function empleo.mis_terminos(p_pais_codigo text) returns jsonb
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform empleo.revisar_persona();
  return empleo.estado_de_los_terminos('persona', p_pais_codigo);
end
$$;
comment on function empleo.mis_terminos(text) is 'Para la persona abierta por el portero (CV058 si no hay): qué versión de los términos rige en su parte y ese país, y si ya la tiene aceptada (empleo.estado_de_los_terminos). Solo lee.';
revoke all on function empleo.mis_terminos(text) from public;
select nucleo.preparar_puerta('empleo.mis_terminos(text)');
grant execute on function empleo.mis_terminos(text) to coddvisor_app;

create function empleo.terminos_de_mi_negocio(p_pais_codigo text) returns jsonb
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform empleo.revisar_contexto();
  perform empleo.revisar_permiso('talento.publicar_avisos', null);
  return empleo.estado_de_los_terminos('negocio', p_pais_codigo);
end
$$;
comment on function empleo.terminos_de_mi_negocio(text) is 'Para quien puede publicar por el negocio abierto por el portero (CV044 si no): qué versión de los términos rige en la parte del negocio y ese país, y si el negocio ya la tiene aceptada, por quien sea (empleo.estado_de_los_terminos). No dice quién aceptó. Solo lee.';
revoke all on function empleo.terminos_de_mi_negocio(text) from public;
select nucleo.preparar_puerta('empleo.terminos_de_mi_negocio(text)');
grant execute on function empleo.terminos_de_mi_negocio(text) to coddvisor_app;
