-- Los catálogos y los tres datos de la ficha del negocio (RF-TAL-54; R46 de
-- Talento, T2).
--
-- A qué se dedica un negocio y cuántas personas trabajan se eligen de una lista;
-- el equipo no aprueba un nombre o una frase sin un motivo de otra. Las tres son
-- datos: se cambian con una migración que aprueba un administrador.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

lock table empleo.politica in access exclusive mode;

-- ---------------------------------------------------------------------------
-- A qué se dedica
-- ---------------------------------------------------------------------------
create table empleo.giro_del_negocio (
  codigo text not null constraint giro_del_negocio_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  se_muestra boolean not null default true,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint giro_del_negocio_pkey primary key (codigo)
);
comment on table empleo.giro_del_negocio is 'La lista cerrada de a qué se dedica un negocio (RF-TAL-54). Se cambia con una migración que aprueba un administrador del repositorio.';
comment on column empleo.giro_del_negocio.codigo is 'El código estable.';
comment on column empleo.giro_del_negocio.clave_de_texto is 'La clave de su texto en el catálogo de textos: lo leen el negocio y quien busca trabajo.';
comment on column empleo.giro_del_negocio.se_muestra is 'Si el público lo lee en el aviso. Falso en «Otro», que no dice nada: el aviso no muestra a qué se dedica.';
comment on column empleo.giro_del_negocio.orden is 'En qué orden se muestran.';
comment on column empleo.giro_del_negocio.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('empleo.giro_del_negocio', 'catalogo');
select nucleo.prohibir_borrado('empleo.giro_del_negocio');
grant select on empleo.giro_del_negocio to coddvisor_puertas_empleo;

insert into empleo.giro_del_negocio (codigo, clave_de_texto, se_muestra, orden) values
  ('bodega', 'talento.negocio.giros.bodega', true, 1),
  ('panaderia', 'talento.negocio.giros.panaderia', true, 2),
  ('restaurante', 'talento.negocio.giros.restaurante', true, 3),
  ('cafeteria', 'talento.negocio.giros.cafeteria', true, 4),
  ('ferreteria', 'talento.negocio.giros.ferreteria', true, 5),
  ('lavanderia', 'talento.negocio.giros.lavanderia', true, 6),
  ('taller', 'talento.negocio.giros.taller', true, 7),
  ('tienda_de_ropa', 'talento.negocio.giros.tienda_de_ropa', true, 8),
  ('botica', 'talento.negocio.giros.botica', true, 9),
  ('peluqueria', 'talento.negocio.giros.peluqueria', true, 10),
  ('libreria', 'talento.negocio.giros.libreria', true, 11),
  ('transporte', 'talento.negocio.giros.transporte', true, 12),
  ('construccion', 'talento.negocio.giros.construccion', true, 13),
  ('colegio', 'talento.negocio.giros.colegio', true, 14),
  ('oficina', 'talento.negocio.giros.oficina', true, 15),
  ('otro', 'talento.negocio.giros.otro', false, 16);

-- ---------------------------------------------------------------------------
-- Cuántas personas trabajan
-- ---------------------------------------------------------------------------
create table empleo.tamano_del_negocio (
  codigo text not null constraint tamano_del_negocio_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint tamano_del_negocio_pkey primary key (codigo)
);
comment on table empleo.tamano_del_negocio is 'La lista cerrada de cuántas personas trabajan en un negocio, en rangos y nunca la cifra (RF-TAL-54). Se cambia con una migración que aprueba un administrador del repositorio.';
comment on column empleo.tamano_del_negocio.codigo is 'El código estable del rango.';
comment on column empleo.tamano_del_negocio.clave_de_texto is 'La clave de su texto en el catálogo de textos: lo leen el negocio y quien busca trabajo.';
comment on column empleo.tamano_del_negocio.orden is 'En qué orden se muestran, del más chico al más grande.';
comment on column empleo.tamano_del_negocio.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('empleo.tamano_del_negocio', 'catalogo');
select nucleo.prohibir_borrado('empleo.tamano_del_negocio');
grant select on empleo.tamano_del_negocio to coddvisor_puertas_empleo;

insert into empleo.tamano_del_negocio (codigo, clave_de_texto, orden) values
  ('de_uno_a_tres', 'talento.negocio.tamanos.de_uno_a_tres', 1),
  ('de_cuatro_a_diez', 'talento.negocio.tamanos.de_cuatro_a_diez', 2),
  ('de_once_a_cincuenta', 'talento.negocio.tamanos.de_once_a_cincuenta', 3),
  ('mas_de_cincuenta', 'talento.negocio.tamanos.mas_de_cincuenta', 4);

-- ---------------------------------------------------------------------------
-- Por qué el equipo no aprueba un nombre o una frase
-- ---------------------------------------------------------------------------
create table empleo.motivo_de_la_ficha (
  codigo text not null constraint motivo_de_la_ficha_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint motivo_de_la_ficha_pkey primary key (codigo)
);
comment on table empleo.motivo_de_la_ficha is 'La lista cerrada de motivos con que el equipo de Coddvisor no aprueba el nombre o la frase de un negocio (RF-TAL-54). Se cambia con una migración que aprueba un administrador del repositorio.';
comment on column empleo.motivo_de_la_ficha.codigo is 'El código estable del motivo.';
comment on column empleo.motivo_de_la_ficha.clave_de_texto is 'La clave de su texto en el catálogo de textos: lo leen el equipo y el negocio.';
comment on column empleo.motivo_de_la_ficha.orden is 'En qué orden se muestran.';
comment on column empleo.motivo_de_la_ficha.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('empleo.motivo_de_la_ficha', 'catalogo');
select nucleo.prohibir_borrado('empleo.motivo_de_la_ficha');
grant select on empleo.motivo_de_la_ficha to coddvisor_puertas_empleo;

insert into empleo.motivo_de_la_ficha (codigo, clave_de_texto, orden) values
  ('nombre_de_otro_negocio', 'talento.negocio.motivos.nombre_de_otro_negocio', 1),
  ('no_es_el_mismo_negocio', 'talento.negocio.motivos.no_es_el_mismo_negocio', 2),
  ('trae_contactos', 'talento.negocio.motivos.trae_contactos', 3),
  ('pide_dinero', 'talento.negocio.motivos.pide_dinero', 4),
  ('ofende_o_discrimina', 'talento.negocio.motivos.ofende_o_discrimina', 5),
  ('no_se_entiende', 'talento.negocio.motivos.no_se_entiende', 6);

-- ---------------------------------------------------------------------------
-- Los tres datos con fecha
-- ---------------------------------------------------------------------------
-- Un largo o un plazo en cero no significan nada, y uno sin techo no entra en las
-- columnas ni en una fecha.
alter table empleo.politica add constraint politica_ficha_entre_uno_y_techo check (
  clave not in ('talento.letras_de_la_frase', 'talento.letras_del_nombre_del_negocio', 'talento.dias_de_cambios_de_la_ficha')
  or valor between 1 and 10000);
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.letras_de_la_frase', '2026-12-01', 160, 'RF-TAL-54, decidido por FA el 23-dic-2026'),
  (nucleo.uuid_nuevo(), null, 'talento.letras_del_nombre_del_negocio', '2026-12-01', 120, 'RF-TAL-54, decidido por FA el 23-dic-2026'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_de_cambios_de_la_ficha', '2026-12-01', 180, 'RF-TAL-54, decidido por FA el 23-dic-2026; pendiente de confirmar con el abogado');
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje, talento.letras_maximas_del_mensaje, talento.dias_por_vencer, talento.letras_de_la_frase, talento.letras_del_nombre_del_negocio o talento.dias_de_cambios_de_la_ficha.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, para decir que un aviso está por vencer, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día, o cuántos mensajes a Coddvisor en un día, cuántos días se guardan y cuántas letras llevan (RF-TAL-47), o cuántas letras llevan el nombre y la frase de un negocio y cuántos días se guarda el texto de un cambio resuelto (RF-TAL-54).';
