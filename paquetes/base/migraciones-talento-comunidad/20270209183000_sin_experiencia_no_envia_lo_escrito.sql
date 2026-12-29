-- Con «Sin experiencia» tampoco viaja lo que la persona escribió antes de sus
-- trabajos (RF-TAL-53 y RF-TAL-10; decidido por FA el 29-dic-2026). No se le
-- borra: lo ve hasta que lo quite, y vuelve a viajar si cambia su respuesta.
-- Lo ya enviado no cambia.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.copia_del_perfil (20270209182000_el_perfil_a_toques.sql). Misma firma, dueño y permisos.
create or replace function empleo.copia_del_perfil(p_perfil empleo.perfil_postulante, p_consentimiento integer) returns jsonb
language plpgsql
stable
set search_path = pg_catalog, pg_temp
as $$
declare
  v_copia jsonb;
  v_incluye boolean;
begin
  -- Quien marca «Sin experiencia» no envía lo que escribió antes de sus trabajos. Sigue en su perfil hasta que lo quite.
  v_copia := pg_catalog.jsonb_build_object('nombre', p_perfil.nombre, 'distrito', p_perfil.distrito,
    'oficios', pg_catalog.to_jsonb(coalesce(p_perfil.oficios, '{}'::text[])),
    'experiencia', case when p_perfil.anios_de_experiencia is distinct from 'sin_experiencia' then p_perfil.experiencia end,
    'presentacion', p_perfil.presentacion);
  -- Solo lo que dice el texto que aceptó. Una versión que no lo dice no lo envía.
  select c.incluye_lo_elegido into v_incluye from empleo.consentimiento_version c where c.numero = p_consentimiento;
  if v_incluye is not true then
    return v_copia;
  end if;
  -- Va el nombre de cada opción, no solo su código: el negocio lee lo que se envió
  -- aunque la lista cambie. Lo que la persona no llenó no entra. Lo elegido y
  -- después retirado conserva su nombre.
  return v_copia || pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
    'estudios', (select o.nombre from empleo.opcion_de_perfil o
                  where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'estudios' and o.codigo = p_perfil.estudios),
    'aniosDeExperiencia', (select o.nombre from empleo.opcion_de_perfil o
                            where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'anios_de_experiencia'
                              and o.codigo = p_perfil.anios_de_experiencia),
    'trabajosAnteriores', case when p_perfil.anios_de_experiencia is distinct from 'sin_experiencia' then (
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('oficio', t.trabajo ->> 'oficio', 'negocio', n.nombre,
                                  'tiempo', u.nombre) order by t.n)
        from pg_catalog.jsonb_array_elements(p_perfil.trabajos_anteriores) with ordinality t(trabajo, n)
        join empleo.opcion_de_perfil n on n.pais_codigo = p_perfil.pais_codigo and n.lista = 'tipo_de_negocio'
                                      and n.codigo = t.trabajo ->> 'negocio'
        join empleo.opcion_de_perfil u on u.pais_codigo = p_perfil.pais_codigo and u.lista = 'tiempo'
                                      and u.codigo = t.trabajo ->> 'tiempo') end,
    'horarios', (select pg_catalog.jsonb_agg(o.nombre order by o.orden, o.codigo) from empleo.opcion_de_perfil o
                  where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'horario' and o.codigo = any (p_perfil.horarios)),
    'jornadas', (select pg_catalog.jsonb_agg(o.nombre order by o.orden, o.codigo) from empleo.opcion_de_perfil o
                  where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'jornada' and o.codigo = any (p_perfil.jornadas)),
    'distritosDondePuede', (
      select pg_catalog.jsonb_agg(d.nombre_a_la_vista order by e.n)
        from pg_catalog.unnest(p_perfil.distritos_donde_puede) with ordinality e(codigo, n)
        join nucleo.division_territorial d on d.pais_codigo = p_perfil.pais_codigo and d.codigo = e.codigo),
    'sabeHacer', (select pg_catalog.jsonb_agg(q.nombre order by q.orden, q.codigo) from empleo.requisito q
                   where q.pais_codigo = p_perfil.pais_codigo and q.codigo = any (p_perfil.sabe_hacer)),
    'puedeEmpezarYa', case when empleo.puede_empezar_ya(p_perfil.puede_empezar_desde, p_perfil.pais_codigo) then true end));
end
$$;
comment on function empleo.copia_del_perfil(empleo.perfil_postulante, integer) is 'Lo que el negocio recibe del perfil (RF-TAL-10 y RF-TAL-53): nunca el correo, el celular ni la fecha de nacimiento. Lo elegido de las listas entra solo si la versión del consentimiento que se aceptó lo incluye, con su nombre y sin lo que no se llenó. Sin experiencia, no van los trabajos anteriores ni lo que escribió de ellos.';
