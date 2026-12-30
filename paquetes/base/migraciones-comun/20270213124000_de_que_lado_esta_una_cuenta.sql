-- De qué lado está una cuenta (R53 de Talento, T1; RF-TAL-60): es del negocio
-- mientras trabaja en alguno, activa o suspendida. Lo dice identidad, que no
-- conoce a empleo; quien lo usa para cuidar la regla es empleo.
--
-- Sin índice nuevo: control.membresia_de_cuenta ya tiene el suyo por cuenta.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.trabaja_en_un_negocio(p_cuenta uuid, p_salvo uuid default null) returns boolean
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
  select exists (select 1 from control.membresia_de_cuenta m
                  where m.cuenta_id = p_cuenta and m.estado_de_la_membresia = 'activo'
                    and m.situacion_de_la_membresia in ('activa', 'suspendida')
                    and (p_salvo is null or m.membresia_id <> p_salvo))
$$;
comment on function identidad.trabaja_en_un_negocio(uuid, uuid) is 'Si la cuenta trabaja hoy en algún negocio, activa o suspendida (RF-TAL-60). De baja, no. p_salvo deja fuera una membresía: la que está naciendo. No abre ningún negocio ni dice cuál es.';
select nucleo.preparar_puerta('identidad.trabaja_en_un_negocio(uuid, uuid)');

create function identidad.es_duena_de_alguno(p_cuenta uuid, p_salvo uuid default null) returns boolean
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_sistema text := nucleo.sistema_firmado();
  v_una record;
  v_es boolean := false;
begin
  -- Quién es la principal no está en la copia de control, y la membresía de un
  -- negocio no se ve sin abrirlo: se abre cada uno de los suyos, como hace
  -- identidad.abrir_negocio para contar su tope, y se vuelve a donde se estaba.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_una in
    select m.negocio_id, m.membresia_id from control.membresia_de_cuenta m
     where m.cuenta_id = p_cuenta and m.estado_de_la_membresia = 'activo'
       and m.situacion_de_la_membresia in ('activa', 'suspendida')
       and (p_salvo is null or m.membresia_id <> p_salvo)
     order by m.negocio_id
  loop
    -- Con la llave de un sistema no se abre un negocio que no lo tiene (CV148).
    continue when v_sistema is not null and not nucleo.negocio_con_el_sistema(v_una.negocio_id, v_sistema);
    perform nucleo.firmar_contexto(v_una.negocio_id, p_cuenta);
    v_es := exists (select 1 from identidad.membresia m
                     where m.tenant_id = v_una.negocio_id and m.id = v_una.membresia_id and m.es_principal);
    exit when v_es;
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_es;
end
$$;
comment on function identidad.es_duena_de_alguno(uuid, uuid) is 'Si la cuenta es la dueña principal de algún negocio donde trabaja (RF-TAL-60). Quien recibió el rol de dueño por una invitación no lo es. p_salvo deja fuera una membresía. Abre cada negocio suyo para mirarlo y deja el contexto como estaba; no dice cuál es.';
select nucleo.preparar_puerta('identidad.es_duena_de_alguno(uuid, uuid)');

create function identidad.tiene_invitacion(p_cuenta uuid, p_negocio uuid) returns boolean
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_sistema text := nucleo.sistema_firmado();
  v_tiene boolean;
begin
  if v_sistema is not null and not nucleo.negocio_con_el_sistema(p_negocio, v_sistema) then
    return false;
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  v_tiene := exists (select 1 from identidad.invitacion i
                       join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
                       join control.cuenta c on c.id = p_cuenta and c.estado = 'activo' and c.correo = i.correo
                      where i.tenant_id = p_negocio and i.estado = 'activo' and i.situacion = 'pendiente'
                        and i.vence_en > pg_catalog.now());
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_tiene;
end
$$;
comment on function identidad.tiene_invitacion(uuid, uuid) is 'Si ese negocio invitó al correo de esa cuenta y la invitación sigue vigente (RF-TAL-60). Falso igual si el negocio no existe. Deja el contexto como estaba.';
select nucleo.preparar_puerta('identidad.tiene_invitacion(uuid, uuid)');

-- reemplaza: identidad.es_integrante(uuid), de 20261211110000_empleo_trabajos.sql.
-- Cuenta también a quien está suspendido: sin esto, el trabajo que olvida el
-- perfil sin uso se llevaría el que se le guarda hasta que le den de baja.
create or replace function identidad.es_integrante(p_cuenta uuid) returns boolean
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
  select identidad.trabaja_en_un_negocio(p_cuenta)
$$;
comment on function identidad.es_integrante(uuid) is 'Si la cuenta trabaja hoy en algún negocio, activa o suspendida (RF-TAL-20, RF-TAL-60). La llama empleo.trabajo_anonimizar_vencidos para no olvidar su perfil.';

-- reemplaza: identidad.ultima_entrada_antes_de(timestamptz, uuid[]), de 20261211110000_empleo_trabajos.sql.
-- La cuenta que dejó de trabajar en un negocio hace menos de esa fecha no
-- cuenta como sin uso: mientras trabajaba se le guardó el perfil, y sin esto se
-- le olvidaba la misma noche de su baja.
create or replace function identidad.ultima_entrada_antes_de(p_fecha timestamptz, p_cuentas uuid[]) returns setof uuid
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
  select c.id from control.cuenta c
    where c.id = any(p_cuentas) and c.estado <> 'eliminado' and c.creado_en < p_fecha
      and not exists (select 1 from control.sesion s
                      where s.cuenta_id = c.id and greatest(s.creado_en, s.actualizado_en) >= p_fecha)
      and not exists (select 1 from control.membresia_de_cuenta m
                      where m.cuenta_id = c.id and m.actualizado_en >= p_fecha)
    order by c.id
$$;
comment on function identidad.ultima_entrada_antes_de(timestamptz, uuid[]) is 'De las cuentas que recibe, las vivas que nacieron antes de la fecha, no entraron ni usaron una sesión desde entonces, y cuya membresía en un negocio no cambió desde entonces (RF-TAL-20, RF-TAL-60): quien acaba de dejar un trabajo recupera su perfil. Así empleo no lee control.sesion.';
