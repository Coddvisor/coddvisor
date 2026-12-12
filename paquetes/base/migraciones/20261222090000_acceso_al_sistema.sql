-- El acceso al sistema es del negocio (RF-NEG-01, RNF-SEG-01). Plan:
-- arquitectura/funciones/2026-12-12-entrar-con-google, decisión 1; T2 de sus
-- tareas. Solo agrega, salvo tres funciones que se reemplazan con la misma
-- firma (más abajo, con su marca).
--
--   * control.sistema_del_negocio: una fila dice que un negocio tiene un
--     sistema, desde cuándo y quién se lo dio, sin períodos cruzados. Los
--     negocios que ya existen quedan sin fila, o sea sin acceso. Nadie de la
--     aplicación escribe aquí todavía: esa puerta la pone «Dar acceso por
--     invitación».
--   * control.sistema_del_equipo.requiere_acceso: si el sistema pide ese
--     acceso. Verdadero en el sistema, falso en Talento.
--   * control.llave_del_portero.sistema_codigo: de qué sistema es cada llave.
--     Las de antes son de Talento. La misma llave no se anota en dos sistemas.
--   * portero.abrir_negocio conserva su firma y, con la llave de un sistema que
--     pide acceso, exige además que el negocio lo tenga hoy. Así ninguna ruta
--     puede olvidarse de preguntarlo.
--   * portero.sistema_de_la_llave: el servidor pregunta al arrancar de qué
--     sistema es su llave; si no es la suya, no arranca.
--   * control.sesion.sistema_codigo y ultimo_uso_en (T3): una sesión es de un
--     solo sistema, y las que ya existían son de Talento. Una del sistema nace
--     solo para quien trabaja en un negocio que lo tiene. Better Auth no cambia
--     ni el sistema ni el último uso.
--
-- Errores propios nuevos:
--   CV142  una sesión del sistema para quien no trabaja en ningún negocio con él
--   CV143  una sesión que cambia de sistema
-- Una llave que no es del servidor sigue siendo CV035; quien no puede abrir
-- recibe falso, como antes.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Qué sistema pide el acceso del negocio.
-- ---------------------------------------------------------------------------
-- Un sistema nuevo lo pide, salvo que su migración diga lo contrario: falla
-- cerrado. Talento no lo pide.
alter table control.sistema_del_equipo add column requiere_acceso boolean not null default true;
update control.sistema_del_equipo set requiere_acceso = false where codigo = 'talento';
comment on column control.sistema_del_equipo.requiere_acceso is 'Verdadero si en ese sistema entra solo quien trabaja en un negocio que lo tiene (control.sistema_del_negocio): el sistema, y todo sistema nuevo salvo que su migración diga lo contrario. Falso si basta con ser integrante del negocio: Talento.';

-- ---------------------------------------------------------------------------
-- El acceso de cada negocio.
-- ---------------------------------------------------------------------------
create table control.sistema_del_negocio (
  id uuid not null,
  negocio_id uuid not null,
  sistema_codigo text not null,
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint sistema_del_negocio_pkey primary key (id),
  constraint sistema_del_negocio_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde),
  constraint sistema_del_negocio_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict,
  constraint sistema_del_negocio_sistema_fkey foreign key (sistema_codigo) references control.sistema_del_equipo (codigo) on delete restrict,
  constraint sistema_del_negocio_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint sistema_del_negocio_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table control.sistema_del_negocio is 'Qué negocio tiene qué sistema, desde cuándo y quién se lo dio (RF-NEG-01, decisión 1 del plan de «Entrar con Google»). El acceso es del negocio, no de la cuenta: sin una fila vigente, nadie entra a ese negocio en ese sistema. Dos períodos del mismo negocio y sistema no se cruzan. No es de ningún negocio porque lo da el equipo de Coddvisor; la aplicación no la lee: la leen el portero y las puertas de identidad.';
comment on column control.sistema_del_negocio.id is 'UUIDv7.';
comment on column control.sistema_del_negocio.negocio_id is 'El negocio. No se llama tenant_id: esta tabla es del plano de control.';
comment on column control.sistema_del_negocio.sistema_codigo is 'El sistema que tiene, del catálogo control.sistema_del_equipo.';
comment on column control.sistema_del_negocio.vigente_desde is 'Desde cuándo lo tiene.';
comment on column control.sistema_del_negocio.vigente_hasta is 'Hasta cuándo, sin incluirlo. Vacío: sin fin.';
comment on column control.sistema_del_negocio.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column control.sistema_del_negocio.creado_por is 'Quién lo dio: la persona del equipo de Coddvisor que abrió el portero. Vacío cuando lo anota quien despliega, fuera del servidor. Lo pone la base.';
comment on column control.sistema_del_negocio.actualizado_en is 'Cuándo cambió por última vez (al cerrar el período). Lo pone la base.';
comment on column control.sistema_del_negocio.actualizado_por is 'Quién lo cambió por última vez. Lo pone la base.';
comment on column control.sistema_del_negocio.version is 'Sube en cada cambio. La pone la base.';

select nucleo.preparar_tabla('control.sistema_del_negocio', 'control');
select nucleo.prohibir_borrado('control.sistema_del_negocio');
create trigger sello before insert or update on control.sistema_del_negocio
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.sistema_del_negocio enable always trigger sello;

-- Dos períodos del mismo negocio y sistema no se cruzan.
alter table control.sistema_del_negocio
  add constraint sistema_del_negocio_sin_cruces
  exclude using gist (negocio_id with =, sistema_codigo with =, tstzrange(vigente_desde, vigente_hasta, '[)') with &&)
  where (estado = 'activo');
create index sistema_del_negocio_sistema on control.sistema_del_negocio (sistema_codigo);

-- ---------------------------------------------------------------------------
-- De qué sistema es cada llave del portero.
-- ---------------------------------------------------------------------------
-- Las llaves de antes son de Talento, el sistema que siempre usó este portero.
alter table control.llave_del_portero add column sistema_codigo text not null default 'talento';
alter table control.llave_del_portero
  add constraint llave_del_portero_sistema_fkey foreign key (sistema_codigo) references control.sistema_del_equipo (codigo) on delete restrict;
create index llave_del_portero_sistema on control.llave_del_portero (sistema_codigo);
-- La misma llave en dos sistemas dejaría abrir uno con la del otro.
alter table control.llave_del_portero
  add constraint llave_del_portero_un_sistema
  exclude using gist (resumen with =, sistema_codigo with <>)
  where (estado = 'activo');
comment on column control.llave_del_portero.sistema_codigo is 'El sistema del servidor que tiene esta llave. Con la llave de un sistema que pide acceso, el portero abre solo los negocios que lo tienen. Las llaves de antes de esta columna, y la que se anota sin decir su sistema, son de Talento. La misma llave no se anota en dos sistemas.';

create function portero.poner_llave_de(p_resumen text, p_sistema text) returns void
  language sql
  set search_path = ''
  as $$
    insert into control.llave_del_portero (id, resumen, sistema_codigo)
      values (nucleo.uuid_nuevo(), pg_catalog.lower(p_resumen), p_sistema)
  $$;
comment on function portero.poner_llave_de(text, text) is 'Anota el resumen de la llave del servidor de un sistema. Solo la ejecuta quien despliega (HAB-06), nunca la aplicación.';
revoke execute on function portero.poner_llave_de(text, text) from public;

-- reemplaza: portero.poner_llave(text) (20261207140000_identidad.sql). Misma firma; la llave que anota es de Talento, el sistema que siempre usó este portero.
create or replace function portero.poner_llave(p_resumen text) returns void
  language sql
  set search_path = ''
  as $$
    select portero.poner_llave_de(p_resumen, 'talento')
  $$;
comment on function portero.poner_llave(text) is 'Anota el resumen de la llave del servidor de Talento. Solo la ejecuta quien despliega (HAB-06), nunca la aplicación. Para otro sistema, portero.poner_llave_de.';

create function portero.sistema_de_la_llave(p_llave text) returns text
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_sistema text;
begin
  select l.sistema_codigo into v_sistema
    from control.llave_del_portero l
   where l.estado = 'activo'
     and l.resumen = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_llave, 'UTF8')), 'hex')
     and l.vigente_desde <= pg_catalog.now()
     and (l.vigente_hasta is null or pg_catalog.now() < l.vigente_hasta)
   limit 1;
  if v_sistema is null then
    raise exception 'La llave del portero no es la del servidor' using errcode = 'CV035';
  end if;
  return v_sistema;
end
$$;
comment on function portero.sistema_de_la_llave(text) is 'El sistema de una llave vigente del servidor. Si la llave no es una vigente, CV035. La usa el portero para saber si exige el acceso del negocio, y el servidor al arrancar, para no arrancar con la llave de otro sistema.';
grant execute on function portero.sistema_de_la_llave(text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Si un negocio tiene hoy un sistema.
-- ---------------------------------------------------------------------------
create function identidad.negocio_con_el_sistema(p_negocio uuid, p_sistema text) returns boolean
  language sql stable
  security definer
  set search_path = ''
  as $$
    -- Un sistema que no pide acceso lo tiene todo negocio; uno que no está en
    -- el catálogo, o está inactivo, ninguno.
    select case
      when not coalesce((select s.requiere_acceso from control.sistema_del_equipo s
                          where s.codigo = p_sistema and s.estado = 'activo'), true) then true
      else exists (select 1 from control.sistema_del_negocio n
                    where n.negocio_id = p_negocio and n.sistema_codigo = p_sistema and n.estado = 'activo'
                      and n.vigente_desde <= pg_catalog.now()
                      and (n.vigente_hasta is null or pg_catalog.now() < n.vigente_hasta))
    end
  $$;
comment on function identidad.negocio_con_el_sistema(uuid, text) is 'Si el negocio tiene hoy ese sistema. Un sistema que no pide acceso (Talento) lo tiene todo negocio; uno que no está en el catálogo o está inactivo, ninguno: falla cerrado.';

-- reemplaza: portero.abrir_negocio(text, uuid, uuid) (20261207140000_identidad.sql). Misma firma; con la llave de un sistema que pide acceso, el negocio tiene que tenerlo hoy. Con la de Talento, todo sigue igual.
create or replace function portero.abrir_negocio(p_llave text, p_cuenta uuid, p_tenant uuid) returns boolean
  language plpgsql
  security definer
  set search_path = ''
  as $$
declare
  v_sistema text := portero.sistema_de_la_llave(p_llave);
begin
  if p_tenant is null or not exists (select 1 from control.cuenta c
                 where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa')
     or not identidad.negocio_con_el_sistema(p_tenant, v_sistema) then
    perform nucleo.firmar_contexto(null, null);
    return false;
  end if;
  -- Se abre para mirar, con la seguridad por fila de ese negocio, y se cierra
  -- si la membresía no está vigente en este momento.
  perform nucleo.firmar_contexto(p_tenant, p_cuenta);
  if not exists (select 1 from identidad.membresia m
                 join nucleo.tenant t on t.id = m.tenant_id
                 where m.tenant_id = p_tenant and m.cuenta_id = p_cuenta
                   and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
    perform nucleo.firmar_contexto(null, null);
    return false;
  end if;
  return true;
end
$$;
comment on function portero.abrir_negocio(text, uuid, uuid) is 'Abre el negocio en la transacción si la cuenta tiene en este momento una membresía activa en él y, con la llave de un sistema que pide acceso, si el negocio tiene hoy ese sistema. Si no, no abre nada y devuelve falso: el pedido responde 404.';

-- ---------------------------------------------------------------------------
-- Lo que puede cada rol de puertas (BD-14), y el dueño de cada puerta.
-- ---------------------------------------------------------------------------
grant select (requiere_acceso) on control.sistema_del_equipo to coddvisor_puertas_identidad;
grant select (negocio_id, sistema_codigo, vigente_desde, vigente_hasta, estado)
  on control.sistema_del_negocio to coddvisor_puertas_identidad;
grant execute on function identidad.negocio_con_el_sistema(uuid, text) to coddvisor_puertas_nucleo;
select nucleo.preparar_puerta('identidad.negocio_con_el_sistema(uuid, text)');
select nucleo.preparar_puerta('portero.sistema_de_la_llave(text)');

-- ---------------------------------------------------------------------------
-- Una sesión es de un solo sistema (T3). Las que ya existían son de Talento.
-- ---------------------------------------------------------------------------
alter table control.sesion add column sistema_codigo text not null default 'talento';
alter table control.sesion add column ultimo_uso_en timestamptz;
alter table control.sesion
  add constraint sesion_sistema_fkey foreign key (sistema_codigo) references control.sistema_del_equipo (codigo) on delete restrict
  not valid;
alter table control.sesion validate constraint sesion_sistema_fkey;
comment on column control.sesion.sistema_codigo is 'El sistema de la sesión: talento (la de antes de esta columna y la que no lo dice) o sistema. Cada aplicación ve solo las suyas, y ninguna cambia de sistema (CV143). Una del sistema nace solo para quien trabaja en un negocio que lo tiene (CV142).';
comment on column control.sesion.ultimo_uso_en is 'Cuándo la persona la usó por última vez, según lo que hizo y no lo que la pantalla actualizó sola. En una del sistema, nace con la sesión y lo cambian solo las puertas de identidad; Better Auth no puede. Vacío en Talento.';

-- Better Auth no cambia el sistema ni el último uso: solo las columnas que usa.
revoke update on control.sesion from coddvisor_autenticacion;
grant update (vence_en, actualizado_en, estado, negocio_activo, agente, direccion_ip)
  on control.sesion to coddvisor_autenticacion;

create function identidad.trabaja_con_el_sistema(p_cuenta uuid, p_sistema text) returns boolean
  language sql stable
  security definer
  set search_path = ''
  as $$
    -- Lee el índice de membresías del plano de control: así no abre cada
    -- negocio de la persona.
    select exists (select 1 from control.cuenta c
                    where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa')
       and exists (select 1 from control.membresia_de_cuenta m
                    where m.cuenta_id = p_cuenta and m.estado = 'activo'
                      and m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo'
                      and identidad.negocio_con_el_sistema(m.negocio_id, p_sistema))
  $$;
comment on function identidad.trabaja_con_el_sistema(uuid, text) is 'Si la cuenta, activa, tiene hoy una membresía activa en algún negocio que tiene ese sistema. Para un sistema que no pide acceso basta con una membresía activa.';

create function identidad.revisar_sesion_del_sistema() returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
begin
  if tg_op = 'UPDATE' then
    if new.sistema_codigo is distinct from old.sistema_codigo then
      raise exception 'Una sesión no cambia de sistema' using errcode = 'CV143';
    end if;
    return new;
  end if;
  -- Un sistema que no pide acceso (Talento) abre sesión a toda cuenta, también
  -- a quien no trabaja en ningún negocio, como siempre. Uno que no está en el
  -- catálogo lo pide: falla cerrado.
  if not coalesce((select s.requiere_acceso from control.sistema_del_equipo s
                    where s.codigo = new.sistema_codigo and s.estado = 'activo'), true) then
    return new;
  end if;
  if not identidad.trabaja_con_el_sistema(new.cuenta_id, new.sistema_codigo) then
    raise exception 'Esa cuenta no trabaja en ningún negocio con el sistema %', new.sistema_codigo using errcode = 'CV142';
  end if;
  new.ultimo_uso_en := pg_catalog.now();
  return new;
end
$$;
comment on function identidad.revisar_sesion_del_sistema() is 'Frena (CV142) una sesión de un sistema que pide acceso, para quien no trabaja en un negocio que lo tiene, y (CV143) una que cambia de sistema. A la del sistema le pone su primer uso al nacer. Una de Talento nace como siempre, también para quien no tiene negocio.';
create trigger sesion_del_sistema before insert or update of sistema_codigo on control.sesion
  for each row execute function identidad.revisar_sesion_del_sistema();
alter table control.sesion enable always trigger sesion_del_sistema;

select nucleo.preparar_puerta('identidad.trabaja_con_el_sistema(uuid, text)');
select nucleo.preparar_puerta('identidad.revisar_sesion_del_sistema()');
