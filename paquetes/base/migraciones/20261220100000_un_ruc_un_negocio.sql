-- Los cimientos de la base, solicitud 4 (R10 de Talento, T18): un RUC, un
-- negocio (RF-TAL-02, RF-NEG-03). Plan: arquitectura/talento/rondas/r10-cimientos-de-la-base,
-- decisión 10.
--
-- Un identificador tributario tiene a lo más un negocio activo en su país. Lo
-- cumple un índice único, que no mira la seguridad por fila: la puerta no ve la
-- empresa de otro negocio y no podría revisarlo antes de insertar. BD-11 lo
-- deja en su lista cerrada, porque no empieza por tenant_id.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

lock table nucleo.empresa in share mode;

create unique index empresa_un_negocio_por_identificador
  on nucleo.empresa (pais_codigo, identificador_tributario) where estado = 'activo';
comment on index nucleo.empresa_un_negocio_por_identificador is 'Un RUC, un negocio: un identificador tributario tiene a lo más una empresa activa en su país (RF-TAL-02). No empieza por tenant_id a propósito: compara entre negocios (BD-11, lista cerrada).';

-- reemplaza: identidad.abrir_negocio (20261207170000_distrito_por_nombre.sql). Misma firma y mismos errores, y además CV095 si el identificador ya tiene un negocio activo en el país.
create or replace function identidad.abrir_negocio(p_op_id uuid, p_nombre text, p_identificador_tributario text, p_pais_codigo text, p_local_nombre text, p_local_direccion text, p_distrito text, p_division_territorial text, p_zona_horaria text)
  returns uuid
  language plpgsql
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_tenant uuid;
  v_empresa uuid := nucleo.uuid_nuevo();
  v_local uuid := nucleo.uuid_nuevo();
  v_membresia uuid := nucleo.uuid_nuevo();
  v_restriccion text;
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

  -- La zona horaria se revisa antes que el RUC: si no, un RUC con negocio
  -- respondería distinto que uno libre sin abrir nada, y cualquiera podría
  -- averiguar qué RUC tienen negocio (revisión adversaria de R10, solicitud 4).
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_zona_horaria) then
    raise exception 'La zona horaria % no existe', p_zona_horaria using errcode = 'CV038';
  end if;

  v_tenant := nucleo.uuid_nuevo();
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  insert into nucleo.tenant (id, nombre) values (v_tenant, p_nombre);
  -- Un RUC, un negocio: el índice único lo cumple sin mirar la seguridad por
  -- fila, y aquí se vuelve CV095. De otro negocio solo se sabe que existe.
  begin
    insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo)
      values (v_tenant, v_empresa, p_identificador_tributario, p_pais_codigo);
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion = 'empresa_un_negocio_por_identificador' then
      raise exception 'Ese identificador tributario ya tiene un negocio activo en el país'
        using errcode = 'CV095';
    end if;
    raise;
  end;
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
comment on function identidad.abrir_negocio(uuid, text, text, text, text, text, text, text, text) is 'Abre un negocio para la cuenta abierta por el portero: el negocio, su empresa, su local (con el nombre de su distrito y, si lo hay, su código) y su membresía de dueño principal, enteros o nada. Si el identificador tributario ya tiene un negocio activo en el país, CV095 y no abre nada (un RUC, un negocio). El mismo op_id devuelve el mismo negocio, abierto, solo si la cuenta sigue con una membresía activa en él y el negocio sigue activo; si no, CV037 y no abre nada.';
