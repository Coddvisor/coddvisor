-- R21 de Talento, solicitud 4, T60 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 22 y decisiones 16 y 25.
--
-- Una copia de la base devuelve abiertas las sesiones que se cerraron después de
-- tomarla, y pendientes las invitaciones que ya se aceptaron o se cancelaron. No
-- se puede saber cuáles fueron: al restaurar se cierran todas las sesiones y se
-- cancelan todas las pendientes. Quien entraba vuelve a entrar, y el dueño vuelve
-- a invitar.
--
-- Va en una migración de Talento y no en una común porque llena tablas de las
-- cuentas, que viven en la base pública (regla 6 de BD-15): en la del ERP se queda
-- la versión anterior de identidad.cancelar_invitacion, que hace lo mismo.
--
-- Errores propios: ninguno nuevo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Las sesiones
-- ---------------------------------------------------------------------------
create function identidad.cerrar_todas_las_sesiones() returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuantas integer;
begin
  -- Sin el candado de las sesiones de cada cuenta: serían tantos como cuentas.
  -- Anotar un uso no vuelve a abrir una sesión cerrada, y Talento está cerrado.
  -- Una que ya venció no sirve y no se toca: su última hora dice cuándo entró
  -- la persona por última vez (identidad.ultima_entrada_antes_de), y cambiarla
  -- hoy alargaría el plazo de quien ya no usa Talento (RF-TAL-20).
  update control.sesion set estado = 'eliminado'
   where estado <> 'eliminado' and vence_en > pg_catalog.now();
  get diagnostics v_cuantas = row_count;
  return v_cuantas;
end
$$;
comment on function identidad.cerrar_todas_las_sesiones() is 'Cierra todas las sesiones vigentes de todas las cuentas, en todos los sistemas (RF-TAL-16), y devuelve cuántas. Una vencida no sirve y queda como está, para no alargar el plazo de un perfil sin uso (RF-TAL-20). Una copia restaurada devuelve abiertas las que se cerraron después de tomarla, y nada dice cuáles: cada persona vuelve a entrar. La ejecuta solo el rol del flujo de restaurar, con Talento cerrado. Repetirla no cambia nada.';
select nucleo.preparar_puerta('identidad.cerrar_todas_las_sesiones()');

-- ---------------------------------------------------------------------------
-- Las invitaciones
-- ---------------------------------------------------------------------------
-- reemplaza: identidad.cancelar_invitacion(uuid, uuid), de 20261228110000_nombres_que_dicen_que_guardan.sql.
-- Revisa quién pide y cancela con identidad.cancelar_invitacion_de. Hace lo mismo que antes.
create or replace function identidad.cancelar_invitacion(p_op_id uuid, p_invitacion uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object('invitacion', p_invitacion));
  v_hecha jsonb;
  v_invitacion identidad.invitacion;
  v_actor uuid;
begin
  perform identidad.revisar_contexto();
  perform identidad.trabar_integrantes(v_tenant);
  v_hecha := identidad.operacion_hecha(p_op_id, 'cancelar_invitacion', v_huella);
  select * into v_invitacion from identidad.invitacion i
    where i.tenant_id = v_tenant and i.id = p_invitacion and i.estado = 'activo' for update;
  if not found then
    perform identidad.exigir_permiso('identidad.invitar', null, false, null, false);
    raise exception 'La invitación no existe para esta cuenta' using errcode = 'CV090';
  end if;
  v_actor := identidad.exigir_permiso('identidad.invitar', v_invitacion.establecimiento_id,
                                      v_invitacion.establecimiento_id is null, null, false);
  -- La invitación con un rol que maneja solo el principal la cancela solo él (RF-NEG-04).
  if exists (select 1 from identidad.rol r where r.codigo = v_invitacion.rol_codigo and r.es_solo_del_principal)
     and not identidad.es_principal(v_actor) then
    raise exception 'Solo el dueño principal cancela una invitación con el rol %', v_invitacion.rol_codigo using errcode = 'CV089';
  end if;
  if v_hecha is not null then
    return;
  end if;
  if not identidad.cancelar_invitacion_de(p_invitacion) then
    raise exception 'La invitación ya no está pendiente' using errcode = 'CV085';
  end if;
  perform identidad.anotar_operacion(p_op_id, 'cancelar_invitacion', v_huella, '{}'::jsonb);
end
$$;

create function identidad.cancelar_invitaciones_pendientes() returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_negocio uuid;
  v_invitacion uuid;
  v_cuantas integer := 0;
begin
  -- Una invitación solo se ve con su negocio firmado: se miran todos. Los
  -- negocios salen de control.membresia_de_cuenta, que no tiene seguridad por
  -- fila: todo negocio nace con la membresía de quien lo abre.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in select distinct m.negocio_id from control.membresia_de_cuenta m order by m.negocio_id loop
    perform nucleo.firmar_contexto(v_negocio, null);
    -- Sin el candado de los integrantes: serían tantos como negocios, duran hasta
    -- confirmar y no caben. Basta la fila trabada: quien acepta o vacía la suya
    -- la traba también y vuelve a mirar cómo está.
    for v_invitacion in
      select i.id from identidad.invitacion i
       where i.tenant_id = v_negocio and i.situacion = 'pendiente' and i.estado = 'activo'
       order by i.id
         for update
    loop
      if identidad.cancelar_invitacion_de(v_invitacion) then
        v_cuantas := v_cuantas + 1;
      end if;
    end loop;
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_cuantas;
end
$$;
comment on function identidad.cancelar_invitaciones_pendientes() is 'Cancela, sin correo, todas las invitaciones pendientes de todos los negocios (RF-TAL-16), con el mismo núcleo que identidad.cancelar_invitacion, y devuelve cuántas. Una copia restaurada devuelve pendiente la que se aceptó o se canceló después de tomarla, y con su enlace volvería a entrar quien ya no trabaja ahí: el dueño vuelve a invitar. Pasa por todos los negocios, con cada uno firmado y sin cuenta, y vuelve al contexto de quien llamó. La ejecuta solo el rol del flujo de restaurar. Repetirla no cambia nada.';
select nucleo.preparar_puerta('identidad.cancelar_invitaciones_pendientes()');
