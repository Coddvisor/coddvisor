-- Comprobar un código (RF-TAL-55; R47 de Talento, T9, decisión 1).
--
-- La fila se toma con candado, se compara y se suma el intento en la misma
-- transacción: el segundo toque a la vez espera y ve lo que dejó el primero. Si la
-- transacción se deshace (se cortó al crear la sesión), el código sigue sirviendo.
-- Lo que no coincide no es un error de la base: se responde y se confirma, o el
-- intento no contaría.
-- Errores propios: ninguno. Usa CV041.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.comprobar_codigo(p_id uuid, p_op_id uuid, p_para text, p_resumen_del_codigo text) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_codigo control.codigo_de_entrada;
  v_intentos integer := identidad.regla_de('identidad.intentos_del_codigo');
begin
  if p_id is null or p_op_id is null or p_para is null or p_resumen_del_codigo is null then
    raise exception 'Comprobar un código pide su id, la operación, para qué es y el resumen' using errcode = '22004';
  end if;
  select * into v_codigo from control.codigo_de_entrada c where c.id = p_id for update;
  -- Uno que no existe, que se vació o que se pidió para otra cosa responde lo mismo.
  if not found or v_codigo.vaciado_en is not null or v_codigo.para <> p_para then
    return pg_catalog.jsonb_build_object('resultado', 'no_vale');
  end if;
  if v_codigo.situacion in ('reemplazado', 'agotado') then
    return pg_catalog.jsonb_build_object('resultado', v_codigo.situacion);
  end if;
  if v_codigo.situacion = 'usado' then
    -- La misma operación, repetida porque su respuesta se perdió.
    if v_codigo.entrada_op_id = p_op_id and v_codigo.resumen_del_codigo = p_resumen_del_codigo
       and v_ahora < v_codigo.acertado_vence_en then
      return pg_catalog.jsonb_build_object('resultado', 'acertado',
        'segundos', identidad.segundos_hasta(v_codigo.acertado_vence_en));
    end if;
    return pg_catalog.jsonb_build_object('resultado', 'usado');
  end if;
  if v_ahora >= (case v_codigo.situacion when 'acertado' then v_codigo.acertado_vence_en else v_codigo.vence_en end) then
    return pg_catalog.jsonb_build_object('resultado', 'vencido');
  end if;
  -- El tope de hoy, aunque haya bajado con el código en camino.
  if v_codigo.intentos_fallidos >= v_intentos then
    update control.codigo_de_entrada set situacion = 'agotado' where id = p_id;
    return pg_catalog.jsonb_build_object('resultado', 'agotado');
  end if;
  -- El mismo intento equivocado, repetido: responde lo mismo sin gastar otro y sin
  -- mirar el código, para que nadie pruebe varios con una sola operación.
  if v_codigo.ultimo_error_op_id = p_op_id then
    return pg_catalog.jsonb_build_object('resultado', 'no_coincide',
      'quedan', v_intentos - v_codigo.intentos_fallidos);
  end if;
  if v_codigo.resumen_del_codigo = p_resumen_del_codigo then
    if v_codigo.situacion = 'pendiente' then
      update control.codigo_de_entrada set situacion = 'acertado', acertado_en = v_ahora,
          acertado_vence_en = v_ahora + pg_catalog.make_interval(mins => identidad.regla_de('identidad.minutos_para_decir_el_nombre'))
        where id = p_id
        returning * into v_codigo;
    end if;
    return pg_catalog.jsonb_build_object('resultado', 'acertado',
      'segundos', identidad.segundos_hasta(v_codigo.acertado_vence_en));
  end if;
  update control.codigo_de_entrada set intentos_fallidos = intentos_fallidos + 1, ultimo_error_op_id = p_op_id,
      situacion = case when intentos_fallidos + 1 >= v_intentos then 'agotado' else situacion end
    where id = p_id
    returning * into v_codigo;
  if v_codigo.situacion = 'agotado' then
    return pg_catalog.jsonb_build_object('resultado', 'agotado');
  end if;
  return pg_catalog.jsonb_build_object('resultado', 'no_coincide', 'quedan', v_intentos - v_codigo.intentos_fallidos);
end
$$;
comment on function identidad.comprobar_codigo(uuid, uuid, text, text) is 'Compara el resumen de lo que escribió la persona con el de ese código, y responde (RF-TAL-55): acertado, con cuántos segundos quedan para resolverlo (identidad.resolver_codigo, en la misma transacción o al decir el nombre); no_coincide, con cuántos intentos quedan; agotado, con identidad.intentos_del_codigo fallidos, y desde ahí ni el correcto lo abre; vencido; usado; reemplazado; o no_vale, si no existe, se vació o se pidió para otra cosa. Repetir una operación que no coincidió no gasta otro intento ni vuelve a mirar el código. Repetir la que lo usó, con el código correcto y a tiempo, vuelve a decir acertado. Quien la llama tiene que confirmar la transacción aunque no coincida, para que el intento cuente. La llama Better Auth; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.comprobar_codigo(uuid, uuid, text, text)');
grant execute on function identidad.comprobar_codigo(uuid, uuid, text, text) to coddvisor_autenticacion;
