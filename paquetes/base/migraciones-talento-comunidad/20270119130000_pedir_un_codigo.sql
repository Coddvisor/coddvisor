-- Pedir un código para entrar con el correo (RF-TAL-55; R47 de Talento, T8,
-- decisiones 1, 2, 6 y 7).
--
-- El servidor crea el id, saca de él el código y trae su resumen; la base decide
-- si se puede enviar. Primero se confirma esta fila y después sale el correo.
--
-- Pedirlo no mira cuentas, altas ni invitaciones: para cualquier correo hace lo
-- mismo y tarda lo mismo. Lo rechazado no escribe nada: tampoco anula el código
-- que ese navegador ya tenía.
--
-- El orden de los candados: el de la operación, el del correo y el de la
-- conexión, siempre. Error propio: ninguno. Usa CV041, CV051 y CV055.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.correo_en_limpio(p_correo text) returns text
  language sql immutable
  set search_path = pg_catalog, pg_temp
as $$ select pg_catalog.lower(pg_catalog.regexp_replace(p_correo, '^\s+|\s+$', '', 'g') collate "C") $$;
comment on function identidad.correo_en_limpio(text) is 'Un correo en minúsculas y sin los espacios, tabuladores ni saltos de línea de los lados: así se compara en los códigos para entrar. Solo baja las letras de la A a la Z: otra que se le parece (el signo de kelvin, U+212A) no pasa por una k y no lleva a la cuenta de otra persona.';
revoke execute on function identidad.correo_en_limpio(text) from public;
grant execute on function identidad.correo_en_limpio(text) to coddvisor_puertas_identidad;

create function identidad.huella_del_correo(p_correo text) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$
  select nucleo.firma_del_contexto('identidad.codigo_de_entrada|' || identidad.correo_en_limpio(p_correo))
$$;
comment on function identidad.huella_del_correo(text) is 'La huella de un correo en los códigos para entrar, firmada con el secreto de la base: sin él, una lista de correos no la confirma (BD-17). Las mayúsculas y los espacios de los lados no la cambian. La aplicación no la ejecuta.';
revoke execute on function identidad.huella_del_correo(text) from public;
grant execute on function identidad.huella_del_correo(text) to coddvisor_puertas_identidad;

create function identidad.trabar_codigos_de(p_huella text) returns void
  language sql
  set search_path = pg_catalog, pg_temp
as $$ select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.codigo|' || p_huella, 0)) $$;
comment on function identidad.trabar_codigos_de(text) is 'El candado de los códigos de una huella, de un correo o de una conexión, o de una operación de pedir: pedir otro, contar su tope y olvidar van en fila. En orden: la operación, el correo y la conexión.';
revoke execute on function identidad.trabar_codigos_de(text) from public;
grant execute on function identidad.trabar_codigos_de(text) to coddvisor_puertas_identidad;

create function identidad.pedir_codigo(p_op_id uuid, p_id uuid, p_para text, p_correo text,
    p_huella_de_la_conexion text, p_resumen_del_codigo text, p_anterior uuid) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_correo text;
  v_hecho control.codigo_de_entrada;
  v_anterior control.codigo_de_entrada;
  v_espera interval := pg_catalog.make_interval(secs => identidad.regla_de('identidad.segundos_entre_codigos'));
  v_libera timestamptz;
begin
  if p_op_id is null or p_id is null or p_para is null or coalesce(identidad.correo_en_limpio(p_correo), '') = ''
     or p_huella_de_la_conexion is null or p_resumen_del_codigo is null then
    raise exception 'Pedir un código pide su operación, su id, para qué es, el correo, la conexión y el resumen' using errcode = '22004';
  end if;
  -- La forma se mira aquí y no en la tabla: el error de una regla repite la fila
  -- entera, con la dirección o el código si llegaran sin resumir.
  if p_para not in ('entrar') or p_huella_de_la_conexion !~ '^[0-9a-f]{64}$' or p_resumen_del_codigo !~ '^[0-9a-f]{64}$' then
    raise exception 'Pedir un código pide un fin conocido, y la conexión y el código ya resumidos' using errcode = '22023';
  end if;
  -- Contar y después anotar solo es seguro leyendo lo último confirmado.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Pedir un código va en read committed' using errcode = 'CV055';
  end if;
  v_correo := identidad.huella_del_correo(p_correo);
  perform identidad.trabar_codigos_de(p_op_id::text);
  perform identidad.trabar_codigos_de(v_correo);
  perform identidad.trabar_codigos_de(p_huella_de_la_conexion);

  -- Dos toques, o un reintento: el mismo código.
  select * into v_hecho from control.codigo_de_entrada c where c.op_id = p_op_id;
  if found then
    if v_hecho.huella_del_correo is distinct from v_correo or v_hecho.para <> p_para then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return pg_catalog.jsonb_build_object('resultado', 'pedido', 'id', v_hecho.id, 'repetido', true,
      'situacion', v_hecho.situacion, 'envio', v_hecho.envio, 'venceEn', v_hecho.vence_en,
      'segundos', identidad.segundos_hasta(v_hecho.pedido_en + v_espera));
  end if;

  -- El anterior de este mismo navegador. La espera corre solo si fue para este
  -- correo y pudo salir: quien corrigió su correo no espera por el que escribió
  -- mal. Uno ya reemplazado es de otra pestaña que acaba de pedir: si pidió para
  -- este correo, en ese mismo instante, la espera corre desde ahí y sale uno solo.
  if p_anterior is not null then
    select * into v_anterior from control.codigo_de_entrada c
      where c.id = p_anterior and c.para = p_para and c.vaciado_en is null for update;
    if found then
      v_libera := v_espera + case
        when v_anterior.situacion = 'reemplazado' then
          (select max(c.pedido_en) from control.codigo_de_entrada c
            where c.huella_del_correo = v_correo and c.pedido_en = v_anterior.actualizado_en and c.envio <> 'no_salio')
        when v_anterior.huella_del_correo = v_correo and v_anterior.envio <> 'no_salio' then v_anterior.pedido_en end;
      if v_ahora < v_libera then
        return pg_catalog.jsonb_build_object('resultado', 'espera', 'segundos', identidad.segundos_hasta(v_libera));
      end if;
    end if;
  end if;

  -- Los cuatro topes. Cada uno busca el código que lo llena: cuando ese deja de
  -- contar, se libera un lugar. Manda el que más tarda.
  select max(t.libera) into v_libera from (
    (select c.pedido_en + interval '1 hour' as libera from control.codigo_de_entrada c
      where c.huella_del_correo = v_correo and c.envio <> 'no_salio' and c.pedido_en > v_ahora - interval '1 hour'
      order by c.pedido_en desc offset identidad.regla_de('identidad.codigos_por_correo_por_hora') - 1 limit 1)
    union all
    (select c.pedido_en + interval '1 day' from control.codigo_de_entrada c
      where c.huella_del_correo = v_correo and c.envio <> 'no_salio' and c.pedido_en > v_ahora - interval '1 day'
      order by c.pedido_en desc offset identidad.regla_de('identidad.codigos_por_correo_al_dia') - 1 limit 1)
    union all
    (select c.pedido_en + interval '1 hour' from control.codigo_de_entrada c
      where c.huella_de_la_conexion = p_huella_de_la_conexion and c.pedido_en > v_ahora - interval '1 hour'
      order by c.pedido_en desc offset identidad.regla_de('identidad.codigos_por_conexion_por_hora') - 1 limit 1)
    union all
    (select c.pedido_en + interval '1 day' from control.codigo_de_entrada c
      where c.huella_de_la_conexion = p_huella_de_la_conexion and c.pedido_en > v_ahora - interval '1 day'
      order by c.pedido_en desc offset identidad.regla_de('identidad.codigos_por_conexion_al_dia') - 1 limit 1)
  ) t;
  if v_libera is not null then
    return pg_catalog.jsonb_build_object('resultado', 'tope', 'segundos', identidad.segundos_hasta(v_libera));
  end if;

  if v_anterior.id is not null and v_anterior.situacion in ('pendiente', 'acertado') then
    update control.codigo_de_entrada set situacion = 'reemplazado' where id = v_anterior.id;
  end if;
  insert into control.codigo_de_entrada (id, op_id, para, huella_del_correo, huella_de_la_conexion, resumen_del_codigo, pedido_en, vence_en)
    values (p_id, p_op_id, p_para, v_correo, p_huella_de_la_conexion, p_resumen_del_codigo, v_ahora,
            v_ahora + pg_catalog.make_interval(mins => identidad.regla_de('identidad.minutos_del_codigo')))
    returning * into v_hecho;
  return pg_catalog.jsonb_build_object('resultado', 'pedido', 'id', v_hecho.id, 'repetido', false,
    'situacion', v_hecho.situacion, 'envio', v_hecho.envio, 'venceEn', v_hecho.vence_en,
    'segundos', identidad.segundos_hasta(v_hecho.pedido_en + v_espera));
end
$$;

create function identidad.segundos_hasta(p_cuando timestamptz) returns integer
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$
  select greatest(0, pg_catalog.ceil(extract(epoch from p_cuando - pg_catalog.now())))::integer
$$;
comment on function identidad.segundos_hasta(timestamptz) is 'Cuántos segundos faltan para ese momento, hacia arriba, o cero si ya pasó: lo que la pantalla dice que hay que esperar.';
revoke execute on function identidad.segundos_hasta(timestamptz) from public;
grant execute on function identidad.segundos_hasta(timestamptz) to coddvisor_puertas_identidad;

comment on function identidad.pedir_codigo(uuid, uuid, text, text, text, text, uuid) is 'Anota un código para entrar con ese correo y anula el anterior del mismo navegador (RF-TAL-55). El id, la huella de la conexión y el resumen los trae el servidor; la huella del correo la calcula la base. Devuelve resultado «pedido» con su id, cuándo vence y en cuántos segundos se puede pedir otro; «espera», si el anterior de este navegador para el mismo correo es de hace menos de identidad.segundos_entre_codigos, u otra pestaña lo reemplazó hace menos; o «tope», si el correo o la conexión llegaron al suyo (por hora o por día), con cuántos segundos faltan. Lo rechazado no escribe nada. Uno que no salió no gasta el tope del correo ni hace esperar, y sí gasta el de la conexión. Repetir el op_id devuelve el mismo código, con «repetido» y su situación; con otro correo, CV051. Nunca mira si el correo tiene cuenta, alta o invitación. La conexión o el resumen que no llegan resumidos, 22023, sin repetirlos. Fuera de read committed, CV055. La llama Better Auth; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.pedir_codigo(uuid, uuid, text, text, text, text, uuid)');
grant execute on function identidad.pedir_codigo(uuid, uuid, text, text, text, text, uuid) to coddvisor_autenticacion;

create function identidad.anotar_envio_del_codigo(p_id uuid, p_salio boolean) returns void
  language sql security definer
  set search_path = pg_catalog, pg_temp
as $$
  update control.codigo_de_entrada set envio = case when p_salio then 'salio' else 'no_salio' end
   where id = p_id and p_salio is not null and envio <> 'salio' and vaciado_en is null
     -- Uno que se acertó llegó, diga lo que diga el proveedor.
     and (p_salio or situacion not in ('acertado', 'usado'))
$$;
comment on function identidad.anotar_envio_del_codigo(uuid, boolean) is 'Dice si el correo de ese código salió o no. Lo que salió queda así, y uno que ya se acertó no pasa a no haber salido. Si el proveedor no respondió no se sabe, y entonces no se llama: cuenta como si hubiera salido. La llama Better Auth; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.anotar_envio_del_codigo(uuid, boolean)');
grant execute on function identidad.anotar_envio_del_codigo(uuid, boolean) to coddvisor_autenticacion;
