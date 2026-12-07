-- RF-TAL-02: el local se abre con el nombre de su distrito, como lo escribe el
-- dueño («San Juan de Lurigancho»). El código de la división territorial (el
-- ubigeo en el Perú) queda opcional: llega con el selector del paquete del
-- país, en la rebanada R2. Nadie sabe su ubigeo de memoria (revisión de
-- pantallas de R1).
-- contraer: division_territorial deja de ser obligatoria (drop not null). No se
-- pierde ningún dato: cada local sigue diciendo dónde está (establecimiento_lugar_presente).
-- contraer: la firma de 8 datos de identidad.abrir_negocio nunca llegó a una base
-- real; se elimina aquí, en la misma migración que trae la de 9 (BD-14).
-- Sin la puerta vieja no se corta ningún servicio: esta migración y las de R1
-- no llegaron a main ni a una base real, y no hay servicio desplegado que llame
-- a la de 8 datos. Por eso no se deja convivir a las dos mientras se despliega
-- (revisión de la base, H2). Una vez en main, un cambio de firma así sí convive
-- primero y se contrae en una migración aparte (BD-15).
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table nucleo.establecimiento add column distrito text
  constraint establecimiento_distrito_presente check (distrito is null or pg_catalog.btrim(distrito) <> '');
comment on column nucleo.establecimiento.distrito is '[personal] El nombre de su distrito, como lo escribe el dueño. Lo público muestra el distrito, nunca la dirección. Junto con la dirección, dice dónde vive la persona.';
alter table nucleo.establecimiento alter column distrito set statistics 0;

-- El código deja de ser obligatorio, pero el local siempre dice dónde está:
-- su distrito, su código o los dos.
alter table nucleo.establecimiento alter column division_territorial drop not null;
alter table nucleo.establecimiento add constraint establecimiento_lugar_presente
  check (distrito is not null or division_territorial is not null);
-- Un código en blanco no dice dónde está el local.
alter table nucleo.establecimiento add constraint establecimiento_division_territorial_presente
  check (division_territorial is null or pg_catalog.btrim(division_territorial) <> '');
comment on column nucleo.establecimiento.division_territorial is '[personal] El código de su división territorial (el ubigeo en el Perú), si se eligió del catálogo del paquete del país. Vacío mientras ese catálogo no llega (R2). Junto con la dirección, dice dónde vive la persona.';

-- ---------------------------------------------------------------------------
-- La puerta nueva: la misma de 20261207150000_revision_de_r1.sql, con el
-- distrito por nombre y el código opcional.
-- ---------------------------------------------------------------------------
create function identidad.abrir_negocio(
  p_op_id uuid,
  p_nombre text,
  p_identificador_tributario text,
  p_pais_codigo text,
  p_local_nombre text,
  p_local_direccion text,
  p_distrito text,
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
  insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
    values (v_tenant, v_local, v_empresa, p_local_nombre, p_local_direccion, p_distrito, p_division_territorial, p_zona_horaria);
  insert into identidad.membresia (tenant_id, id, cuenta_id, principal, situacion)
    values (v_tenant, v_membresia, v_cuenta, true, 'activa');
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (v_tenant, nucleo.uuid_nuevo(), v_membresia, 'dueno', null);
  insert into control.alta_de_negocio (id, cuenta_id, op_id, negocio_id)
    values (nucleo.uuid_nuevo(), v_cuenta, p_op_id, v_tenant);
  return v_tenant;
end
$$;
comment on function identidad.abrir_negocio(uuid, text, text, text, text, text, text, text, text) is 'Abre un negocio para la cuenta abierta por el portero: el negocio, su empresa, su local (con el nombre de su distrito y, si lo hay, su código) y su membresía de dueño principal, enteros o nada. El mismo op_id devuelve el mismo negocio, abierto, solo si la cuenta sigue con una membresía activa en él y el negocio sigue activo; si no, CV037 y no abre nada.';
revoke execute on function identidad.abrir_negocio(uuid, text, text, text, text, text, text, text, text) from public;
grant execute on function identidad.abrir_negocio(uuid, text, text, text, text, text, text, text, text) to coddvisor_app;

-- La puerta vieja, la que pedía el código, se elimina: una función tiene una
-- sola firma (BD-14).
drop function identidad.abrir_negocio(uuid, text, text, text, text, text, text, text);
