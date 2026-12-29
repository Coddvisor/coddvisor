-- contraer: empleo.anotar_reporte gana un parámetro, y su firma anterior se quita: si quedara, habría dos funciones con el mismo nombre. Solo la llaman empleo.reportar_aviso y empleo.reportar_desde_postulacion, que esta misma migración cambia. No quita ninguna fila ni ningún dato.
--
-- R34 de Talento, solicitud 2, T8 a T10 (RF-TAL-17). Plan:
-- arquitectura/talento/rondas/r34-cerrar-no-evita-el-retiro.
--
-- El equipo decide sobre lo que se reportó. Un negocio cerraba su aviso,
-- borraba la frase por la que lo reportaron, y el equipo leía un aviso limpio.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- En el orden en que las toma quien reporta. Uno que ya había empezado espera
-- aquí y termina con la función de antes, sin anotar su versión: por eso
-- empleo.textos_del_caso la lee también de su reporte.
lock table control.revision_del_equipo, control.reporte_de_aviso in share row exclusive mode;

-- ---------------------------------------------------------------------------
-- T8. Qué versiones tocó cada caso (decisión 6)
-- ---------------------------------------------------------------------------
-- El texto ya está en empleo.aviso_version, que no se edita: aquí va solo cuál.
-- Dos marcas que esta tabla no puede dejar:
--   * Quién reportó. control.reporte_contado_de_cuenta guarda la cuenta y la
--     hora, a propósito sin el aviso. Con la misma hora aquí, cualquier copia de
--     los datos dejaría juntar las dos filas: los sellos guardan solo el día, y
--     nunca una cuenta. Dentro de la base viva, quien la administra todavía
--     puede ver que nacieron en la misma transacción, y ese ya lee las dos.
--   * Que hay un reporte. Una clave hacia empleo.aviso_version marcaría una
--     fila que el negocio lee (BD-03, reporte-sin-marcas.test.ts): no la lleva.
create table control.version_del_caso (
  revision_id uuid not null,
  numero_de_version integer not null
    constraint version_del_caso_numero_valido check (numero_de_version >= 1),
  papel text not null
    constraint version_del_caso_papel_valido check (papel in ('publicada', 'aceptada')),
  creado_en timestamptz not null
    constraint version_del_caso_sin_hora check ((creado_en at time zone 'UTC')::time = time '00:00'),
  creado_por uuid
    constraint version_del_caso_sin_quien check (creado_por is null),
  constraint version_del_caso_pkey primary key (revision_id, numero_de_version, papel),
  constraint version_del_caso_revision_fkey foreign key (revision_id)
    references control.revision_del_equipo (id) on delete restrict
);
comment on table control.version_del_caso is 'Qué versiones de su aviso tocaron los reportes de un caso (RF-TAL-17): la que estaba a la vista al reportar y, si reportó quien postuló, la que aceptó, cuando es otra. El texto está en empleo.aviso_version. Nunca dice quién reportó, cuántos ni a qué hora. Solo se anexa. La escribe empleo.anotar_reporte y la lee empleo.leer_caso; la aplicación no la lee.';
comment on column control.version_del_caso.revision_id is 'El caso de la cola del equipo.';
comment on column control.version_del_caso.numero_de_version is 'El número de la versión del aviso (empleo.aviso_version.numero).';
comment on column control.version_del_caso.papel is 'publicada: la que estaba a la vista, o la última que lo estuvo, cuando se reportó. aceptada: la que aceptó al postular quien reportó, si es otra.';
comment on column control.version_del_caso.creado_en is 'El día (UTC) en que se anotó, sin la hora: con ella se podría saber quién reportó. Lo pone la base.';
comment on column control.version_del_caso.creado_por is 'Siempre vacío: el caso no dice quién reportó, y una regla lo exige. Lo pone la base.';

select nucleo.preparar_tabla('control.version_del_caso', 'control');
alter table control.version_del_caso
  add constraint version_del_caso_siempre_activa check (estado = 'activo');

create function empleo.sellar_version_del_caso() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  new.creado_en := pg_catalog.date_trunc('day', pg_catalog.now(), 'UTC');
  new.creado_por := null;
  return new;
end
$$;
comment on function empleo.sellar_version_del_caso() is 'Los sellos de control.version_del_caso (BD-09), sin la hora ni quién: con ellos se podría saber quién reportó (RF-TAL-17).';
create trigger sello before insert on control.version_del_caso
  for each row execute function empleo.sellar_version_del_caso();
create trigger inmutable before update or delete on control.version_del_caso
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on control.version_del_caso
  for each statement execute function nucleo.rechazar_cambio_en_libro();
alter table control.version_del_caso enable always trigger inmutable;
alter table control.version_del_caso enable always trigger inmutable_al_vaciar;

grant select (revision_id, numero_de_version, papel), insert (revision_id, numero_de_version, papel)
  on control.version_del_caso to coddvisor_puertas_empleo;

-- Los reportes que ya existen: cada uno guardó la versión que estaba a la vista.
-- Lo que solo se contó pasado el tope del día no la guardó, y no se inventa. La
-- que aceptó quien postuló se anota desde ahora.
insert into control.version_del_caso (revision_id, numero_de_version, papel)
  select distinct r.revision_id, r.numero_de_version, 'publicada' from control.reporte_de_aviso r;

-- ---------------------------------------------------------------------------
-- T9. Reportar anota qué versiones tocó
-- ---------------------------------------------------------------------------
drop function empleo.anotar_reporte(uuid, uuid, text, uuid, text, boolean);

-- reemplaza: empleo.anotar_reporte (20270129090000_cerrar_no_evita_el_retiro.sql). Mismo dueño y permisos, con un parámetro más: la versión que aceptó quien postuló. Anota en control.version_del_caso qué versiones tocó el reporte, también si solo se contó. Un caso desestimado no recibe el reporte de quien aceptó un texto que ese caso no tiene: abre uno nuevo. Lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.anotar_reporte(p_op_id uuid, p_aviso uuid, p_motivo text, p_cuenta uuid, p_origen text, p_solo_visible boolean, p_version_aceptada integer)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant_previo uuid := nucleo.tenant_actual();
  v_cuenta_previa uuid := nucleo.cuenta_actual();
  v_hecho control.reporte_de_aviso;
  v_publicado empleo.aviso_publicado;
  v_negocio uuid;
  v_zona text;
  v_inicio timestamptz;
  v_hoy date;
  v_tope integer;
  v_caso control.revision_del_equipo;
  v_version_de_hoy integer;
  v_version_del_caso integer;
  v_dias integer;
  v_gravedad smallint;
  v_nuevo boolean := false;
  v_cuenta_del_contado uuid;
  v_es_el_mismo boolean;
begin
  if p_op_id is null or p_aviso is null or p_motivo is null then
    raise exception 'Reportar pide su op_id, el aviso y el motivo' using errcode = '22004';
  end if;
  select m.gravedad into v_gravedad from empleo.motivo_de_reporte m where m.codigo = p_motivo and m.estado = 'activo';
  if not found then
    raise exception 'El motivo no es de la lista' using errcode = '22023';
  end if;
  -- El op_id, trabado: repetirlo con lo mismo responde lo mismo sin sumar otro.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.reporte|' || p_op_id::text, 0));
  select * into v_hecho from control.reporte_de_aviso r where r.op_id = p_op_id;
  if found then
    v_es_el_mismo := v_hecho.aviso_publicado_id = p_aviso and v_hecho.motivo_codigo = p_motivo
      and v_hecho.cuenta_id is not distinct from p_cuenta and v_hecho.origen = p_origen;
  else
    -- Lo que solo se contó, si vino de una cuenta. La fila no dice qué aviso fue,
    -- a propósito: basta con que sea de la misma cuenta. Vaciada (se olvidó a la
    -- persona, o pasó el día), no es de nadie: contarlo otra vez volvería a
    -- anotar su cuenta (RF-TAL-16).
    select c.cuenta_id into v_cuenta_del_contado from control.reporte_contado_de_cuenta c where c.op_id = p_op_id;
    if found then
      v_es_el_mismo := coalesce(v_cuenta_del_contado = p_cuenta, false);
    end if;
  end if;
  if v_es_el_mismo then
    return 'recibido';
  elsif not v_es_el_mismo then
    -- Sin el op_id: el registro de la base no dice con qué número fue.
    raise exception 'El op_id ya se usó con otros datos' using errcode = 'CV051';
  end if;

  -- El aviso: a la vista y sin vencer desde la ficha; desde una postulación, aunque ya no lo esté.
  select * into v_publicado from empleo.aviso_publicado p where p.id = p_aviso and p.estado = 'activo';
  if not found or (p_solo_visible and (v_publicado.situacion <> 'visible' or v_publicado.vence_en <= pg_catalog.now())) then
    raise exception 'El aviso no existe' using errcode = 'CV043';
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso;

  -- El día de los dos topes es el del local del aviso, como el de las lecturas
  -- (R10, decisión 13): empieza a su medianoche. Si alguien reporta avisos de
  -- dos zonas el mismo día, el tope de su cuenta se cuenta en la zona del aviso
  -- que reporta ahora; con un solo país no pasa.
  v_zona := empleo.zona_del_aviso(v_negocio, p_aviso, v_cuenta_previa, v_tenant_previo);
  v_inicio := empleo.inicio_de_hoy(v_zona);
  v_hoy := (pg_catalog.now() at time zone v_zona)::date;

  -- El tope de la cuenta: en el día del local, lo guardado y lo que solo se
  -- contó pasado el tope del aviso; el detalle dice la próxima medianoche del
  -- local, cuando se libera.
  if p_cuenta is not null then
    v_tope := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.reportes_por_cuenta_al_dia');
    if (select count(*) from (
          select 1 from control.reporte_de_aviso r
            where r.cuenta_id = p_cuenta and r.reportado_en >= v_inicio
          union all
          select 1 from control.reporte_contado_de_cuenta k
            where k.cuenta_id = p_cuenta and k.reportado_en >= v_inicio) y) >= v_tope then
      raise exception 'La cuenta llegó al tope de reportes del día' using errcode = 'CV082',
        detail = pg_catalog.to_char(((v_hoy + 1)::timestamp at time zone v_zona) at time zone 'UTC',
                                    'YYYY-MM-DD"T"HH24:MI:SS"Z"');
    end if;
  end if;

  -- El candado del negocio: el mismo de publicar, cerrar y resolver la cola.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- La versión de la cara pública, leída otra vez con el candado tomado: la de
  -- arriba es la que estaba a la vista al llegar el pedido. Mientras esto
  -- esperaba, el equipo pudo aprobar la vuelta de un retirado: con la de arriba,
  -- el reporte de un aviso a la vista se perdería en el caso que ya se resolvió.
  -- El reporte anota la de arriba; el caso se busca con la de hoy.
  select p.numero_de_version into strict v_version_de_hoy from empleo.aviso_publicado p where p.id = p_aviso;
  -- El caso se escribe sin cuenta: nunca dice quién reportó.
  perform nucleo.firmar_contexto(null, null);

  -- El caso: el pendiente del aviso; si no, el que lo retiró, mientras siga
  -- retirado (la condición de empleo.retirada_por_el_equipo), aunque este motivo
  -- sea más grave: el equipo ya decidió y no queda nada que retirar (R34); si
  -- no, el último desestimado mientras siga valiendo (hace menos de
  -- talento.dias_tras_desestimar días, sin un motivo más grave que los suyos,
  -- con la misma versión del aviso y, si quien reporta postuló con otra, con esa
  -- también en el caso: si no, nadie leería lo que aceptó); si no, uno nuevo.
  select * into v_caso from control.revision_del_equipo r
    where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
      and r.situacion = 'pendiente' and r.estado = 'activo';
  if not found then
    select * into v_caso from control.revision_del_equipo r
      where r.negocio_id = v_negocio and r.aviso_id = p_aviso
        and r.situacion = 'retirada_por_el_equipo' and r.numero_de_version_retirada >= v_version_de_hoy
      order by r.numero_de_version_retirada desc, r.id desc limit 1;
    if not found then
      select * into v_caso from control.revision_del_equipo r
        where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
          and r.situacion = 'desestimada' and r.estado = 'activo'
        order by r.resuelto_en desc, r.id desc limit 1;
      if found then
        select max(r.numero_de_version) into v_version_del_caso from control.reporte_de_aviso r where r.revision_id = v_caso.id;
        v_dias := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.dias_tras_desestimar');
        if v_version_del_caso is distinct from v_version_de_hoy
           or v_caso.resuelto_en <= pg_catalog.now() - pg_catalog.make_interval(days => v_dias)
           or v_gravedad > v_caso.gravedad
           or (p_version_aceptada <> v_version_de_hoy
               and not exists (select 1 from control.version_del_caso x
                     where x.revision_id = v_caso.id and x.numero_de_version = p_version_aceptada)) then
          v_caso := null;
        end if;
      end if;
    end if;
    if v_caso.id is null then
      insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, gravedad)
        values (nucleo.uuid_nuevo(), v_negocio, p_aviso, 'reporte', v_gravedad)
        returning * into v_caso;
      v_nuevo := true;
    end if;
  end if;
  -- La gravedad del caso sube con su motivo más grave: así lo ordena la cola.
  if v_gravedad > v_caso.gravedad then
    update control.revision_del_equipo set gravedad = v_gravedad where id = v_caso.id;
  end if;

  -- Pasado el tope del aviso en el día, solo se cuenta por motivo (D3). El
  -- primer reporte de un caso nuevo siempre se guarda: el caso dice por qué entró.
  v_tope := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.reportes_por_aviso_al_dia');
  if not v_nuevo
     and (select count(*) from control.reporte_de_aviso r
          where r.aviso_publicado_id = p_aviso
            and r.reportado_en >= v_inicio) >= v_tope then
    insert into control.reportes_del_dia (revision_id, fecha_local, aviso_publicado_id, motivo_codigo, de_mas)
      values (v_caso.id, v_hoy, p_aviso, p_motivo, 1)
      on conflict (revision_id, fecha_local, motivo_codigo) do update
        set de_mas = control.reportes_del_dia.de_mas + 1;
    -- Con cuenta, su cuenta y su hora quedan para su tope del día, y su op_id
    -- para reconocer el pedido repetido.
    if p_cuenta is not null then
      insert into control.reporte_contado_de_cuenta (id, cuenta_id, op_id, reportado_en)
        values (nucleo.uuid_nuevo(), p_cuenta, p_op_id, pg_catalog.clock_timestamp());
    end if;
  else
    insert into control.reporte_de_aviso (id, op_id, aviso_publicado_id, negocio_id, revision_id, motivo_codigo, origen,
        numero_de_version, cuenta_id, reportado_en)
      values (nucleo.uuid_nuevo(), p_op_id, p_aviso, v_negocio, v_caso.id, p_motivo, p_origen,
        v_publicado.numero_de_version, p_cuenta, pg_catalog.clock_timestamp());
  end if;
  -- Qué versiones tocó, también si solo se contó (R34): la que estaba a la vista
  -- y, si postuló con otra, la que aceptó. Sin decir quién ni a qué hora.
  insert into control.version_del_caso (revision_id, numero_de_version, papel)
    select v_caso.id, x.numero, x.papel
      from (values (v_publicado.numero_de_version, 'publicada'), (p_version_aceptada, 'aceptada')) x (numero, papel)
      where x.papel = 'publicada' or x.numero <> v_publicado.numero_de_version
    on conflict do nothing;
  perform nucleo.firmar_contexto(v_tenant_previo, v_cuenta_previa);
  -- Nunca dice si se sumó a un caso ni a cuál.
  return 'recibido';
end
$function$;
comment on function empleo.anotar_reporte(uuid, uuid, text, uuid, text, boolean, integer) is
  'Anota un reporte (RF-TAL-17) con el motivo de la lista (22023 si no), el op_id trabado (lo mismo: recibido sin sumar; otros datos, o de lo que solo se contó y ya se vació: CV051; de lo que solo se contó con la misma cuenta, recibido sin comparar los datos, que no se guardan), el aviso a la vista (o, desde una postulación, aunque ya no lo esté; si no, CV043), el tope de la cuenta en el día del local del aviso, desde su medianoche, también con lo que solo se contó (CV082 con la próxima medianoche del local, cuando se libera), y el candado del negocio. Con ese candado lee otra vez la versión de la cara pública y elige el caso: el pendiente del aviso; si no, el que lo retiró, mientras siga retirado, aunque el motivo sea más grave (R34); si no, el último desestimado si sigue valiendo (D4; un motivo más grave que los suyos abre uno nuevo, y también una versión aceptada que ese caso no tiene, R34); si no, uno nuevo. Sube la gravedad del caso; pasado el tope del aviso en el día del local solo se cuenta por motivo (el primero de un caso nuevo siempre se guarda), y si vino de una cuenta deja su cuenta, su op_id y su hora en control.reporte_contado_de_cuenta (sin cuenta no deja fila: repetirlo suma otra vez, D3). Escribe el caso sin cuenta. Anota en control.version_del_caso la versión que estaba a la vista al llegar el pedido y, si postuló, la que aceptó (p_version_aceptada; vacía si no postuló), cuando es otra: también si el reporte solo se contó (R34). Nunca la IP. La llaman solo empleo.reportar_aviso y empleo.reportar_desde_postulacion.';
revoke all on function empleo.anotar_reporte(uuid, uuid, text, uuid, text, boolean, integer) from public;
grant execute on function empleo.anotar_reporte(uuid, uuid, text, uuid, text, boolean, integer) to coddvisor_puertas_empleo;

-- reemplaza: empleo.reportar_aviso (20261211090000_empleo_reportes.sql). Misma firma, dueño y permisos. Si la cuenta postuló, pasa la versión que aceptó. Lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.reportar_aviso(p_op_id uuid, p_aviso uuid, p_motivo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_aceptada integer;
begin
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Empleo corre en read committed' using errcode = 'CV055';
  end if;
  -- Con cuenta, su candado y su tope; sin cuenta, solo el freno del servidor.
  if v_cuenta is not null then
    perform empleo.trabar_persona_viva(v_cuenta);
    -- Si postuló, la versión que aceptó: el equipo también la lee (R34).
    select p.numero_de_version_del_aviso into v_aceptada from empleo.postulacion p
      where p.aviso_publicado_id = p_aviso and p.cuenta_id = v_cuenta and p.estado = 'activo';
  end if;
  return empleo.anotar_reporte(p_op_id, p_aviso, p_motivo, v_cuenta, 'ficha', true, v_aceptada);
end
$function$;
comment on function empleo.reportar_aviso(uuid, uuid, text) is
  'Cualquiera, con su cuenta abierta por el portero o sin ninguna, reporta un aviso a la vista y sin vencer (CV043 si no) con un motivo de empleo.motivo_de_reporte (22023 si no). Con cuenta, toma su candado y cuenta su tope del día (CV082). Responde recibido sin decir si se sumó a un caso. El mismo op_id con lo mismo responde lo mismo; con otros datos, CV051. De lo que solo se contó no se guardan los datos: con la misma cuenta responde recibido sin compararlos ni sumar otro, y sin cuenta suma otra vez. Si esa cuenta postuló al aviso, el caso anota también la versión que aceptó, sin decir quién. Nunca guarda la IP (RF-TAL-17).';

-- reemplaza: empleo.reportar_desde_postulacion (20261211090000_empleo_reportes.sql). Misma firma, dueño y permisos. Pasa la versión que aceptó la persona. Lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.reportar_desde_postulacion(p_op_id uuid, p_postulacion uuid, p_motivo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_aviso uuid;
  v_aceptada integer;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  select p.aviso_publicado_id, p.numero_de_version_del_aviso into v_aviso, v_aceptada from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return empleo.anotar_reporte(p_op_id, v_aviso, p_motivo, v_cuenta, 'postulacion', false, v_aceptada);
end
$function$;
comment on function empleo.reportar_desde_postulacion(uuid, uuid, text) is
  'La persona abierta por el portero reporta el aviso de una postulación suya (CV043 si no lo es), aunque el aviso ya no esté a la vista (decisión D5): por ejemplo, después de bloquear al negocio. El caso anota también la versión que aceptó al postular (R34). Lo demás, como empleo.reportar_aviso.';

-- ---------------------------------------------------------------------------
-- T10. El caso entrega los textos que se reportaron
-- ---------------------------------------------------------------------------
create function empleo.texto_comparable(p_contenido jsonb) returns jsonb
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select pg_catalog.jsonb_build_object(
      'puesto', p_contenido ->> 'puesto', 'tareas', p_contenido ->> 'tareas', 'oficio', p_contenido ->> 'oficio',
      'pideExperiencia', p_contenido -> 'pideExperiencia',
      'opciones', (select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'sueldo', (o ->> 'sueldo')::numeric, 'moneda', o ->> 'moneda', 'unidad', o ->> 'unidad',
          'horasPorSemana', o -> 'horasPorSemana', 'diasPorSemana', o -> 'diasPorSemana',
          'personas', o -> 'personas') order by (o ->> 'orden')::integer)
        from pg_catalog.jsonb_array_elements(p_contenido -> 'opciones') o))
  $$;
comment on function empleo.texto_comparable(jsonb) is 'Lo que se lee de un aviso, para saber si dos textos son el mismo (RF-TAL-17): el puesto, las tareas, el oficio, si pide experiencia y cada opción en su orden, con el sueldo como importe (1300 y 1300.00 son iguales). Deja fuera los ids de las opciones, que guardar cambia, y todo lo demás, como el local. Recibe el contenido de empleo.aviso_version o lo mismo con sus nombres. La llama solo empleo.textos_del_caso.';

create function empleo.textos_del_caso(p_negocio uuid, p_aviso uuid, p_revision uuid, p_hoy jsonb) returns jsonb
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    -- Un mismo texto sale una vez, como publicado si lo estuvo, aunque haya
    -- salido con dos números. La versión de cada reporte guardado sale también de
    -- su fila: uno que llegó mientras se aplicaba esta migración no la anotó.
    with textos as (
      select distinct on (c.comparable) x.papel, v.numero, v.contenido, c.comparable
        from (select y.numero_de_version, y.papel from control.version_del_caso y where y.revision_id = p_revision
              union
              select r.numero_de_version, 'publicada' from control.reporte_de_aviso r where r.revision_id = p_revision) x
        join empleo.aviso_version v
          on v.tenant_id = p_negocio and v.aviso_id = p_aviso and v.numero = x.numero_de_version
        cross join lateral (select empleo.texto_comparable(v.contenido) as comparable) c
       order by c.comparable, (x.papel = 'publicada') desc, v.numero desc
    )
    -- Campo por campo: lo que se sume a la versión, como cuál local, no sale solo.
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'papel', t.papel, 'igualAlDeHoy', t.comparable = empleo.texto_comparable(p_hoy),
        'puesto', t.contenido ->> 'puesto', 'tareas', t.contenido ->> 'tareas',
        'oficio', t.contenido ->> 'oficio', 'pideExperiencia', t.contenido -> 'pideExperiencia',
        'opciones', (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
            'orden', o -> 'orden', 'sueldo', o ->> 'sueldo', 'moneda', o ->> 'moneda', 'unidad', o ->> 'unidad',
            'horasPorSemana', o -> 'horasPorSemana', 'diasPorSemana', o -> 'diasPorSemana',
            'personas', o -> 'personas') order by (o ->> 'orden')::integer), '[]'::jsonb)
          from pg_catalog.jsonb_array_elements(t.contenido -> 'opciones') o))
        order by (t.papel = 'publicada') desc, t.numero desc), '[]'::jsonb)
      from textos t
  $$;
comment on function empleo.textos_del_caso(uuid, uuid, uuid, jsonb) is 'Los textos del aviso que tocaron los reportes de un caso (RF-TAL-17), tal como salieron: primero los publicados, del más nuevo al más viejo, y después el que aceptó quien postuló y reportó, si es otro. De cada uno, su papel, si es igual al de hoy (p_hoy, como lo arma empleo.leer_caso), el puesto, las tareas, el oficio, si pide experiencia y las opciones, sin sus ids. Nunca el local, el distrito, quién reportó, cuántos ni cuándo. Pide el negocio firmado. La llama solo empleo.leer_caso.';

create function empleo.aviso_hoy(p_negocio uuid, p_aviso uuid) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select case
        when a.situacion = 'rechazado' and empleo.retirada_por_el_equipo(p_negocio, p_aviso, p.numero_de_version) then 'retirado'
        when a.situacion = 'rechazado' then 'no_aprobado'
        when a.situacion = 'en_revision' then 'esperando_al_equipo'
        when a.situacion = 'borrador' or (a.situacion = 'cerrado' and p.corregir_hasta > pg_catalog.now()) then 'corrigiendose'
        when a.situacion = 'cerrado' then 'cerrado'
        when p.vence_en <= pg_catalog.now() then 'vencido'
        when a.situacion = 'pausado' then 'pausado'
        when a.situacion = 'publicado' then 'a_la_vista'
      end
      from empleo.aviso a join empleo.aviso_publicado p on p.id = a.id
     where a.tenant_id = p_negocio and a.id = p_aviso
  $$;
comment on function empleo.aviso_hoy(uuid, uuid) is 'Cómo está hoy un aviso que ya salió al público, en una palabra para el equipo (RF-TAL-17): a_la_vista, pausado, vencido, cerrado, corrigiendose (lo cerró para corregirlo, o ya lo está cambiando), esperando_al_equipo, no_aprobado o retirado (lo retiró el equipo y no ha vuelto). Pide el negocio firmado. La llama solo empleo.leer_caso.';

revoke all on function empleo.texto_comparable(jsonb), empleo.textos_del_caso(uuid, uuid, uuid, jsonb), empleo.aviso_hoy(uuid, uuid) from public;
grant execute on function empleo.texto_comparable(jsonb), empleo.textos_del_caso(uuid, uuid, uuid, jsonb), empleo.aviso_hoy(uuid, uuid) to coddvisor_puertas_empleo;

-- reemplaza: empleo.leer_caso (20270201180000_el_primer_aviso_con_su_ficha.sql). Misma firma, dueño y permisos. Un caso de reporte trae además cómo está el aviso hoy (avisoHoy) y los textos que se reportaron (textos); en otro caso van vacíos. Lo demás es igual, también la frase y la huella de la ficha.
CREATE OR REPLACE FUNCTION empleo.leer_caso(p_revision uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_resultado jsonb;
  v_cancelaciones jsonb;
  v_reportes jsonb;
  v_direccion jsonb;
  v_empresa jsonb;
  v_dias integer;
  v_desde timestamptz;
  v_frase text;
  v_huella_de_la_ficha text;
begin
  select * into v_caso from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'caso');
  perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
  -- Las cancelaciones que lo trajeron: desde la revisión de cancelaciones
  -- anterior (o los días de la política vigente al entrar) hasta que se
  -- resolvió (o hasta hoy). Solo las fechas: ni la persona ni la entrevista.
  if v_caso.motivo_de_entrada = 'cancelaciones' then
    v_dias := empleo.politica_vigente((select a.pais_codigo from empleo.aviso_publicado a where a.id = v_caso.aviso_id),
      'talento.dias_de_cancelaciones', (v_caso.creado_en at time zone 'UTC')::date);
    select greatest(v_caso.creado_en - pg_catalog.make_interval(days => v_dias),
                    coalesce(max(r.resuelto_en), '-infinity'::timestamptz))
      into v_desde
      from control.revision_del_equipo r
      where r.negocio_id = v_caso.negocio_id and r.motivo_de_entrada = 'cancelaciones' and r.situacion <> 'pendiente'
        and r.estado = 'activo' and r.id <> v_caso.id and r.resuelto_en <= v_caso.creado_en;
    select pg_catalog.jsonb_build_object('veces', count(*),
             'fechas', coalesce(pg_catalog.jsonb_agg(x.cancelada_en order by x.cancelada_en), '[]'::jsonb))
      into v_cancelaciones
      from control.cancelacion_del_negocio x
      where x.negocio_id = v_caso.negocio_id and x.cancelada_en >= v_desde
        and x.cancelada_en <= coalesce(v_caso.resuelto_en, pg_catalog.now());
  end if;
  -- Los reportes: cuántos por motivo y cuándo. Nunca quién ni de dónde.
  if v_caso.motivo_de_entrada = 'reporte' then
    v_reportes := empleo.reportes_del_caso(v_caso.id);
  end if;
  -- El primer aviso de una persona jurídica: la dirección de su local y si la
  -- última marca del equipo sigue valiendo, para verificarla (RF-TAL-14). A una
  -- persona natural, o sin una consulta válida del RUC, nunca.
  if v_caso.motivo_de_entrada = 'primer_aviso' and empleo.es_persona_juridica(v_caso.negocio_id) then
    select pg_catalog.jsonb_build_object(
        'negocio', v_caso.negocio_id, 'local', l.id, 'nombre', l.nombre, 'direccion', l.direccion,
        'huella', empleo.huella_de_la_direccion(l.direccion, l.distrito, l.division_territorial),
        'verificada', empleo.motivo_sin_en_local(v_caso.negocio_id, l.id) is null,
        'verificadaEn', case when empleo.motivo_sin_en_local(v_caso.negocio_id, l.id) is null then
          (select d.verificada_en from control.direccion_verificada d
            where d.negocio_id = v_caso.negocio_id and d.establecimiento_id = l.id and d.estado = 'activo'
            order by d.verificada_en desc, d.id desc limit 1) end)
      into v_direccion
      from empleo.aviso a
      join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
      where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  end if;
  -- El primer aviso de una empresa: su RUC y su razón social, para compararlos
  -- con el nombre que escribió (RF-TAL-06). De una persona natural, nunca: su
  -- RUC lleva su documento. Vale también con el RUC de baja.
  if v_caso.motivo_de_entrada = 'primer_aviso' and empleo.es_negocio_de_empresa(v_caso.negocio_id) then
    select pg_catalog.jsonb_build_object('identificadorTributario', e.identificador_tributario,
        'razonSocial', e.razon_social, 'miradaEn', e.razon_social_mirada_en)
      into v_empresa
      from empleo.aviso a
      join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
      join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
      where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  end if;
  -- El primer aviso se aprueba con el nombre y la frase que se leyeron. La huella va antes de leerlos: si el
  -- negocio guarda en medio, no calza y se vuelve a leer. Al revés, se aprobaría lo que
  -- nadie leyó.
  if v_caso.motivo_de_entrada = 'primer_aviso' then
    v_huella_de_la_ficha := empleo.huella_de_la_ficha(v_caso.negocio_id);
  end if;
  -- El primer aviso y el que vuelve, y uno reportado: la frase que se ve, o que se
  -- va a ver, en el aviso (RF-TAL-54). De una persona natural no hay.
  if v_caso.motivo_de_entrada <> 'cancelaciones' and not empleo.es_negocio_de_persona(v_caso.negocio_id) then
    select f.frase into v_frase from empleo.ficha_del_negocio f where f.tenant_id = v_caso.negocio_id;
  end if;
  -- Lo que el equipo necesita para decidir: el aviso, sus opciones, el nombre
  -- del negocio y el distrito. Nunca postulaciones.
  select pg_catalog.jsonb_build_object(
      'id', v_caso.id, 'situacion', v_caso.situacion, 'motivoDeEntrada', v_caso.motivo_de_entrada,
      'motivo', v_caso.motivo_codigo, 'entroEn', v_caso.creado_en,
      'negocio', t.nombre, 'distrito', coalesce(l.distrito, l.division_territorial),
      'puesto', a.puesto, 'tareas', a.tareas, 'oficio', a.oficio_codigo, 'pideExperiencia', a.requiere_experiencia,
      'opciones', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'orden', o.orden, 'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'diasPorSemana', o.dias_por_semana,
          'personas', o.personas) order by o.orden)
        from empleo.aviso_opcion o
        where o.tenant_id = v_caso.negocio_id and o.aviso_id = a.id and o.estado = 'activo'), '[]'::jsonb),
      'cancelaciones', v_cancelaciones,
      'reportes', v_reportes,
      'direccionDelLocal', v_direccion,
      'empresa', v_empresa,
      'frase', v_frase,
      'huellaDeLaFicha', v_huella_de_la_ficha,
      'avisoHoy', null, 'textos', null)
    into v_resultado
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join nucleo.tenant t on t.id = a.tenant_id
    where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  -- Un reporte: cómo está el aviso hoy y los textos que se reportaron, al lado
  -- del de hoy, que el negocio pudo cambiar después (R34).
  if v_caso.motivo_de_entrada = 'reporte' then
    v_resultado := v_resultado || pg_catalog.jsonb_build_object(
      'avisoHoy', empleo.aviso_hoy(v_caso.negocio_id, v_caso.aviso_id),
      'textos', empleo.textos_del_caso(v_caso.negocio_id, v_caso.aviso_id, v_caso.id, v_resultado));
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_resultado;
end
$function$;
comment on function empleo.leer_caso(uuid) is 'Un caso de la cola del equipo: el aviso, sus opciones, el nombre del negocio y el distrito, nunca postulaciones; un caso de cancelaciones dice además cuántas fueron y cuándo, sin la persona ni la entrevista; uno de reporte, cuántos reportes hubo por motivo, el primero, el último y los de más, nunca quién reportó ni de dónde. Uno de reporte trae también cómo está el aviso hoy (avisoHoy, empleo.aviso_hoy) y los textos que se reportaron, tal como salieron (textos, empleo.textos_del_caso): el puesto, las tareas y las opciones del caso son los de hoy (R34). El caso del primer aviso de una persona jurídica trae la dirección de su local, su huella (la que pide verificar_direccion_del_local) y si la última marca del equipo sigue valiendo (direccionDelLocal); a una persona natural, nunca. El caso del primer aviso de una empresa trae además su identificador, su razón social y cuándo se miró (empresa); el de una persona natural, nunca. Salvo en uno de cancelaciones, trae la frase del negocio (RF-TAL-54); y el del primer aviso, si el negocio ya guardó su ficha, la huella del nombre y la frase que se leen, que pide empleo.resolver_revision. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.';
