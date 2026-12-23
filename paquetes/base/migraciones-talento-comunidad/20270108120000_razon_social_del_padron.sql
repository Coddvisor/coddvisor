-- La carga del padrón trae la razón social de las empresas con negocio
-- (RF-TAL-04; R29 de Talento, T8, decisiones 4 y 5).
--
-- Dos puertas para el rol de la carga: una le entrega los identificadores que
-- tiene que buscar y otra guarda lo que encontró. La de una persona natural es su
-- nombre y su RUC lleva su DNI: ninguna de las dos la toca. Sin una consulta
-- posterior a la última corrección no se sabe de quién es, y cuenta igual.
--
-- La segunda escribe solo si el identificador sigue siendo el del negocio: una
-- corrección hecha mientras corría la carga gana. Lo que ya no calza se salta
-- sin fallar: un negocio no detiene el padrón de todos.
--
-- Las dos viven en empleo, que es quien conoce las consultas del identificador.
-- El núcleo solo guarda la razón social de una empresa suya: no conoce a los
-- módulos (05-modulos, regla 4).
--
-- Errores propios: ninguno. Usa 22023.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant usage on schema empleo to coddvisor_padron;

create function empleo.es_negocio_de_empresa(p_negocio uuid)
 returns boolean
 language sql
 stable
 set search_path = pg_catalog, pg_temp
as $function$
  select coalesce((
    select not v.es_persona_natural
      from control.verificacion_negocio v
     where v.negocio_id = p_negocio and v.estado = 'activo'
       and v.consultado_en > empleo.ultima_correccion_del_identificador(p_negocio)
     order by v.consultado_en desc, v.id desc limit 1), false)
$function$;
comment on function empleo.es_negocio_de_empresa(uuid) is 'Si la última consulta del identificador del negocio, posterior a su última corrección, dice que no es de una persona natural. Sin una consulta así, no se sabe y responde que no. No mira si está activo y habido.';
revoke execute on function empleo.es_negocio_de_empresa(uuid) from public;
grant execute on function empleo.es_negocio_de_empresa(uuid) to coddvisor_puertas_empleo;

create function empleo.negocios_de_empresa()
 returns setof uuid
 language plpgsql
 stable
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_negocio uuid;
begin
  -- Salta de un negocio al siguiente por el índice: el registro tiene una
  -- consulta por negocio y por día, y leerlo entero crecería sin fin.
  select v.negocio_id into v_negocio from control.verificacion_negocio v order by v.negocio_id limit 1;
  while v_negocio is not null loop
    if empleo.es_negocio_de_empresa(v_negocio) then
      return next v_negocio;
    end if;
    select (select v.negocio_id from control.verificacion_negocio v
             where v.negocio_id > v_negocio order by v.negocio_id limit 1) into v_negocio;
  end loop;
end
$function$;
comment on function empleo.negocios_de_empresa() is 'Los negocios que empleo.es_negocio_de_empresa dice que sí, en orden.';
revoke execute on function empleo.negocios_de_empresa() from public;
grant execute on function empleo.negocios_de_empresa() to coddvisor_puertas_empleo;

create function empleo.padron_identificadores_con_negocio(p_pais text)
 returns setof text
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_negocio uuid;
begin
  for v_negocio in select n.id from empleo.negocios_de_empresa() n(id) loop
    perform nucleo.firmar_contexto(v_negocio, null);
    return query
      select e.identificador_tributario
        from nucleo.empresa e join nucleo.tenant t on t.id = e.tenant_id
       where e.tenant_id = v_negocio and e.estado = 'activo' and t.estado = 'activo' and e.pais_codigo = p_pais
         -- Otra vez, con la misma foto que el identificador: si lo corrigen a uno
         -- de persona natural mientras se arma la lista, ese no sale.
         and empleo.es_negocio_de_empresa(e.tenant_id)
         -- Uno que nunca existió puede ser un documento mal puesto, guardado antes
         -- de que se revisara al registrar. El que existió y ya no está sí se
         -- busca: si no, quien espera su razón social esperaría para siempre.
         and exists (
               select 1 from control.verificacion_negocio v
                where v.negocio_id = e.tenant_id and v.estado = 'activo' and v.situacion <> 'no_existe'
                  and v.consultado_en > empleo.ultima_correccion_del_identificador(e.tenant_id));
  end loop;
  perform nucleo.firmar_contexto(null, null);
end
$function$;
comment on function empleo.padron_identificadores_con_negocio(text) is 'Los identificadores de empresa con negocio activo en el país, para que la carga del padrón busque su razón social. Nunca el de una persona natural, que lleva su documento, ni el de un negocio sin consultar o cuyas consultas siempre dijeron que no existe.';
select nucleo.preparar_puerta('empleo.padron_identificadores_con_negocio(text)');
grant execute on function empleo.padron_identificadores_con_negocio(text) to coddvisor_padron;

create function nucleo.anotar_razon_social(p_empresa uuid, p_identificador text, p_razon text)
 returns boolean
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
begin
  -- Si alguien está cambiando la empresa la salta: la corrección gana, y
  -- esperarla con otras filas ya tomadas podría trabar las dos y perder el
  -- padrón del día. Le toca en la carga siguiente.
  update nucleo.empresa set razon_social = p_razon, razon_social_mirada_en = pg_catalog.now()
    where tenant_id = nucleo.tenant_actual() and id = (
      select e.id from nucleo.empresa e
       where e.tenant_id = nucleo.tenant_actual() and e.id = p_empresa and e.estado = 'activo'
         and e.identificador_tributario = p_identificador
       for no key update skip locked);
  return found;
end
$function$;
comment on function nucleo.anotar_razon_social(uuid, text, text) is 'Guarda la razón social de una empresa del negocio abierto y cuándo se miró; null es que se buscó y no se pudo leer. Solo si su identificador sigue siendo ese y nadie la está cambiando: si no, dice que no. De quién es el identificador lo revisa quien la llama.';
select nucleo.preparar_puerta('nucleo.anotar_razon_social(uuid, text, text)');
grant execute on function nucleo.anotar_razon_social(uuid, text, text) to coddvisor_puertas_empleo;

create function empleo.padron_anotar_razones_sociales(p_pais text, p_identificadores text[], p_razones text[])
 returns setof text
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_negocio uuid;
  v_empresa record;
  v_razon text;
  -- Un mapa para buscar por clave: recorrer los arreglos por cada negocio
  -- crecería al cuadrado, y una carga que no termina deja vencer el padrón.
  v_leidas jsonb;
begin
  if p_identificadores is null or p_razones is null
     or pg_catalog.cardinality(p_identificadores) <> pg_catalog.cardinality(p_razones) then
    raise exception 'Cada identificador va con su razón social, o con null' using errcode = '22023';
  end if;
  v_leidas := pg_catalog.jsonb_object(p_identificadores, p_razones);
  for v_negocio in select n.id from empleo.negocios_de_empresa() n(id) order by n.id loop
    perform nucleo.firmar_contexto(v_negocio, null);
    -- La consulta no lleva el mapa: PostgreSQL lo copiaría entero por cada
    -- negocio. Se busca en él fuera de ella.
    for v_empresa in
      select e.id, e.identificador_tributario, e.razon_social, e.razon_social_mirada_en
        from nucleo.empresa e join nucleo.tenant t on t.id = e.tenant_id
       where e.tenant_id = v_negocio and e.estado = 'activo' and t.estado = 'activo' and e.pais_codigo = p_pais
    loop
      continue when not (v_leidas ? v_empresa.identificador_tributario);
      v_razon := nullif(pg_catalog.btrim(v_leidas ->> v_empresa.identificador_tributario), '');
      continue when v_empresa.razon_social_mirada_en is not null and v_empresa.razon_social is not distinct from v_razon;
      if nucleo.anotar_razon_social(v_empresa.id, v_empresa.identificador_tributario, v_razon) then
        return next v_empresa.identificador_tributario;
      end if;
    end loop;
  end loop;
  perform nucleo.firmar_contexto(null, null);
end
$function$;
comment on function empleo.padron_anotar_razones_sociales(text, text[], text[]) is 'Guarda la razón social que la carga del padrón leyó de cada identificador, y cuándo se miró; null es que la buscó y no la pudo leer. Escribe solo si el identificador sigue siendo el de un negocio activo de empresa y si algo cambia, y salta la empresa que otro está cambiando. Devuelve los identificadores que cambió.';
select nucleo.preparar_puerta('empleo.padron_anotar_razones_sociales(text, text[], text[])');
grant execute on function empleo.padron_anotar_razones_sociales(text, text[], text[]) to coddvisor_padron;
