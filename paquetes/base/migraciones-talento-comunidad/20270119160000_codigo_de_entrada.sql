-- Los códigos con que se entra a Talento con el correo (RF-TAL-55, RNF-PRI-06;
-- R47 de Talento, T7, decisiones 1, 2 y 6).
--
-- Cada código pedido es una fila. Guarda huellas: la del correo, que calcula la
-- base con su propio secreto; la de la conexión y el resumen del código, que
-- calcula el servidor con el suyo. Nunca el correo, el código, el nombre ni la
-- dirección de internet. Los topes se cuentan en esta misma tabla.
--
-- Quien pide un código todavía no es nadie: sus sellos no dicen quién (excepción
-- a BD-09, como la de control.lectura_del_equipo), y una regla lo exige.
--
-- No la leen ni la escriben la aplicación, Better Auth ni los trabajos: solo las
-- puertas de identidad.
-- Errores propios: ninguno. Usa CV002 y CV004.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into identidad.regla (clave, valor) values
  ('identidad.cifras_del_codigo', 6),
  ('identidad.minutos_del_codigo', 10),
  ('identidad.intentos_del_codigo', 5),
  ('identidad.segundos_entre_codigos', 60),
  ('identidad.codigos_por_correo_por_hora', 5),
  ('identidad.codigos_por_correo_al_dia', 10),
  ('identidad.codigos_por_conexion_por_hora', 100),
  ('identidad.codigos_por_conexion_al_dia', 500),
  ('identidad.minutos_para_decir_el_nombre', 10),
  ('identidad.dias_para_vaciar_un_codigo', 30);

create table control.codigo_de_entrada (
  id uuid not null,
  op_id uuid not null,
  para text not null default 'entrar' constraint codigo_de_entrada_para_valido check (para in ('entrar')),
  huella_del_correo text constraint codigo_de_entrada_correo_es_huella check (huella_del_correo ~ '^[0-9a-f]{64}$'),
  huella_de_la_conexion text constraint codigo_de_entrada_conexion_es_huella check (huella_de_la_conexion ~ '^[0-9a-f]{64}$'),
  resumen_del_codigo text constraint codigo_de_entrada_codigo_es_resumen check (resumen_del_codigo ~ '^[0-9a-f]{64}$'),
  situacion text not null default 'pendiente'
    constraint codigo_de_entrada_situacion_valida check (situacion in ('pendiente', 'acertado', 'usado', 'reemplazado', 'agotado')),
  envio text not null default 'sin_saber'
    constraint codigo_de_entrada_envio_valido check (envio in ('sin_saber', 'salio', 'no_salio')),
  intentos_fallidos smallint not null default 0
    constraint codigo_de_entrada_intentos_validos check (intentos_fallidos >= 0),
  pedido_en timestamptz not null,
  vence_en timestamptz not null,
  acertado_en timestamptz,
  acertado_vence_en timestamptz,
  ultimo_error_op_id uuid,
  entrada_op_id uuid,
  sesion_id uuid,
  vaciado_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint codigo_de_entrada_pkey primary key (id),
  constraint codigo_de_entrada_op_id_unico unique (op_id),
  constraint codigo_de_entrada_sesion_fkey foreign key (sesion_id) references control.sesion (id) on delete restrict,
  constraint codigo_de_entrada_vence_despues check (vence_en > pedido_en),
  constraint codigo_de_entrada_acertado_entero check ((acertado_en is null) = (acertado_vence_en is null)),
  constraint codigo_de_entrada_acertado_con_fecha check (situacion not in ('acertado', 'usado') or acertado_en is not null or vaciado_en is not null),
  constraint codigo_de_entrada_usado_con_su_operacion check ((situacion = 'usado') = (entrada_op_id is not null)),
  constraint codigo_de_entrada_sesion_de_uno_usado check (sesion_id is null or situacion = 'usado'),
  constraint codigo_de_entrada_vacio_entero check (
    case when vaciado_en is null then huella_del_correo is not null and resumen_del_codigo is not null
         else huella_del_correo is null and huella_de_la_conexion is null and resumen_del_codigo is null and sesion_id is null
              and acertado_en is null end),
  constraint codigo_de_entrada_sellos_sin_quien check (creado_por is null and actualizado_por is null)
);
comment on table control.codigo_de_entrada is 'Cada código pedido para entrar a Talento con el correo (RF-TAL-55): sus huellas, cómo va y sus fechas. De aquí salen también los topes. Nunca guarda el correo, el código, el nombre ni la dirección de internet. La escriben y la leen solo las puertas de identidad.';
comment on column control.codigo_de_entrada.id is 'UUIDv7 que crea el servidor: de él sale el código, con una llave que la base no tiene.';
comment on column control.codigo_de_entrada.op_id is 'El número de la operación de pedirlo, que manda la pantalla: repetirlo devuelve el mismo código.';
comment on column control.codigo_de_entrada.para is 'Para qué se pidió: entrar. Un código pedido para una cosa no sirve para otra.';
comment on column control.codigo_de_entrada.huella_del_correo is '[personal] La huella del correo, firmada con el secreto de la base (identidad.huella_del_correo). Con ella se cuentan sus topes y se encuentran sus códigos al olvidar a la persona. Vacía al vaciar la fila.';
comment on column control.codigo_de_entrada.huella_de_la_conexion is '[personal] La huella de la dirección de internet desde donde se pidió, firmada con el secreto del servidor: las direcciones se pueden probar todas. Con ella se cuenta el tope por conexión. Se vacía en la primera limpieza desde que cumple un día.';
comment on column control.codigo_de_entrada.resumen_del_codigo is '[sensible] El resumen del código, firmado con el secreto del servidor y atado a este id: sin ese secreto, probar todos los números no lo descubre. Vacío al vaciar la fila.';
comment on column control.codigo_de_entrada.situacion is 'pendiente: espera que lo escriban. acertado: lo escribieron bien y falta que la persona diga su nombre. usado: ya se resolvió, con una sesión o con un no. reemplazado: el mismo navegador pidió otro. agotado: se escribió mal demasiadas veces. Vencido no es una situación: lo dicen las fechas. Su ciclo de vida, aparte de estado.';
comment on column control.codigo_de_entrada.envio is 'Si el correo salió: sin_saber (todavía no se dijo, o el proveedor no respondió), salio o no_salio. Uno que no salió no gasta el tope del correo, y sí el de la conexión.';
comment on column control.codigo_de_entrada.intentos_fallidos is 'Cuántas veces se escribió mal.';
comment on column control.codigo_de_entrada.pedido_en is 'Cuándo se pidió. De aquí corren los topes, la espera para pedir otro y los plazos para vaciar.';
comment on column control.codigo_de_entrada.vence_en is 'Hasta cuándo se puede escribir, sin incluirlo.';
comment on column control.codigo_de_entrada.acertado_en is 'Cuándo se escribió bien. Vacío si nunca, y al vaciar la fila: es la misma hora en que nació su sesión, y con ella se encontraría a la persona.';
comment on column control.codigo_de_entrada.acertado_vence_en is 'Hasta cuándo sirve haberlo acertado, sin incluirlo: para decir el nombre o para repetir la misma operación. Vacío con acertado_en.';
comment on column control.codigo_de_entrada.ultimo_error_op_id is 'La operación del último intento que no coincidió: repetirla responde lo mismo, sin mirar el código y sin gastar otro intento.';
comment on column control.codigo_de_entrada.entrada_op_id is 'La operación que lo usó: solo ella, repetida, puede cerrar la sesión que abrió y abrir otra.';
comment on column control.codigo_de_entrada.sesion_id is 'La sesión que abrió. Vacía si no abrió ninguna o al vaciar la fila.';
comment on column control.codigo_de_entrada.vaciado_en is 'Cuándo se vaciaron sus huellas, su resumen, su sesión y cuándo se acertó. Vacío mientras los guarda. Al olvidar es la misma hora de control.olvido, que solo se lee con acceso directo a la base.';
comment on column control.codigo_de_entrada.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column control.codigo_de_entrada.creado_por is 'Siempre vacío: quien pide un código todavía no es nadie. Lo exige una regla.';
comment on column control.codigo_de_entrada.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.codigo_de_entrada.actualizado_por is 'Siempre vacío, como creado_por.';
comment on column control.codigo_de_entrada.version is 'Sube en cada cambio. La pone la base.';
alter table control.codigo_de_entrada
  alter column huella_del_correo set statistics 0,
  alter column huella_de_la_conexion set statistics 0,
  alter column resumen_del_codigo set statistics 0;
select nucleo.preparar_tabla('control.codigo_de_entrada', 'control');
select nucleo.prohibir_borrado('control.codigo_de_entrada');
alter table control.codigo_de_entrada add constraint codigo_de_entrada_vacio_es_eliminado
  check ((estado = 'eliminado') = (vaciado_en is not null));
create trigger sello before insert or update on control.codigo_de_entrada
  for each row execute function nucleo.sellar_fila_de_control();

-- Los topes por correo y por conexión, y olvidar a la persona.
create index codigo_de_entrada_del_correo on control.codigo_de_entrada (huella_del_correo, pedido_en)
  where huella_del_correo is not null;
create index codigo_de_entrada_de_la_conexion on control.codigo_de_entrada (huella_de_la_conexion, pedido_en)
  where huella_de_la_conexion is not null;
-- Los dos plazos para vaciar.
create index codigo_de_entrada_conexion_por_vaciar on control.codigo_de_entrada (pedido_en, id)
  where huella_de_la_conexion is not null;
create index codigo_de_entrada_por_vaciar on control.codigo_de_entrada (pedido_en, id) where vaciado_en is null;
-- Una sesión la abre un solo código.
create unique index codigo_de_entrada_de_la_sesion on control.codigo_de_entrada (sesion_id) where sesion_id is not null;

grant select, insert, update on control.codigo_de_entrada to coddvisor_puertas_identidad;

create function identidad.codigo_solo_avanza() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if old.vaciado_en is not null then
    raise exception 'Un código ya vaciado no cambia' using errcode = 'CV004';
  end if;
  if (new.id, new.op_id, new.para, new.pedido_en, new.vence_en)
       is distinct from (old.id, old.op_id, old.para, old.pedido_en, old.vence_en)
     -- Una huella solo se vacía.
     or (new.huella_del_correo is not null and new.huella_del_correo is distinct from old.huella_del_correo)
     or (new.huella_de_la_conexion is not null and new.huella_de_la_conexion is distinct from old.huella_de_la_conexion)
     or (new.resumen_del_codigo is not null and new.resumen_del_codigo is distinct from old.resumen_del_codigo)
     or new.intentos_fallidos < old.intentos_fallidos
     or (old.acertado_en is not null and new.vaciado_en is null
         and (new.acertado_en, new.acertado_vence_en) is distinct from (old.acertado_en, old.acertado_vence_en))
     or (old.entrada_op_id is not null and new.entrada_op_id is distinct from old.entrada_op_id)
     or (old.envio = 'salio' and new.envio <> 'salio')
     or (new.situacion <> old.situacion
         and not (old.situacion = 'pendiente'
                  or (old.situacion = 'acertado' and new.situacion <> 'pendiente'))) then
    raise exception 'Un código solo avanza: no vuelve a servir, no recupera intentos y no cambia de correo' using errcode = 'CV002';
  end if;
  return new;
end
$$;
comment on function identidad.codigo_solo_avanza() is 'Frena un cambio de control.codigo_de_entrada que lo haga volver a servir, recuperar intentos, vencer más tarde o ser de otro correo (CV002), y todo cambio de uno ya vaciado (CV004) (RF-TAL-55).';
revoke execute on function identidad.codigo_solo_avanza() from public;
create trigger solo_avanza before update on control.codigo_de_entrada
  for each row execute function identidad.codigo_solo_avanza();
alter table control.codigo_de_entrada enable always trigger solo_avanza;
