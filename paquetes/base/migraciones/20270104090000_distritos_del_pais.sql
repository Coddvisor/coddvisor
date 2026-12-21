-- El catálogo de distritos de cada país y la regla que arma «Distrito, Provincia»
-- en el local (R20 de Talento, T4; RF-TAL-32 y RF-TAL-02; plan de R20, «El
-- distrito a la vista se guarda ya compuesto»). Su contrato lo fija
-- paquetes/base/pruebas/division-territorial.test.ts.
--
-- La lista la siembra el paquete del país (R20 T19); hasta entonces el catálogo
-- está vacío y todo local se abre como hoy. Cuando el país tiene lista y el local
-- elige un código, el código existe y está activo, y su distrito queda como lo
-- dice la lista. El distrito escrito sin código se sigue aceptando mientras
-- Talento esté cerrado: lo cierra R20 T20 (RF-TAL-33). Cambiar solo el texto
-- del distrito de un local con código tampoco lo aparta de la lista: vuelve a
-- quedar el de su código, aunque ese código se haya retirado después.
--
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table nucleo.division_territorial (
  pais_codigo text not null
    constraint division_territorial_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  codigo text not null
    constraint division_territorial_codigo_presente check (pg_catalog.btrim(codigo) <> ''),
  nombre text not null
    constraint division_territorial_nombre_presente check (pg_catalog.btrim(nombre) <> ''),
  nombre_a_la_vista text not null
    constraint division_territorial_nombre_a_la_vista_presente check (pg_catalog.btrim(nombre_a_la_vista) <> ''),
  otros_nombres text[] not null default '{}',
  fuente text not null
    constraint division_territorial_fuente_presente check (pg_catalog.btrim(fuente) <> ''),
  fecha_de_la_fuente date not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint division_territorial_pkey primary key (pais_codigo, codigo)
);
comment on table nucleo.division_territorial is 'Los distritos de cada país (el ubigeo en el Perú), con su nombre a la vista y los nombres con que la gente los conoce. Igual para todos los negocios; lo siembra el paquete del país y solo lo cambia una migración. Un código retirado queda inactivo, nunca se borra: los locales que ya lo tienen lo conservan.';
comment on column nucleo.division_territorial.pais_codigo is 'El país, en ISO 3166-1 de dos letras.';
comment on column nucleo.division_territorial.codigo is 'El código oficial del distrito en su país (el ubigeo en el Perú). Es lo que guarda el local.';
comment on column nucleo.division_territorial.nombre is 'El nombre del distrito solo: «Miraflores». Puede repetirse en otra provincia.';
comment on column nucleo.division_territorial.nombre_a_la_vista is 'Cómo se muestra y se guarda en el local: «Miraflores, Lima». No se repite entre los activos de un país.';
comment on column nucleo.division_territorial.otros_nombres is 'Los nombres con que la gente conoce el lugar y que la búsqueda también entiende: «Gamarra» para La Victoria.';
comment on column nucleo.division_territorial.fuente is 'De dónde sale la fila: la lista oficial y quién la publica.';
comment on column nucleo.division_territorial.fecha_de_la_fuente is 'La fecha de la lista oficial de la que salió la fila.';
comment on column nucleo.division_territorial.creado_en is 'Cuándo entró la fila al catálogo.';

select nucleo.preparar_tabla('nucleo.division_territorial', 'catalogo');
select nucleo.prohibir_borrado('nucleo.division_territorial');

-- Dos distritos activos del mismo país no se muestran igual: si se llaman igual,
-- su provincia los distingue, y así el local que elige uno no queda confundido
-- con el otro.
create unique index division_territorial_nombre_a_la_vista_unico
  on nucleo.division_territorial (pais_codigo, pg_catalog.lower(nombre_a_la_vista))
  where estado = 'activo';

-- ---------------------------------------------------------------------------
-- La regla del local: al elegir o cambiar el código, o al cambiar el distrito
-- de un local con código, el distrito sale de la lista de su país. Corre con el rol de quien escribe el local (la aplicación o
-- la puerta de identidad), que ya lee la empresa de su negocio.
-- ---------------------------------------------------------------------------
create function nucleo.distrito_de_la_lista() returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_pais text;
  v_nombre text;
begin
  if new.division_territorial is null
     or (tg_op = 'UPDATE'
         and new.division_territorial is not distinct from old.division_territorial
         and new.distrito is not distinct from old.distrito) then
    return new;
  end if;
  -- strict: si quien escribe no viera la empresa, falla en vez de dejar pasar un código sin revisarlo.
  select e.pais_codigo into strict v_pais from nucleo.empresa e
    where e.tenant_id = new.tenant_id and e.id = new.empresa_id;
  -- Un país sin lista todavía: el local se abre como hoy, con lo que escribió.
  if not exists (select 1 from nucleo.division_territorial d
                 where d.pais_codigo = v_pais and d.estado = 'activo') then
    return new;
  end if;
  -- Un código nuevo tiene que estar activo. El que el local ya tenía puede
  -- haberse retirado después: lo conserva, con el nombre que le da la lista.
  select d.nombre_a_la_vista into v_nombre from nucleo.division_territorial d
    where d.pais_codigo = v_pais and d.codigo = new.division_territorial
      and (d.estado = 'activo'
           or (tg_op = 'UPDATE' and d.estado = 'inactivo'
               and new.division_territorial is not distinct from old.division_territorial));
  if v_nombre is null then
    raise exception 'El distrito % no está en la lista de su país', new.division_territorial
      using errcode = 'CV192';
  end if;
  new.distrito := v_nombre;
  return new;
end
$$;
comment on function nucleo.distrito_de_la_lista() is 'El disparador del local: si su país tiene lista y el local elige o cambia su código de distrito, el código debe estar activo en la lista (CV192) y el distrito queda como lo dice la lista, «Distrito, Provincia». Si solo cambia el distrito de un local con código, vuelve el de la lista, aunque el código ya se haya retirado (RF-TAL-32).';

create trigger distrito_de_la_lista before insert or update of division_territorial, distrito on nucleo.establecimiento
  for each row execute function nucleo.distrito_de_la_lista();
alter table nucleo.establecimiento enable always trigger distrito_de_la_lista;

-- La puerta de identidad abre el negocio y su primer local: lee la lista.
grant select on nucleo.division_territorial to coddvisor_puertas_identidad;
