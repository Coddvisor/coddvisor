-- reemplaza: empleo.anotar_reporte guarda el op_id de lo que solo se contó con una cuenta y lo reconoce al repetirse; el disparador de esa tabla lo cuida.
--
-- RF-TAL-17 y RF-TAL-16. Pasado el tope del aviso en el día, un reporte solo se
-- cuenta. Si vino de una cuenta, deja además una fila en
-- control.reporte_contado_de_cuenta, para el tope de la cuenta, pero sin su
-- op_id. El mismo pedido repetido sumaba otro, y repetido después de olvidar a
-- una integrante volvía a anotar su cuenta: ahí, o en control.reporte_de_aviso
-- si el tope ya se había liberado.
--
-- La fila ya existía: guardar en ella el op_id no suma ninguna. Lo que se decidió
-- en D3 (que una avalancha no llene la base) sigue igual para quien reporta sin
-- cuenta: no deja fila, y repetirlo suma otra vez.
--
-- Sigue sin decir qué aviso ni qué motivo fue. Por eso el mismo op_id de la misma
-- cuenta responde recibido sin comparar lo demás: si llegara con otro aviso o
-- con otro motivo, no se anotaría. La web nunca reusa el número así.
--
-- Las filas de antes quedan sin op_id: repetir uno de esos pedidos todavía entra
-- como nuevo. Es solo lo que esté en camino el día que se aplica.
-- El índice se crea aquí mismo porque la tabla es chica: solo guarda lo que una
-- cuenta reportó pasado el tope de un aviso.
--
-- Errores propios: ninguno nuevo (22004, 22023, CV002, CV043, CV051 y CV082).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table control.reporte_contado_de_cuenta add column op_id uuid;
comment on column control.reporte_contado_de_cuenta.op_id is
  'El número de la operación, que manda el cliente, para no contar otra vez el mismo pedido. No se vacía con la cuenta: repetido después de vaciarla (al olvidar a la persona, o a los dos días) es CV051 (RF-TAL-16). Vacío en lo anotado antes de 20270116130000.';
create unique index reporte_contado_de_un_pedido on control.reporte_contado_de_cuenta (op_id) where op_id is not null;
comment on table control.reporte_contado_de_cuenta is
  'Cada reporte con cuenta que llegó pasado el tope del aviso (RF-TAL-17): solo se contó en control.reportes_del_dia, y aquí queda su cuenta y su hora para que cuente en el tope de la cuenta (talento.reportes_por_cuenta_al_dia), y su op_id para no contarlo otra vez si se repite. Sin el aviso, sin el motivo y nunca la IP. Solo se anexa; lo único que cambia es la cuenta, que se vacía al olvidar a la persona o cuando ya pasó el día que cuenta.';

create or replace function empleo.reporte_contado_solo_vacia_la_cuenta() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if new.cuenta_id is null and old.cuenta_id is not null
     and (new.id, new.op_id, new.reportado_en, new.estado)
         is not distinct from (old.id, old.op_id, old.reportado_en, old.estado) then
    return new;
  end if;
  raise exception 'Un reporte contado solo se anexa: lo único que cambia es su cuenta, que se vacía' using errcode = 'CV002';
end
$$;

create or replace function empleo.anotar_reporte(p_op_id uuid, p_aviso uuid, p_motivo text, p_cuenta uuid, p_origen text, p_solo_visible boolean)
  returns text
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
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
  -- El caso se escribe sin cuenta: nunca dice quién reportó.
  perform nucleo.firmar_contexto(null, null);

  -- El caso: el pendiente del aviso; si no, el último resuelto mientras siga
  -- valiendo (desestimado hace menos de talento.dias_tras_desestimar días y
  -- sin un motivo más grave que los suyos, o retirado, y con la misma versión
  -- del aviso); si no, uno nuevo.
  select * into v_caso from control.revision_del_equipo r
    where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
      and r.situacion = 'pendiente' and r.estado = 'activo';
  if not found then
    select * into v_caso from control.revision_del_equipo r
      where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
        and r.situacion in ('desestimada', 'retirada_por_el_equipo') and r.estado = 'activo'
      order by r.resuelto_en desc, r.id desc limit 1;
    if found then
      select max(r.numero_de_version) into v_version_del_caso from control.reporte_de_aviso r where r.revision_id = v_caso.id;
      v_dias := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.dias_tras_desestimar');
      if v_version_del_caso is distinct from v_publicado.numero_de_version
         or (v_caso.situacion = 'desestimada'
             and (v_caso.resuelto_en <= pg_catalog.now() - pg_catalog.make_interval(days => v_dias)
                  or v_gravedad > v_caso.gravedad)) then
        v_caso := null;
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
  perform nucleo.firmar_contexto(v_tenant_previo, v_cuenta_previa);
  -- Nunca dice si se sumó a un caso ni a cuál.
  return 'recibido';
end
$$;
comment on function empleo.anotar_reporte(uuid, uuid, text, uuid, text, boolean) is
  'Anota un reporte (RF-TAL-17) con el motivo de la lista (22023 si no), el op_id trabado (lo mismo: recibido sin sumar; otros datos, o de lo que solo se contó y ya se vació: CV051; de lo que solo se contó con la misma cuenta, recibido sin comparar los datos, que no se guardan), el aviso a la vista (o, desde una postulación, aunque ya no lo esté; si no, CV043), el tope de la cuenta en el día del local del aviso, desde su medianoche, también con lo que solo se contó (CV082 con la próxima medianoche del local, cuando se libera), y el candado del negocio. Se suma al caso pendiente del aviso, o al último resuelto si sigue valiendo (D4; un motivo más grave que los del caso desestimado abre uno nuevo), o abre uno, y sube la gravedad del caso; pasado el tope del aviso en el día del local solo se cuenta por motivo (el primero de un caso nuevo siempre se guarda), y si vino de una cuenta deja su cuenta, su op_id y su hora en control.reporte_contado_de_cuenta (sin cuenta no deja fila: repetirlo suma otra vez, D3). Escribe el caso sin cuenta. Nunca la IP. La llaman solo empleo.reportar_aviso y empleo.reportar_desde_postulacion.';
comment on function empleo.reportar_aviso(uuid, uuid, text) is
  'Cualquiera, con su cuenta abierta por el portero o sin ninguna, reporta un aviso a la vista y sin vencer (CV043 si no) con un motivo de empleo.motivo_de_reporte (22023 si no). Con cuenta, toma su candado y cuenta su tope del día (CV082). Responde recibido sin decir si se sumó a un caso. El mismo op_id con lo mismo responde lo mismo; con otros datos, CV051. De lo que solo se contó no se guardan los datos: con la misma cuenta responde recibido sin compararlos ni sumar otro, y sin cuenta suma otra vez. Nunca guarda la IP (RF-TAL-17).';
comment on table control.reportes_del_dia is
  'Los reportes de un aviso que llegaron pasado el tope del día (talento.reportes_por_aviso_al_dia, decisión D3): solo se cuentan por motivo, sin cuenta y sin fila propia, para que una avalancha no llene la base. Su motivo sigue subiendo la gravedad del caso. El equipo ve cuántos fueron. Si vino sin cuenta, su op_id no se guarda y repetirlo suma otra vez; con cuenta, queda en control.reporte_contado_de_cuenta y no suma otro (RF-TAL-17).';
