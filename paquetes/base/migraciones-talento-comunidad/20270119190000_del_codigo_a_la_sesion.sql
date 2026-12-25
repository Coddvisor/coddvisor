-- Del código acertado a la sesión (RF-TAL-55, RF-TAL-01; R47 de Talento, T10,
-- decisiones 1 y 3).
--
-- La base dice qué toca y el servidor crea la cuenta y la sesión, en la misma
-- transacción, por donde ya nacen con Google: así pasan por el alta y la sesión
-- se guarda resumida.
--
-- Repetir la operación que lo usó, porque su respuesta se perdió, cierra la sesión
-- que había abierto y deja abrir otra: siempre queda una sola viva. Si esa sesión
-- ya se cerró, no abre ninguna.
-- Error propio: CV380, la sesión que se quiere anotar no es la que abrió ese código.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.resolver_codigo(p_id uuid, p_op_id uuid, p_correo text, p_dijo_su_nombre boolean) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_codigo control.codigo_de_entrada;
  v_correo text := identidad.correo_en_limpio(p_correo);
  v_cuenta uuid;
  v_puede_entrar boolean;
  v_repite boolean;
  v_resultado text;
begin
  if p_id is null or p_op_id is null or coalesce(v_correo, '') = '' or p_dijo_su_nombre is null then
    raise exception 'Resolver un código pide su id, la operación, el correo y si ya dijo su nombre' using errcode = '22004';
  end if;
  select * into v_codigo from control.codigo_de_entrada c where c.id = p_id for update;
  if not found or v_codigo.vaciado_en is not null or v_codigo.para <> 'entrar'
     or v_codigo.huella_del_correo <> identidad.huella_del_correo(v_correo) then
    return pg_catalog.jsonb_build_object('resultado', 'no_vale');
  end if;
  v_repite := v_codigo.situacion = 'usado' and v_codigo.entrada_op_id = p_op_id;
  if v_codigo.situacion = 'usado' and not v_repite then
    return pg_catalog.jsonb_build_object('resultado', 'usado');
  end if;
  if not v_repite and v_codigo.situacion <> 'acertado' then
    -- Nadie lo acertó, o ya no sirve.
    return pg_catalog.jsonb_build_object('resultado', 'no_vale');
  end if;
  if pg_catalog.now() >= v_codigo.acertado_vence_en then
    return pg_catalog.jsonb_build_object('resultado', 'vencido');
  end if;

  select c.id, c.estado = 'activo' and c.situacion = 'activa' into v_cuenta, v_puede_entrar
    from control.cuenta c where c.correo = v_correo and c.estado <> 'eliminado'
    -- Quien suspende la cuenta espera a que nazca la sesión, y así también la cierra.
    for share;
  v_resultado := case
    when v_cuenta is not null and v_puede_entrar then 'entra'
    when v_cuenta is not null then 'suspendida'
    when not identidad.puede_nacer(v_correo) then 'sin_invitacion'
    when p_dijo_su_nombre then 'nace'
    else 'falta_nombre' end;
  if v_resultado = 'falta_nombre' and not v_repite then
    return pg_catalog.jsonb_build_object('resultado', v_resultado,
      'segundos', identidad.segundos_hasta(v_codigo.acertado_vence_en));
  end if;

  if v_repite then
    if v_codigo.sesion_id is null then
      -- La primera vez terminó en un no. Si ahora sería un sí, pide otro código.
      return pg_catalog.jsonb_build_object('resultado',
        case when v_resultado in ('suspendida', 'sin_invitacion') then v_resultado else 'usado' end);
    end if;
    -- Si esa sesión ya se cerró, la respuesta sí llegó: quien salió no vuelve a
    -- entrar repitiendo la operación.
    update control.sesion set estado = 'eliminado' where id = v_codigo.sesion_id and estado = 'activo';
    if not found then
      return pg_catalog.jsonb_build_object('resultado', 'usado');
    end if;
    update control.codigo_de_entrada set sesion_id = null where id = p_id;
    -- La cuenta de esa sesión ya existe: si no está, se olvidó.
    if v_cuenta is null then
      return pg_catalog.jsonb_build_object('resultado', 'usado');
    end if;
  else
    update control.codigo_de_entrada set situacion = 'usado', entrada_op_id = p_op_id where id = p_id;
  end if;
  return case when v_resultado = 'entra'
    then pg_catalog.jsonb_build_object('resultado', 'entra', 'cuentaId', v_cuenta)
    else pg_catalog.jsonb_build_object('resultado', v_resultado) end;
end
$$;
comment on function identidad.resolver_codigo(uuid, uuid, text, boolean) is 'Dice qué toca con un código ya acertado (RF-TAL-55), que tiene que ser de ese correo: entra, con su cuenta; suspendida; sin_invitacion, si no hay cuenta ni alta vigente (se sabe antes de pedir el nombre); falta_nombre, con cuántos segundos quedan para decirlo, y no se gasta; o nace, si ya lo dijo: el servidor crea la cuenta en esta misma transacción. También vencido, usado o no_vale. Repetir la operación que lo usó cierra la sesión que había abierto, si sigue viva, y vuelve a decir entra; si ya se cerró, usado. Después de entra o nace, el servidor anota la sesión con identidad.anotar_sesion_del_codigo. La llama Better Auth; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.resolver_codigo(uuid, uuid, text, boolean)');
grant execute on function identidad.resolver_codigo(uuid, uuid, text, boolean) to coddvisor_autenticacion;

create function identidad.anotar_sesion_del_codigo(p_id uuid, p_op_id uuid, p_sesion uuid) returns void
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  update control.codigo_de_entrada c set sesion_id = p_sesion
   where c.id = p_id and c.situacion = 'usado' and c.entrada_op_id = p_op_id and c.sesion_id is null
     and c.vaciado_en is null
     and not exists (select 1 from control.codigo_de_entrada o where o.sesion_id = p_sesion)
     and exists (select 1 from control.sesion s join control.cuenta u on u.id = s.cuenta_id
                  where s.id = p_sesion and s.estado = 'activo' and s.entro_con = 'codigo'
                    and u.estado = 'activo' and u.situacion = 'activa'
                    and identidad.huella_del_correo(u.correo) = c.huella_del_correo);
  if not found then
    raise exception 'Esa sesión no es la que abrió ese código' using errcode = 'CV380';
  end if;
end
$$;
comment on function identidad.anotar_sesion_del_codigo(uuid, uuid, uuid) is 'Anota qué sesión abrió un código, en la misma transacción en que nace (RF-TAL-55). La sesión tiene que decir que nació con un código y ser de la cuenta activa de ese correo, y el código no puede tener otra: si no, CV380, y se deshace todo. Así un código nunca deja dos sesiones vivas. La llama Better Auth; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.anotar_sesion_del_codigo(uuid, uuid, uuid)');
grant execute on function identidad.anotar_sesion_del_codigo(uuid, uuid, uuid) to coddvisor_autenticacion;
