-- Lo que corrigió la revisión adversaria de la rebanada R1 (ola 5). Solo agrega.
-- Errores propios nuevos:
--   CV037  repetir el op_id del alta de un negocio donde la cuenta ya no tiene
--          una membresía activa, o que ya no está activo
--   CV038  la zona horaria del local no es una zona IANA que exista
--   CV039  una cuenta nace sin un alta permitida vigente para su correo
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- RNF-SEG-01: repetir el op_id del alta no se salta al portero. Antes, la rama
-- del op_id repetido firmaba el contexto del negocio guardado sin revisar la
-- membresía ni el estado del negocio.
-- ---------------------------------------------------------------------------
-- reemplaza: identidad.abrir_negocio (20261207140000_identidad.sql). Misma
-- firma; con el op_id repetido revisa lo mismo que portero.abrir_negocio antes
-- de devolver el negocio abierto, y si no pasa falla con CV037 sin abrir nada.
create or replace function identidad.abrir_negocio(
  p_op_id uuid,
  p_nombre text,
  p_identificador_tributario text,
  p_pais_codigo text,
  p_local_nombre text,
  p_local_direccion text,
  p_division_territorial text,
  p_zona_horaria text
) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_tenant uuid;
  v_empresa uuid := nucleo.uuid_nuevo();
  v_local uuid := nucleo.uuid_nuevo();
  v_membresia uuid := nucleo.uuid_nuevo();
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Abrir un negocio pide una cuenta abierta por el portero, sin negocio activo'
      using errcode = 'CV036';
  end if;
  if p_op_id is null then
    raise exception 'Abrir un negocio pide su op_id' using errcode = '22004';
  end if;
  -- Dos pedidos con el mismo op_id a la vez: el segundo espera al primero.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_cuenta::text || '|' || p_op_id::text, 0));
  select a.negocio_id into v_tenant from control.alta_de_negocio a
    where a.cuenta_id = v_cuenta and a.op_id = p_op_id and a.estado = 'activo';
  if found then
    -- Lo mismo que portero.abrir_negocio: se abre para mirar con la seguridad
    -- por fila de ese negocio, y se cierra si la membresía no está vigente.
    perform nucleo.firmar_contexto(v_tenant, v_cuenta);
    if not exists (select 1 from identidad.membresia m
                   join nucleo.tenant t on t.id = m.tenant_id
                   where m.tenant_id = v_tenant and m.cuenta_id = v_cuenta
                     and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
      perform nucleo.firmar_contexto(null, v_cuenta);
      raise exception 'El negocio de esa operación ya no está abierto para esta cuenta'
        using errcode = 'CV037';
    end if;
    return v_tenant;
  end if;

  v_tenant := nucleo.uuid_nuevo();
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  insert into nucleo.tenant (id, nombre) values (v_tenant, p_nombre);
  insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo)
    values (v_tenant, v_empresa, p_identificador_tributario, p_pais_codigo);
  insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, division_territorial, zona_horaria)
    values (v_tenant, v_local, v_empresa, p_local_nombre, p_local_direccion, p_division_territorial, p_zona_horaria);
  insert into identidad.membresia (tenant_id, id, cuenta_id, principal, situacion)
    values (v_tenant, v_membresia, v_cuenta, true, 'activa');
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (v_tenant, nucleo.uuid_nuevo(), v_membresia, 'dueno', null);
  insert into control.alta_de_negocio (id, cuenta_id, op_id, negocio_id)
    values (nucleo.uuid_nuevo(), v_cuenta, p_op_id, v_tenant);
  return v_tenant;
end
$$;
comment on function identidad.abrir_negocio(uuid, text, text, text, text, text, text, text) is 'Abre un negocio para la cuenta abierta por el portero: el negocio, su empresa, su local y su membresía de dueño principal, enteros o nada. El mismo op_id devuelve el mismo negocio, abierto, solo si la cuenta sigue con una membresía activa en él y el negocio sigue activo; si no, CV037 y no abre nada.';

-- ---------------------------------------------------------------------------
-- RF-TAL-02: la zona horaria del local es una zona IANA que existe. De ella
-- sale el día de cada hecho; una que no existe rompe cada «at time zone».
-- ---------------------------------------------------------------------------
create function nucleo.revisar_zona_horaria() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = new.zona_horaria) then
    raise exception 'La zona horaria % no existe', new.zona_horaria using errcode = 'CV038';
  end if;
  return new;
end
$$;
comment on function nucleo.revisar_zona_horaria() is 'Frena (CV038) un local cuya zona horaria no es una zona IANA que la base conoce.';
create trigger zona_horaria before insert or update of zona_horaria on nucleo.establecimiento
  for each row execute function nucleo.revisar_zona_horaria();
alter table nucleo.establecimiento enable always trigger zona_horaria;

-- ---------------------------------------------------------------------------
-- RF-TAL-01: el correo va en minúsculas, como lo busca el gancho del alta, y
-- sin el correo verificado y un alta vigente no nace la cuenta. El gancho de
-- Better Auth es la primera barrera; la base, la segunda.
-- ---------------------------------------------------------------------------
alter table control.alta_permitida
  add constraint alta_permitida_correo_en_minusculas check (correo = pg_catalog.lower(correo));
alter table control.cuenta
  add constraint cuenta_correo_en_minusculas check (correo = pg_catalog.lower(correo));
alter table control.cuenta
  add constraint cuenta_correo_verificado check (correo_verificado);
comment on column control.cuenta.correo_verificado is 'Si el proveedor dice que el correo está verificado. Sin eso no nace la cuenta: lo exige la base.';

create function identidad.revisar_alta_de_cuenta() returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
begin
  if not exists (select 1 from control.alta_permitida a
                 where a.correo = new.correo and a.estado = 'activo'
                   and a.vigente_desde <= pg_catalog.now()
                   and (a.vigente_hasta is null or pg_catalog.now() < a.vigente_hasta)) then
    raise exception 'El correo no tiene un alta permitida vigente' using errcode = 'CV039';
  end if;
  return new;
end
$$;
comment on function identidad.revisar_alta_de_cuenta() is 'Frena (CV039) una cuenta que nace sin un alta permitida vigente para su correo (RF-TAL-01).';
create trigger alta_vigente before insert on control.cuenta
  for each row execute function identidad.revisar_alta_de_cuenta();
alter table control.cuenta enable always trigger alta_vigente;

-- ---------------------------------------------------------------------------
-- BD-09: las tablas de control que edita Better Auth llevan sus sellos, y los
-- pone la base. Better Auth no tiene actor: creado_por y actualizado_por
-- quedan vacíos cuando escribe él.
-- ---------------------------------------------------------------------------
create function nucleo.sellar_fila_de_control() returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.now();
    new.creado_por := nucleo.actor_actual();
    new.actualizado_en := new.creado_en;
    new.actualizado_por := new.creado_por;
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.creado_por := old.creado_por;
    new.actualizado_en := pg_catalog.now();
    new.actualizado_por := nucleo.actor_actual();
    new.version := old.version + 1;
  end if;
  return new;
end
$$;
comment on function nucleo.sellar_fila_de_control() is 'Los sellos de una tabla de control que se edita, como nucleo.sellar_fila. Corre como su dueño: el rol de Better Auth no lee el contexto.';

do $$
declare
  v_tabla text;
begin
  foreach v_tabla in array array['control.cuenta', 'control.proveedor_cuenta', 'control.sesion', 'control.verificacion'] loop
    execute format('alter table %s add column creado_por uuid, add column actualizado_por uuid, add column version integer not null default 1', v_tabla);
    execute format('alter table %s add constraint %s_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict',
                   v_tabla, pg_catalog.split_part(v_tabla, '.', 2));
    execute format('alter table %s add constraint %s_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict',
                   v_tabla, pg_catalog.split_part(v_tabla, '.', 2));
    execute format('comment on column %s.creado_por is %L', v_tabla, 'Quién la creó, si actuó una cuenta abierta por el portero. Vacío cuando escribe Better Auth. Lo pone la base.');
    execute format('comment on column %s.actualizado_por is %L', v_tabla, 'Quién la cambió por última vez, si actuó una cuenta abierta por el portero. Lo pone la base.');
    execute format('comment on column %s.version is %L', v_tabla, 'Sube en cada cambio. La pone la base.');
    execute format('comment on column %s.creado_en is %L', v_tabla, 'Cuándo nació. Lo pone la base.');
    execute format('comment on column %s.actualizado_en is %L', v_tabla, 'Cuándo cambió por última vez. Lo pone la base.');
    execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila_de_control()', v_tabla);
    execute format('alter table %s enable always trigger sello', v_tabla);
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- RF-NEG-04: nunca un negocio activo sin dueño principal. También al volver a
-- activo, y dos transacciones que tocan el mismo negocio se revisan en fila:
-- la segunda espera a la primera y ve lo que confirmó.
-- ---------------------------------------------------------------------------
-- reemplaza: identidad.revisar_principal (20261207140000_identidad.sql). Misma
-- firma; antes de mirar toma un candado por negocio hasta el final de la
-- transacción, para que el sesgo de escritura no deje un negocio sin dueño.
create or replace function identidad.revisar_principal() returns trigger
  language plpgsql
  set search_path = ''
  as $$
declare
  v_tenant uuid;
begin
  if tg_table_name = 'tenant' then
    v_tenant := new.id;
  else
    v_tenant := new.tenant_id;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('principal|' || v_tenant::text, 0));
  if exists (select 1 from nucleo.tenant t where t.id = v_tenant and t.estado = 'activo')
     and not identidad.quedan_duenos(v_tenant) then
    raise exception 'El negocio % queda sin dueño principal', v_tenant using errcode = 'CV034';
  end if;
  return null;
end
$$;
comment on function identidad.revisar_principal() is 'Al final de la transacción, frena un negocio activo sin dueño principal (CV034). Revisa un negocio a la vez: quien llega segundo espera.';
create constraint trigger sin_principal_al_cambiar after update of estado on nucleo.tenant
  deferrable initially deferred for each row execute function identidad.revisar_principal();
alter table nucleo.tenant enable always trigger sin_principal_al_cambiar;

-- ---------------------------------------------------------------------------
-- BD-11: la relación de la asignación con su local tiene su índice.
-- ---------------------------------------------------------------------------
create index asignacion_establecimiento on identidad.asignacion (tenant_id, establecimiento_id);

-- ---------------------------------------------------------------------------
-- BD-13 y BD-17: lo que es de una persona va marcado y sin estadísticas. En
-- una persona natural, el RUC lleva su DNI, la razón social es su nombre, el
-- local suele ser su casa y el negocio suele llevar su nombre.
-- ---------------------------------------------------------------------------
comment on column nucleo.tenant.nombre is '[personal] El nombre con que el dueño reconoce su negocio. En una persona natural suele ser el suyo.';
comment on column nucleo.empresa.identificador_tributario is '[personal] El identificador tributario (el RUC en el Perú), tal como lo valida el paquete del país. El de una persona natural lleva su documento de identidad.';
comment on column nucleo.empresa.razon_social is '[personal] La razón social que da la consulta del identificador. En una persona natural es su nombre. Vacía hasta consultarla.';
comment on column nucleo.establecimiento.direccion is '[personal] La dirección exacta. Nunca sale en lo público: el local de una microempresa suele ser la casa de la persona.';
comment on column nucleo.establecimiento.division_territorial is '[personal] El código de su división territorial (el ubigeo en el Perú). Junto con la dirección, dice dónde vive la persona. El catálogo llega con el paquete del país.';
comment on column control.sesion.agente is '[personal] El navegador que abrió la sesión: liga un equipo a una persona.';
alter table nucleo.tenant alter column nombre set statistics 0;
alter table nucleo.empresa alter column identificador_tributario set statistics 0;
alter table nucleo.empresa alter column razon_social set statistics 0;
alter table nucleo.establecimiento alter column direccion set statistics 0;
alter table nucleo.establecimiento alter column division_territorial set statistics 0;
alter table control.sesion alter column agente set statistics 0;
