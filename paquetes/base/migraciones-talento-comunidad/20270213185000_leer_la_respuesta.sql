-- Quién lee cómo responde un negocio (RF-TAL-65, RF-TAL-04, RF-TAL-18; R58 de
-- Talento, T7 y T8).
--
-- El público, en la página de un aviso: el porcentaje y los días solo si el RUC es de
-- una empresa; si es de una persona, o todavía no se sabe, solo «Responde rápido». El
-- número repetido en sus avisos permitiría unirlos.
-- El negocio: lo mismo que el público, con qué se mide, y la cifra completa solo para
-- quien revisa postulantes en todos sus locales.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant execute on function identidad.puede_en_todo_el_negocio(text) to coddvisor_puertas_empleo;

create function empleo.respuesta_publica(p_negocio uuid)
  returns table (porcentaje smallint, dias smallint, es_rapida boolean)
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$
  select case when e.empresa then r.porcentaje end, case when e.empresa then r.dias end, r.es_rapida
    from control.respuesta_del_negocio r
    cross join lateral (select empleo.es_negocio_de_empresa(p_negocio) as empresa) e
   where r.negocio_id = p_negocio and r.estado = 'activo'
     -- Sin nada que decir, ninguna fila: que un negocio de una persona tiene cifra y no es rápida tampoco se dice.
     and (r.es_rapida or (e.empresa and r.porcentaje is not null))
$$;
comment on function empleo.respuesta_publica(uuid) is 'Lo que el público puede leer de cómo responde un negocio (RF-TAL-65): el porcentaje y los días solo si la última consulta de su RUC dice que es de una empresa; si no, solo que gana «Responde rápido» (RF-TAL-04). Ninguna fila si no hay nada que decir. La usan las dos puertas de abajo; la aplicación no la ejecuta.';
revoke execute on function empleo.respuesta_publica(uuid) from public;
grant execute on function empleo.respuesta_publica(uuid) to coddvisor_puertas_empleo;

create function empleo.respuesta_del_aviso(p_aviso uuid)
  returns table (porcentaje smallint, dias smallint, es_rapida boolean)
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
  select r.porcentaje, r.dias, r.es_rapida
    from empleo.aviso_publicado p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.id
    cross join lateral empleo.respuesta_publica(d.negocio_id) r
   where p.id = p_aviso and p.situacion = 'visible' and p.estado = 'activo' and p.vence_en > pg_catalog.now()
$$;
comment on function empleo.respuesta_del_aviso(uuid) is 'Cómo responde el negocio de un aviso a la vista (RF-TAL-65), como lo lee cualquiera: ver empleo.respuesta_publica. Ninguna fila si no hay nada que decir o si el aviso no está a la vista. No dice de qué negocio es.';
select nucleo.preparar_puerta('empleo.respuesta_del_aviso(uuid)');
grant execute on function empleo.respuesta_del_aviso(uuid) to coddvisor_app;

create function empleo.mi_respuesta() returns jsonb
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pais text;
  v_la_ve boolean;
begin
  perform empleo.revisar_contexto();
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  select e.pais_codigo into strict v_pais from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  -- La cifra es de todo el negocio: quien revisa en un solo local no la recibe (RF-TAL-18). La de un RUC que no
  -- se sabe que es de una empresa puede ser un dato de su dueño: solo quien administra.
  v_la_ve := identidad.puede_en_todo_el_negocio('talento.revisar_postulantes')
             and (empleo.es_negocio_de_empresa(v_tenant) or identidad.administra_el_negocio());
  return pg_catalog.jsonb_build_object(
    'publica', (select pg_catalog.jsonb_build_object('porcentaje', r.porcentaje, 'dias', r.dias, 'rapido', r.es_rapida)
                  from empleo.respuesta_publica(v_tenant) r),
    'laVe', v_la_ve,
    'completa', case when v_la_ve then (
      select pg_catalog.jsonb_build_object('porcentaje', r.porcentaje, 'dias', r.dias)
        from control.respuesta_del_negocio r
       where r.negocio_id = v_tenant and r.estado = 'activo' and r.porcentaje is not null) end,
    'minimoDePersonas', empleo.politica_de_hoy(v_pais, 'talento.respuesta_personas_minimas'),
    'diasParaResponder', empleo.politica_de_hoy(v_pais, 'talento.dias_sin_respuesta'));
end
$$;
comment on function empleo.mi_respuesta() is 'Cómo responde el negocio abierto (RF-TAL-65), para cualquiera de sus integrantes: publica, lo que lee cualquiera en sus avisos, o vacío; desde cuántas personas hay cifra y en cuántos días hay que responder; y completa, el porcentaje y los días, solo si laVe: quien revisa postulantes en todos los locales y, si no se sabe que el RUC es de una empresa, además administra el negocio (RF-TAL-04, RF-TAL-18). Sin membresía vigente, CV042.';
select nucleo.preparar_puerta('empleo.mi_respuesta()');
grant execute on function empleo.mi_respuesta() to coddvisor_app;
