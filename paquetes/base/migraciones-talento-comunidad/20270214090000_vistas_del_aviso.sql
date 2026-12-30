-- R54 de Talento, T1 a T3 (RF-TAL-61, RF-TAL-24, RF-TAL-18). Plan:
-- arquitectura/talento/rondas/r54-contratados-y-cifras, decisiones 3, 4 y 7.
--
-- Cuántas veces se abrió cada aviso, solo para su negocio y sin decir quién miró:
--
-- 1. control.vistas_del_aviso: una fila por aviso, sin historia. No guarda la
--    cuenta, el equipo, el origen ni la hora, y no se junta con
--    control.visita_por_hora: el aviso con la hora y el equipo señalaría a alguien.
-- 2. empleo.anotar_vista_del_aviso: la llama la ruta pública, sin cuenta.
-- 3. empleo.vistas_de_avisos: la lee el negocio, contada hasta ayer y redondeada
--    hacia abajo. El número exacto no sale por ninguna puerta.
-- 4. De a cuántas se dicen (una política con fecha) y qué plan las trae (un derecho).
--
-- Errores propios: ninguno nuevo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table control.vistas_del_aviso (
  aviso_publicado_id uuid not null,
  fecha_local date not null,
  vistas_del_dia integer not null constraint vistas_del_aviso_del_dia_validas check (vistas_del_dia >= 0),
  vistas_de_antes integer not null constraint vistas_del_aviso_de_antes_validas check (vistas_de_antes >= 0),
  cuenta_desde date,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint vistas_del_aviso_pkey primary key (aviso_publicado_id),
  constraint vistas_del_aviso_aviso_fkey foreign key (aviso_publicado_id) references empleo.aviso_publicado (id) on delete restrict,
  constraint vistas_del_aviso_sin_quien check (creado_por is null and actualizado_por is null)
);
comment on table control.vistas_del_aviso is 'Cuántas veces se abrió cada aviso (RF-TAL-61, R54): una fila por aviso, que solo suma. No guarda quién miró, desde dónde, con qué equipo ni a qué hora. La escribe empleo.anotar_vista_del_aviso y la lee empleo.vistas_de_avisos, que nunca entrega el número exacto ni lo de hoy. El equipo de Coddvisor no la lee (RF-TAL-24).';
comment on column control.vistas_del_aviso.aviso_publicado_id is 'El aviso.';
comment on column control.vistas_del_aviso.fecha_local is 'El último día en que se abrió, en la zona del país del aviso. En un aviso sembrado, el día en que se empezó a contar.';
comment on column control.vistas_del_aviso.vistas_del_dia is 'Cuántas veces se abrió ese día. Al negocio se le dicen desde el día siguiente.';
comment on column control.vistas_del_aviso.vistas_de_antes is 'Cuántas veces se abrió antes de ese día, en total.';
comment on column control.vistas_del_aviso.cuenta_desde is 'Desde qué día se cuenta, si el aviso ya estaba publicado cuando se empezó a contar. Vacío: se cuenta desde que se publicó.';
comment on column control.vistas_del_aviso.creado_en is 'El día en que entró la fila, sin la hora. Lo pone la base.';
comment on column control.vistas_del_aviso.creado_por is 'Siempre vacío: se cuenta sin cuenta, y una regla lo exige. Lo pone la base.';
comment on column control.vistas_del_aviso.actualizado_en is 'El día en que se sumó la última, sin la hora. Lo pone la base.';
comment on column control.vistas_del_aviso.actualizado_por is 'Siempre vacío: se cuenta sin cuenta, y una regla lo exige. Lo pone la base.';
comment on column control.vistas_del_aviso.version is 'Sube en cada vista sumada. La pone la base.';
select nucleo.preparar_tabla('control.vistas_del_aviso', 'control');
select nucleo.prohibir_borrado('control.vistas_del_aviso');

-- Los sellos (BD-09) solo dicen el día: con pocas vistas, la hora del sello sería
-- la de una persona, y se cruzaría con los registros del servidor.
create function empleo.sellar_vista_del_aviso() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.date_trunc('day', pg_catalog.now(), 'UTC');
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.version := old.version + 1;
  end if;
  new.creado_por := null;
  new.actualizado_en := pg_catalog.date_trunc('day', pg_catalog.now(), 'UTC');
  new.actualizado_por := null;
  return new;
end
$$;
comment on function empleo.sellar_vista_del_aviso() is 'Los sellos de control.vistas_del_aviso (BD-09), sin la hora ni quién: el instante de una vista no se guarda (RF-TAL-61).';
create trigger sello before insert or update on control.vistas_del_aviso
  for each row execute function empleo.sellar_vista_del_aviso();
alter table control.vistas_del_aviso enable always trigger sello;

grant select (aviso_publicado_id, fecha_local, vistas_del_dia, vistas_de_antes, cuenta_desde, estado),
  insert (aviso_publicado_id, fecha_local, vistas_del_dia, vistas_de_antes),
  update (fecha_local, vistas_del_dia, vistas_de_antes)
  on control.vistas_del_aviso to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- De a cuántas se dicen, y qué plan las trae
-- ---------------------------------------------------------------------------
alter table empleo.politica
  add constraint politica_vistas_de_a_desde_dos
    check (clave <> 'talento.vistas_de_a' or valor >= 2);
comment on constraint politica_vistas_de_a_desde_dos on empleo.politica is 'De a una sería el número exacto, y una persona más se notaría (RF-TAL-61).';
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje, talento.letras_maximas_del_mensaje, talento.dias_por_vencer, talento.oficios_del_perfil, talento.trabajos_anteriores_del_perfil, talento.distritos_del_perfil, talento.dias_de_empezar_ya, talento.letras_de_la_frase, talento.letras_del_nombre_del_negocio, talento.dias_de_cambios_de_la_ficha, talento.dias_de_entrevistas_en_inicio o talento.vistas_de_a.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, para decir que un aviso está por vencer, desde hoy para contar las entrevistas en Inicio, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día, o cuántos mensajes a Coddvisor en un día, cuántos días se guardan y cuántas letras llevan (RF-TAL-47), o cuántas letras llevan el nombre y la frase de un negocio y cuántos días se guarda el texto de un cambio resuelto (RF-TAL-54), o de a cuántas se dicen las vistas de un aviso (RF-TAL-61).';
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.vistas_de_a', '2026-12-01', 10,
   'RF-TAL-61 y decisión 4 del plan de R54 de Talento, aprobado por FA el 29-dic-2026');

-- Mientras un plan no se pueda contratar, los tres las traen (FA, 29-dic-2026).
-- Al ponerlos a la venta, una migración deja en 0 el que no.
insert into configuracion.derecho (plan_codigo, clave, valor) values
  ('gratis', 'talento.cifras_del_aviso', 1),
  ('contrata_seguido', 'talento.cifras_del_aviso', 1),
  ('varias_sedes', 'talento.cifras_del_aviso', 1);

-- ---------------------------------------------------------------------------
-- El día del país de un aviso
-- ---------------------------------------------------------------------------
create function empleo.hoy_en_el_pais(p_pais_codigo text) returns date
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    -- La zona que rige en la fecha del país (03, «la fecha del hecho»), como en
    -- empleo.anotar_visita: la de la fecha UTC da el día del país, y con ese día se lee la que rige.
    select (pg_catalog.now() at time zone (nucleo.parametro_vigente(p_pais_codigo, 'pais.zona_horaria',
      (pg_catalog.now() at time zone (nucleo.parametro_vigente(p_pais_codigo, 'pais.zona_horaria',
        (pg_catalog.now() at time zone 'UTC')::date)).valor)::date)).valor)::date
  $$;
comment on function empleo.hoy_en_el_pais(text) is 'El día de hoy en la zona del país (pais.zona_horaria; sin ella, CV040). Con él se cuentan las vistas de un aviso (RF-TAL-61). La aplicación no la ejecuta.';
revoke execute on function empleo.hoy_en_el_pais(text) from public;
grant execute on function empleo.hoy_en_el_pais(text) to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- Anotar una vista
-- ---------------------------------------------------------------------------
create function empleo.anotar_vista_del_aviso(p_aviso uuid, p_navegador text)
  returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  set lock_timeout = '200ms'
  as $$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_pais text;
  v_hoy date;
begin
  -- Un robot, o un pedido que no dice su navegador, no se cuenta: la misma lista de empleo.anotar_visita.
  if p_navegador is null or pg_catalog.btrim(p_navegador) = '' or exists (
       select 1 from empleo.patron_de_robot p
        where p.estado = 'activo' and p.vigente_desde <= v_ahora
          and (p.vigente_hasta is null or v_ahora < p.vigente_hasta)
          and pg_catalog.strpos(pg_catalog.lower(p_navegador), p.texto) > 0) then
    return false;
  end if;
  -- Solo lo que cualquiera puede abrir hoy.
  select a.pais_codigo into v_pais from empleo.aviso_publicado a
    where a.id = p_aviso and a.situacion = 'visible' and a.estado = 'activo' and a.vence_en > v_ahora;
  if not found then
    return false;
  end if;
  v_hoy := empleo.hoy_en_el_pais(v_pais);
  insert into control.vistas_del_aviso as v (aviso_publicado_id, fecha_local, vistas_del_dia, vistas_de_antes)
    values (p_aviso, v_hoy, 1, 0)
    on conflict (aviso_publicado_id) do update set
      -- Dos vistas alrededor de la medianoche pueden llegar en desorden: el día nunca vuelve atrás.
      fecha_local = greatest(v.fecha_local, excluded.fecha_local),
      vistas_de_antes = v.vistas_de_antes + case when excluded.fecha_local > v.fecha_local then v.vistas_del_dia else 0 end,
      vistas_del_dia = case when excluded.fecha_local > v.fecha_local then 1 else v.vistas_del_dia + 1 end;
  return true;
end
$$;
comment on function empleo.anotar_vista_del_aviso(uuid, text) is 'Suma una vista a un aviso en control.vistas_del_aviso, en el día de su país, y devuelve si contó (RF-TAL-61). No cuenta un robot (empleo.patron_de_robot), un pedido sin navegador, ni un aviso que no existe o que nadie puede abrir hoy: devuelve falso. No recibe ni guarda quién miró, de dónde llegó, con qué equipo ni a qué hora. Espera un candado a lo sumo 200 ms: una vista que no se pudo anotar se pierde. La llama la ruta pública de vistas, sin cuenta.';
select nucleo.preparar_puerta('empleo.anotar_vista_del_aviso(uuid, text)');
grant execute on function empleo.anotar_vista_del_aviso(uuid, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Leerlas: hasta ayer y redondeadas
-- ---------------------------------------------------------------------------
create function empleo.vistas_de_avisos(p_avisos uuid[])
  returns table (aviso_id uuid, vistas_desde integer, menos_de integer, cuenta_desde date)
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pedidos uuid[];
  v_locales uuid[];
begin
  perform empleo.revisar_contexto();
  v_pedidos := array(select distinct x from pg_catalog.unnest(p_avisos) x where x is not null);
  if pg_catalog.cardinality(v_pedidos) > 200 then
    raise exception 'Se cuentan hasta 200 avisos por vez' using errcode = '22023';
  end if;
  -- Un plan que no las trae no recibe ninguna fila.
  if configuracion.derecho_del_negocio('talento.cifras_del_aviso') = 0 then
    return;
  end if;
  -- El permiso se pregunta una vez por local. Las vistas no son de una persona: las lee también quien solo publica.
  v_locales := array(
    select l.id from (select distinct a.establecimiento_id as id from empleo.aviso a
                      where a.tenant_id = v_tenant and a.id = any (v_pedidos) and a.estado = 'activo') l
    where identidad.tiene_permiso('talento.publicar_avisos', l.id)
       or identidad.tiene_permiso('talento.revisar_postulantes', l.id));
  return query
    with paises as materialized (
      select x.pais_codigo, empleo.hoy_en_el_pais(x.pais_codigo) as hoy,
             empleo.politica_de_hoy(x.pais_codigo, 'talento.vistas_de_a') as de_a
      from (select distinct p.pais_codigo from empleo.aviso_publicado p where p.id = any (v_pedidos)) x
    )
    select a.id,
           case when n.vistas >= c.de_a then n.vistas / c.de_a * c.de_a end,
           case when n.vistas < c.de_a then c.de_a end,
           v.cuenta_desde
    from empleo.aviso a
    join empleo.aviso_publicado p on p.id = a.id
    join paises c on c.pais_codigo = p.pais_codigo
    left join control.vistas_del_aviso v on v.aviso_publicado_id = a.id and v.estado = 'activo'
    cross join lateral (select coalesce(v.vistas_de_antes, 0)
                               + case when v.fecha_local < c.hoy then v.vistas_del_dia else 0 end as vistas) n
    where a.tenant_id = v_tenant and a.id = any (v_pedidos) and a.estado = 'activo'
      and a.establecimiento_id = any (v_locales);
end
$$;
comment on function empleo.vistas_de_avisos(uuid[]) is 'Cuántas veces se abrió cada aviso pedido del negocio abierto que alguna vez se publicó, para quien publica o revisa postulantes en su local (RF-TAL-61, RF-TAL-18), si su plan trae talento.cifras_del_aviso. Cuenta hasta ayer, en el día del país, y redondea hacia abajo de a talento.vistas_de_a: vistas_desde es «20 o más», y si son menos que eso va vacía y menos_de dice de cuántas. Nunca entrega el número exacto ni lo de hoy, para que no digan quién miró. cuenta_desde, solo si el aviso ya estaba publicado cuando se empezó a contar. Un aviso ajeno, sin permiso o sin publicar no trae fila y no da error. Hasta 200 avisos distintos por vez (22023). No gasta lecturas.';
select nucleo.preparar_puerta('empleo.vistas_de_avisos(uuid[])');
grant execute on function empleo.vistas_de_avisos(uuid[]) to coddvisor_app;

-- Los avisos que ya estaban publicados dicen desde qué día se cuentan.
insert into control.vistas_del_aviso (aviso_publicado_id, fecha_local, vistas_del_dia, vistas_de_antes, cuenta_desde)
  select a.id, p.hoy, 0, 0, p.hoy
    from empleo.aviso_publicado a
    join (select x.pais_codigo, empleo.hoy_en_el_pais(x.pais_codigo) as hoy
            from (select distinct pais_codigo from empleo.aviso_publicado) x) p using (pais_codigo);
