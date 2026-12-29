-- Leer y guardar la ficha del negocio (RF-TAL-54, RF-TAL-04, RF-TAL-18; R46 de
-- Talento, T7).
--
-- Lo que se elige de una lista y el año se ven al momento. El nombre y la frase
-- nuevos de un negocio que el equipo ya aprobó esperan en control.cambio_de_ficha.
-- No esperan: los de un negocio sin su primer aviso aprobado (el equipo los lee con
-- ese aviso), el nombre de una persona natural (no se muestra), quitar la frase y
-- volver a lo que ya se veía.
--
-- Guardar, cancelar y resolver toman primero el candado de las publicaciones del
-- negocio, el de publicar y aprobar, y suben la misma versión (decisión 5).
--
-- Error propio: CV400, un dato de la ficha no sirve; el detalle dice cuál, por qué
-- (nombre, giro, desdeAnio, tamano, frase o ficha; y vacio, largo, no_existe,
-- no_llega, contacto, persona o sin_local) y, si es por el largo, cuántas letras caben. Usa CV040, CV042, CV044, CV051 y CV057.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.una_linea(p_texto text) returns text
  language sql immutable parallel safe
  set search_path = pg_catalog, pg_temp
as $$
  select pg_catalog.btrim(pg_catalog.regexp_replace(
    pg_catalog.regexp_replace(coalesce(p_texto, ''), '[\t\n\v\f\r\u0085\u2028\u2029]+', ' ', 'g'),
    '[\u0001-\u001F\u007F-\u009F\u00AD\u034F\u061C\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB\U0001D173-\U0001D17A\U000E0000-\U000E01EF]+', '', 'g'))
$$;
comment on function empleo.una_linea(text) is 'Un texto de una línea, como lo va a leer una persona (RF-TAL-54): los saltos valen por un espacio, se quitan los de los lados y también lo que no se ve o da vuelta a las letras. Las uniones de un emoji se quedan.';
revoke execute on function empleo.una_linea(text) from public;
grant execute on function empleo.una_linea(text) to coddvisor_puertas_empleo;

create function empleo.es_negocio_de_persona(p_negocio uuid) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$
  select coalesce((
    select v.es_persona_natural
      from control.verificacion_negocio v
     where v.negocio_id = p_negocio and v.estado = 'activo'
       and v.consultado_en > empleo.ultima_correccion_del_identificador(p_negocio)
     order by v.consultado_en desc, v.id desc limit 1), false)
$$;
comment on function empleo.es_negocio_de_persona(uuid) is 'Si la última consulta del identificador del negocio, posterior a su última corrección, dice que es de una persona natural. Sin una consulta así, no se sabe y responde que no: el revés de empleo.es_negocio_de_empresa, que tampoco lo supone.';
revoke execute on function empleo.es_negocio_de_persona(uuid) from public;
grant execute on function empleo.es_negocio_de_persona(uuid) to coddvisor_puertas_empleo;

-- La huella de guardar la ficha confirma el nombre y la frase a quien los adivine:
-- se guarda solo la de la última vez.
create function empleo.vaciar_huellas_de_la_ficha(p_hasta timestamptz) returns void
  language sql
  set search_path = pg_catalog, pg_temp
as $$
  update empleo.operacion o set huella = null
   where o.tenant_id = nucleo.tenant_actual() and o.tipo = 'guardar_ficha' and o.huella is not null
     and o.resultado_id = (select f.id from empleo.ficha_del_negocio f where f.tenant_id = nucleo.tenant_actual())
     and o.creado_en <= p_hasta
$$;
comment on function empleo.vaciar_huellas_de_la_ficha(timestamptz) is 'Vacía la huella de cada vez que el negocio abierto guardó su ficha hasta esa hora (RF-TAL-54). Repetir después ese pedido es CV051. La aplicación no la ejecuta.';
revoke execute on function empleo.vaciar_huellas_de_la_ficha(timestamptz) from public;
grant execute on function empleo.vaciar_huellas_de_la_ficha(timestamptz) to coddvisor_puertas_empleo;

create function empleo.mi_ficha() returns jsonb
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_ficha empleo.ficha_del_negocio;
  v_ultimo control.cambio_de_ficha;
  v_empresa record;
  v_nombre text;
  v_persona boolean;
  v_ruc text;
begin
  perform empleo.revisar_contexto();
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  select t.nombre into strict v_nombre from nucleo.tenant t where t.id = v_tenant;
  select e.identificador_tributario, e.pais_codigo, e.razon_social into strict v_empresa from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  select * into v_ficha from empleo.ficha_del_negocio f where f.tenant_id = v_tenant and f.estado = 'activo';
  select * into v_ultimo from control.cambio_de_ficha c
    where c.negocio_id = v_tenant order by c.creado_en desc, c.id desc limit 1;
  v_persona := empleo.es_negocio_de_persona(v_tenant);
  select v.situacion into v_ruc from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
      and v.consultado_en > empleo.ultima_correccion_del_identificador(v_tenant)
    order by v.consultado_en desc, v.id desc limit 1;
  return pg_catalog.jsonb_build_object(
    'version', coalesce(v_ficha.version, 0),
    'nombre', v_nombre,
    'giro', v_ficha.giro_codigo,
    'desdeAnio', v_ficha.desde_anio,
    'tamano', v_ficha.tamano_codigo,
    'frase', case when v_persona then null else v_ficha.frase end,
    'puedeCambiar', identidad.administra_el_negocio(),
    -- Si un nombre o una frase nuevos esperarían al equipo: para decirlo antes de guardar.
    'loNuevoEspera', not v_persona and empleo.equipo_ya_aprobo(v_tenant),
    'enEspera', case when v_ultimo.situacion = 'pendiente' then pg_catalog.jsonb_build_object(
      'id', v_ultimo.id, 'nombre', v_ultimo.nombre, 'frase', v_ultimo.frase, 'desde', v_ultimo.creado_en) end,
    -- El motivo se lee hasta que se guarda otra cosa: resolver y la ficha llevan la misma hora.
    'noAprobado', case when v_ultimo.situacion = 'no_aprobado' and v_ultimo.vaciado_en is null
                             and v_ficha.actualizado_en <= v_ultimo.resuelto_en then pg_catalog.jsonb_build_object(
      'nombre', v_ultimo.nombre, 'frase', v_ultimo.frase, 'motivo', v_ultimo.motivo_codigo) end,
    'identificadorTributario', v_empresa.identificador_tributario,
    'paisCodigo', v_empresa.pais_codigo,
    'razonSocial', case when v_persona then null else v_empresa.razon_social end,
    'situacionDelRuc', v_ruc,
    'esDePersona', case when v_ruc is null then null else v_persona end,
    'letrasDelNombre', empleo.politica_de_hoy(v_empresa.pais_codigo, 'talento.letras_del_nombre_del_negocio'),
    'letrasDeLaFrase', empleo.politica_de_hoy(v_empresa.pais_codigo, 'talento.letras_de_la_frase'));
end
$$;
comment on function empleo.mi_ficha() is 'La ficha del negocio abierto, para cualquiera de sus integrantes con membresía vigente (CV042): lo que se ve hoy, su versión (cero si nunca se guardó), lo que espera al equipo, el motivo si lo último no se aprobó, si la cuenta la puede cambiar, su razón social, cómo está su RUC y los dos largos de la política. Trae siempre el identificador tributario: el de una persona lleva su documento, y el servidor lo entrega solo a quien administra todo el negocio (RF-TAL-04).';
select nucleo.preparar_puerta('empleo.mi_ficha()');
grant execute on function empleo.mi_ficha() to coddvisor_app;

create function empleo.guardar_ficha(p_op_id uuid, p_version integer, p_nombre text, p_giro text, p_desde_anio integer,
                                     p_tamano text, p_frase text) returns void
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_nombre text := empleo.una_linea(p_nombre);
  v_frase text := nullif(empleo.una_linea(p_frase), '');
  v_giro text := nullif(p_giro, '');
  v_tamano text := nullif(p_tamano, '');
  -- Espacios y letras que no se ven: un nombre hecho solo de ellas está vacío.
  c_no_se_ven constant text := '[\s\u0000-\u0020\u007F-\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180B-\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u2800\u3000\u3164\uFE00-\uFE0F\uFEFF\uFFA0]';
  v_huella text;
  v_vigente text;
  v_ficha empleo.ficha_del_negocio;
  v_espera control.cambio_de_ficha;
  v_pais text;
  v_anio integer;
  v_persona boolean;
  v_lee_el_equipo boolean;
  v_nombre_en_espera text;
  v_frase_en_espera text;
begin
  perform empleo.revisar_contexto();
  -- El candado de publicar, aprobar y anotar el RUC: lo primero que toma quien toca la ficha.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  -- El permiso, después de esperar y antes de responder un op_id ya hecho.
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  if not identidad.administra_el_negocio() then
    raise exception 'Solo quien administra todo el negocio cambia su ficha' using errcode = 'CV044';
  end if;
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('nombre', v_nombre, 'giro', v_giro, 'desdeAnio', p_desde_anio,
                                                          'tamano', v_tamano, 'frase', v_frase));
  if empleo.operacion_del_negocio_hecha(p_op_id, 'guardar_ficha', v_huella) is not null then
    return;
  end if;

  -- Quien borró la dirección de sus locales pidió que se olvide lo suyo: sin un local, no
  -- hay ficha que guardar, y lo escrito ya no tendría quién lo vacíe (RF-TAL-16).
  if not exists (select 1 from nucleo.establecimiento l where l.tenant_id = v_tenant and l.olvidado_en is null) then
    raise exception 'El negocio ya no tiene un local' using errcode = 'CV400', detail = 'ficha,sin_local';
  end if;

  -- El vigente, limpio igual que el que llega: uno guardado con un tabulador no es otro.
  select empleo.una_linea(t.nombre) into strict v_vigente from nucleo.tenant t where t.id = v_tenant;
  select * into v_ficha from empleo.ficha_del_negocio f where f.tenant_id = v_tenant for update;
  -- Se guarda sobre lo que se vio: si otra persona guardó antes, o el equipo resolvió, no se pisa.
  if coalesce(v_ficha.version, 0) is distinct from p_version then
    raise exception 'La ficha cambió desde que se abrió' using errcode = 'CV057';
  end if;
  select e.pais_codigo into strict v_pais from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  v_persona := empleo.es_negocio_de_persona(v_tenant);

  -- Lo que ya estaba guardado vale aunque hoy pase el tope o ya no esté en la lista.
  if pg_catalog.regexp_replace(v_nombre, c_no_se_ven, '', 'g') = '' then
    raise exception 'Falta el nombre del negocio' using errcode = 'CV400', detail = 'nombre,vacio';
  end if;
  if v_nombre <> v_vigente
     and pg_catalog.char_length(v_nombre) > empleo.politica_de_hoy(v_pais, 'talento.letras_del_nombre_del_negocio') then
    raise exception 'El nombre del negocio es muy largo' using errcode = 'CV400', detail =
      'nombre,largo,' || empleo.politica_de_hoy(v_pais, 'talento.letras_del_nombre_del_negocio');
  end if;
  if v_giro is distinct from v_ficha.giro_codigo and v_giro is not null
     and not exists (select 1 from empleo.giro_del_negocio g where g.codigo = v_giro and g.estado = 'activo') then
    raise exception 'A qué se dedica no es de la lista' using errcode = 'CV400', detail = 'giro,no_existe';
  end if;
  if v_tamano is distinct from v_ficha.tamano_codigo and v_tamano is not null
     and not exists (select 1 from empleo.tamano_del_negocio z where z.codigo = v_tamano and z.estado = 'activo') then
    raise exception 'Cuántas personas trabajan no es de la lista' using errcode = 'CV400', detail = 'tamano,no_existe';
  end if;
  if p_desde_anio is not null then
    -- Hoy es el del país del negocio: el 31 de diciembre de noche todavía no es el año que sigue.
    v_anio := pg_catalog.date_part('year', pg_catalog.now() at time zone
      (nucleo.parametro_vigente(v_pais, 'pais.zona_horaria', (pg_catalog.now() at time zone 'UTC')::date)).valor)::integer;
    if p_desde_anio > v_anio then
      raise exception 'Ese año todavía no llega' using errcode = 'CV400', detail = 'desdeAnio,no_llega';
    end if;
    if p_desde_anio < 1000 then
      raise exception 'El año va con sus cuatro cifras' using errcode = 'CV400', detail = 'desdeAnio,no_existe';
    end if;
  end if;
  if v_frase is not null and pg_catalog.regexp_replace(v_frase, c_no_se_ven, '', 'g') = '' then
    v_frase := null;
  end if;
  if v_frase is not null and v_persona then
    raise exception 'Un negocio con RUC de persona natural no lleva frase' using errcode = 'CV400', detail = 'frase,persona';
  end if;
  if v_frase is distinct from v_ficha.frase and v_frase is not null then
    if pg_catalog.char_length(v_frase) > empleo.politica_de_hoy(v_pais, 'talento.letras_de_la_frase') then
      raise exception 'La frase es muy larga' using errcode = 'CV400', detail =
        'frase,largo,' || empleo.politica_de_hoy(v_pais, 'talento.letras_de_la_frase');
    end if;
    -- Quien postula escribe por Talento (plan de R46, decisión 9). Un teléfono es el mismo
    -- en cifras árabes, persas o devanagari.
    if not empleo.puede_viajar(pg_catalog.translate(pg_catalog.regexp_replace(v_frase, '[\u200C\u200D\uFE00-\uFE0F]', '', 'g'),
         U&'\0660\0661\0662\0663\0664\0665\0666\0667\0668\0669\06F0\06F1\06F2\06F3\06F4\06F5\06F6\06F7\06F8\06F9\0966\0967\0968\0969\096A\096B\096C\096D\096E\096F',
         '012345678901234567890123456789')) then
      raise exception 'La frase trae un teléfono, un correo o un enlace' using errcode = 'CV400', detail = 'frase,contacto';
    end if;
  end if;

  -- Lo escrito a mano que cambia espera al equipo, si ya aprobó un primer aviso.
  v_lee_el_equipo := not v_persona and empleo.equipo_ya_aprobo(v_tenant);
  if v_lee_el_equipo then
    if v_nombre <> v_vigente then v_nombre_en_espera := v_nombre; end if;
    if v_frase is not null and v_frase is distinct from v_ficha.frase then v_frase_en_espera := v_frase; end if;
  elsif v_nombre <> v_vigente then
    perform identidad.cambiar_nombre_del_negocio(v_nombre);
  end if;
  if v_ficha.id is null then
    v_ficha.id := nucleo.uuid_nuevo();
    insert into empleo.ficha_del_negocio (tenant_id, id, giro_codigo, desde_anio, tamano_codigo, frase)
      values (v_tenant, v_ficha.id, v_giro, p_desde_anio, v_tamano,
              case when v_frase_en_espera is null then v_frase end);
  else
    -- Una frase que espera deja la que ya se ve.
    update empleo.ficha_del_negocio f
       set giro_codigo = v_giro, desde_anio = p_desde_anio, tamano_codigo = v_tamano,
           frase = case when v_frase_en_espera is null then v_frase else f.frase end
     where f.tenant_id = v_tenant and f.id = v_ficha.id;
  end if;

  -- Uno solo en espera: guardar otro cambia ese mismo; volver a lo que ya se ve lo cancela.
  select * into v_espera from control.cambio_de_ficha c
    where c.negocio_id = v_tenant and c.situacion = 'pendiente' for update;
  if v_nombre_en_espera is not null or v_frase_en_espera is not null then
    if v_espera.id is null then
      insert into control.cambio_de_ficha (id, negocio_id, pais_codigo, nombre, frase)
        values (nucleo.uuid_nuevo(), v_tenant, v_pais, v_nombre_en_espera, v_frase_en_espera);
    elsif (v_espera.nombre, v_espera.frase) is distinct from (v_nombre_en_espera, v_frase_en_espera) then
      update control.cambio_de_ficha set nombre = v_nombre_en_espera, frase = v_frase_en_espera where id = v_espera.id;
    end if;
  elsif v_espera.id is not null then
    update control.cambio_de_ficha
       set situacion = 'cancelado', nombre = null, frase = null, resuelto_en = pg_catalog.now(),
           vaciado_en = pg_catalog.now(), estado = 'eliminado'
     where id = v_espera.id;
  end if;

  perform empleo.poner_ficha_en_avisos();
  -- Con el candado tomado, todo guardado anterior ya terminó, aunque empezara después que este.
  perform empleo.vaciar_huellas_de_la_ficha('infinity');
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'guardar_ficha', v_ficha.id, v_huella, null);
end
$$;
comment on function empleo.guardar_ficha(uuid, integer, text, text, integer, text, text) is 'Guarda la ficha del negocio abierto (RF-TAL-54), sobre la versión que se vio (cero la primera vez): si cambió, CV057. A qué se dedica, el año y cuántas personas pasan al momento a sus avisos a la vista o pausados. El nombre y la frase nuevos esperan al equipo si ya aprobó un primer aviso de ese negocio; quitar la frase o volver a lo que se ve no espera, y cancela lo que esperaba. Con RUC de persona natural el nombre no espera y no hay frase. Un dato que no sirve es CV400, con su campo y su porqué. Solo quien administra todo el negocio (CV044). El mismo op_id no guarda dos veces.';
select nucleo.preparar_puerta('empleo.guardar_ficha(uuid, integer, text, text, integer, text, text)');
grant execute on function empleo.guardar_ficha(uuid, integer, text, text, integer, text, text) to coddvisor_app;
