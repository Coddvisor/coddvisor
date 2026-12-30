-- Las listas con que se arma el perfil a toques y la lista de requisitos
-- (R45 de Talento, T2 y T3; RF-TAL-53 y RF-TAL-30).
--
-- Las filas de un país las siembra su paquete, nunca una migración (05, regla
-- 5): aquí nacen las tablas vacías, los topes y lo que las lee. Un país sin
-- listas responde vacío. El nombre de cada opción viaja con ella (03).
--
-- empleo.requisito es la lista que también usará el editor del aviso (R18): aquí
-- no va nada de lo que marca un aviso.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';
-- En el orden en que las lee empleo.postular: quien postula a la vez espera, y no
-- se corta en un bloqueo mutuo con esta migración.
lock table empleo.consentimiento_version, empleo.politica in access exclusive mode;

-- ---------------------------------------------------------------------------
-- Las seis listas cerradas
-- ---------------------------------------------------------------------------
create table empleo.opcion_de_perfil (
  pais_codigo text not null
    constraint opcion_de_perfil_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  lista text not null
    constraint opcion_de_perfil_lista_valida check (lista in
      ('estudios', 'anios_de_experiencia', 'tiempo', 'tipo_de_negocio', 'horario', 'jornada')),
  codigo text not null
    constraint opcion_de_perfil_codigo_valido check (codigo ~ '^[a-z][a-z0-9_]*$'),
  nombre text not null
    constraint opcion_de_perfil_nombre_presente check (pg_catalog.btrim(nombre) <> ''),
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint opcion_de_perfil_pkey primary key (pais_codigo, lista, codigo)
);
comment on table empleo.opcion_de_perfil is 'Las opciones de cada lista del perfil de quien busca trabajo, por país (RF-TAL-53). Las siembra el paquete del país. Una opción retirada queda inactiva, nunca se borra: quien ya la tenía la conserva.';
comment on column empleo.opcion_de_perfil.pais_codigo is 'El país, en ISO 3166-1 de dos letras.';
comment on column empleo.opcion_de_perfil.lista is 'De qué lista es: estudios, anios_de_experiencia, tiempo (cuánto duró un trabajo anterior), tipo_de_negocio, horario o jornada.';
comment on column empleo.opcion_de_perfil.codigo is 'El código estable de la opción: es lo que guarda el perfil. En anios_de_experiencia, sin_experiencia es siempre el de quien busca su primer trabajo.';
comment on column empleo.opcion_de_perfil.nombre is 'Cómo se lee la opción: es lo que lleva la copia que recibe el negocio.';
comment on column empleo.opcion_de_perfil.orden is 'En qué orden se muestra dentro de su lista.';
comment on column empleo.opcion_de_perfil.creado_en is 'Cuándo entró a la lista.';
select nucleo.preparar_tabla('empleo.opcion_de_perfil', 'catalogo');
select nucleo.prohibir_borrado('empleo.opcion_de_perfil');
grant select on empleo.opcion_de_perfil to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- Los requisitos y en qué oficios sale cada uno
-- ---------------------------------------------------------------------------
create table empleo.requisito (
  pais_codigo text not null
    constraint requisito_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  codigo text not null
    constraint requisito_codigo_valido check (codigo ~ '^[a-z][a-z0-9_]*$'),
  nombre text not null
    constraint requisito_nombre_presente check (pg_catalog.btrim(nombre) <> ''),
  deja_fuera text not null
    constraint requisito_deja_fuera_presente check (pg_catalog.btrim(deja_fuera) <> ''),
  grupos text[] not null
    constraint requisito_grupos_validos check (
      pg_catalog.cardinality(grupos) >= 1 and grupos <@ array['indispensable', 'suma', 'ensena']),
  es_de_todo_oficio boolean not null default false,
  es_para_el_perfil boolean not null default true,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint requisito_pkey primary key (pais_codigo, codigo)
);
comment on table empleo.requisito is 'Lo que un aviso puede pedir y una persona puede decir que sabe hacer, por país (RF-TAL-30 y RF-TAL-53). Una sola lista, con las mismas palabras. Ningún criterio que discrimine (Ley 26772). La siembra el paquete del país; lo retirado queda inactivo.';
comment on column empleo.requisito.pais_codigo is 'El país, en ISO 3166-1 de dos letras.';
comment on column empleo.requisito.codigo is 'El código estable del requisito.';
comment on column empleo.requisito.nombre is 'Cómo se lee, en el aviso y en el perfil.';
comment on column empleo.requisito.deja_fuera is 'A quién deja fuera si es indispensable: completa la frase «Deja fuera a quien».';
comment on column empleo.requisito.grupos is 'En qué grupos de un aviso puede ir: indispensable, suma, ensena. El que solo se enseña en el local no se ofrece en el perfil.';
comment on column empleo.requisito.es_de_todo_oficio is 'Si sirve para cualquier oficio. Si no, sale en los de empleo.requisito_de_oficio.';
comment on column empleo.requisito.es_para_el_perfil is 'Si una persona lo puede marcar en su perfil. No, cuando ahí se lee mal: conocer los productos de un local que no se nombra.';
comment on column empleo.requisito.orden is 'En qué orden se muestra.';
comment on column empleo.requisito.creado_en is 'Cuándo entró a la lista.';
select nucleo.preparar_tabla('empleo.requisito', 'catalogo');
select nucleo.prohibir_borrado('empleo.requisito');
grant select on empleo.requisito to coddvisor_puertas_empleo;

create table empleo.requisito_de_oficio (
  pais_codigo text not null,
  requisito_codigo text not null,
  oficio_codigo text not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint requisito_de_oficio_pkey primary key (pais_codigo, requisito_codigo, oficio_codigo),
  constraint requisito_de_oficio_requisito_fkey foreign key (pais_codigo, requisito_codigo)
    references empleo.requisito (pais_codigo, codigo) on delete restrict,
  constraint requisito_de_oficio_oficio_fkey foreign key (oficio_codigo)
    references empleo.oficio (codigo) on delete restrict
);
create index requisito_de_oficio_oficio on empleo.requisito_de_oficio (oficio_codigo);
comment on table empleo.requisito_de_oficio is 'En qué oficios sale cada requisito que no es de todo oficio (RF-TAL-30).';
comment on column empleo.requisito_de_oficio.pais_codigo is 'El país del requisito.';
comment on column empleo.requisito_de_oficio.requisito_codigo is 'El requisito.';
comment on column empleo.requisito_de_oficio.oficio_codigo is 'El oficio donde sale.';
comment on column empleo.requisito_de_oficio.creado_en is 'Cuándo entró a la lista.';
select nucleo.preparar_tabla('empleo.requisito_de_oficio', 'catalogo');
select nucleo.prohibir_borrado('empleo.requisito_de_oficio');

-- ---------------------------------------------------------------------------
-- Los topes, con fecha y para todo país
-- ---------------------------------------------------------------------------
alter table empleo.politica add constraint politica_perfil_en_su_rango check (
  clave not in ('talento.oficios_del_perfil', 'talento.trabajos_anteriores_del_perfil',
                'talento.distritos_del_perfil', 'talento.dias_de_empezar_ya')
  or (valor >= 1 and valor <= case when clave = 'talento.dias_de_empezar_ya' then 365 else 10 end));
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje, talento.letras_maximas_del_mensaje, talento.dias_por_vencer, talento.oficios_del_perfil, talento.trabajos_anteriores_del_perfil, talento.distritos_del_perfil o talento.dias_de_empezar_ya.';
-- Los oficios empiezan en 10, lo que acepta la web de hoy. Bajan a 5 con otra fila,
-- en la solicitud que publica la pantalla nueva: con 5 desde aquí, la web de antes
-- respondería un error que no sabe explicar.
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.oficios_del_perfil', '2026-12-01', 10, 'El máximo de antes de RF-TAL-53 (R3)'),
  (nucleo.uuid_nuevo(), null, 'talento.trabajos_anteriores_del_perfil', '2026-12-01', 3, 'RF-TAL-53, decidido por FA el 23-dic-2026'),
  (nucleo.uuid_nuevo(), null, 'talento.distritos_del_perfil', '2026-12-01', 5, 'RF-TAL-53, decidido por FA el 23-dic-2026'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_de_empezar_ya', '2026-12-01', 14, 'RF-TAL-53, decidido por FA el 23-dic-2026');

-- ---------------------------------------------------------------------------
-- Lo que lee la web para armar la pantalla: las listas activas y los topes
-- ---------------------------------------------------------------------------
create function empleo.listas_del_perfil(p_pais_codigo text) returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
  select pg_catalog.jsonb_build_object(
    'pais', p_pais_codigo,
    'topes', pg_catalog.jsonb_build_object(
      'oficios', empleo.politica_de_hoy(p_pais_codigo, 'talento.oficios_del_perfil'),
      'trabajosAnteriores', empleo.politica_de_hoy(p_pais_codigo, 'talento.trabajos_anteriores_del_perfil'),
      'distritos', empleo.politica_de_hoy(p_pais_codigo, 'talento.distritos_del_perfil'),
      'diasDeEmpezarYa', empleo.politica_de_hoy(p_pais_codigo, 'talento.dias_de_empezar_ya')),
    'opciones', coalesce((
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('lista', o.lista, 'codigo', o.codigo, 'nombre', o.nombre)
                                  order by o.lista, o.orden, o.codigo)
        from empleo.opcion_de_perfil o
       where o.pais_codigo = p_pais_codigo and o.estado = 'activo'), '[]'::jsonb))
$$;
comment on function empleo.listas_del_perfil(text) is 'Las opciones activas de cada lista del perfil de un país y los topes que rigen hoy (RF-TAL-53). Un país sin listas responde con ninguna opción. Es un dato del país: no mira quién pide.';
select nucleo.preparar_puerta('empleo.listas_del_perfil(text)');
grant execute on function empleo.listas_del_perfil(text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Qué deja enviar cada versión del consentimiento
-- ---------------------------------------------------------------------------
alter table empleo.consentimiento_version add column incluye_lo_elegido boolean not null default false;
comment on column empleo.consentimiento_version.incluye_lo_elegido is 'Si su texto dice que el negocio verá lo que la persona elige de las listas (estudios, experiencia, trabajos, horarios, jornadas, distritos, si puede empezar ya y lo que sabe hacer; RF-TAL-53). Si no lo dice, la copia no lo lleva.';
