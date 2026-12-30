-- El equipo lee y resuelve el nombre o la frase nuevos de un negocio (RF-TAL-54,
-- RF-TAL-06, RF-TAL-25; R46 de Talento, T9).
--
-- Se aprueba solo lo que se leyó: el cambio lleva su versión, y si el negocio lo
-- reemplazó mientras tanto hay que volver a leerlo (plan de R46, decisión 4).
-- Error propio: CV401, lo que se leyó ya cambió. Usa CV043, CV052, CV054 y 22023.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

lock table control.lectura_del_equipo in access exclusive mode;

-- ---------------------------------------------------------------------------
-- Lo anotado por el equipo nombra el cambio (RF-TAL-25)
-- ---------------------------------------------------------------------------
alter table control.lectura_del_equipo add column cambio_de_ficha_id uuid;
comment on column control.lectura_del_equipo.cambio_de_ficha_id is 'El cambio de nombre o de frase de un negocio que leyó o resolvió (RF-TAL-54). Vacío en lo demás.';
comment on column control.lectura_del_equipo.puerta is 'Por qué puerta: cola (la lista), caso (un aviso con su negocio), negocios (la lista de negocios del panel), decision (resolvió el caso), mensaje (leyó un mensaje a Coddvisor), mensaje_respondido (lo marcó), ficha (leyó el nombre o la frase nuevos de un negocio) o ficha_resuelta (los resolvió).';
-- contraer: la lista de puertas suma dos. Lo ya anotado cumple la nueva.
alter table control.lectura_del_equipo drop constraint lectura_del_equipo_puerta_valida;
alter table control.lectura_del_equipo add constraint lectura_del_equipo_puerta_valida
  check (puerta in ('cola', 'caso', 'negocios', 'decision', 'mensaje', 'mensaje_respondido', 'ficha', 'ficha_resuelta'));
alter table control.lectura_del_equipo add constraint lectura_del_equipo_ficha_con_id
  check ((puerta in ('ficha', 'ficha_resuelta')) = (cambio_de_ficha_id is not null));
alter table control.lectura_del_equipo add constraint lectura_del_equipo_ficha_fkey
  foreign key (cambio_de_ficha_id) references control.cambio_de_ficha (id) on delete restrict;
-- Un cambio se resuelve una sola vez.
create unique index lectura_del_equipo_ficha_resuelta_unica on control.lectura_del_equipo (cambio_de_ficha_id) where puerta = 'ficha_resuelta';
create index lectura_del_equipo_ficha on control.lectura_del_equipo (cambio_de_ficha_id) where cambio_de_ficha_id is not null;
grant select (cambio_de_ficha_id) on control.lectura_del_equipo to coddvisor_puertas_empleo;

-- reemplaza: empleo.lectura_solo_vacia_la_cuenta(). Mismo cuerpo; el cambio anotado tampoco se mueve al vaciar la cuenta.
CREATE OR REPLACE FUNCTION empleo.lectura_solo_vacia_la_cuenta()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.cuenta_id is null then
      raise exception 'Lo anotado por el equipo dice quién' using errcode = '23502';
    end if;
    return new;
  end if;
  if new.cuenta_id is null and old.cuenta_id is not null
     and (new.id, new.revision_id, new.mensaje_id, new.cambio_de_ficha_id, new.puerta, new.creado_en, new.estado)
         is not distinct from (old.id, old.revision_id, old.mensaje_id, old.cambio_de_ficha_id, old.puerta, old.creado_en, old.estado)
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(
           years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado')) then
    return new;
  end if;
  raise exception 'Lo anotado por el equipo solo se anexa: lo único que cambia es su cuenta, que se vacía pasados los años de la política' using errcode = 'CV002';
end
$function$;

-- reemplaza: empleo.lo_anotado(text, integer). Mismo cuerpo; cada fila dice también su cambio de ficha.
CREATE OR REPLACE FUNCTION empleo.lo_anotado(p_cursor text, p_limite integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_limite integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  v_despues uuid;
  v_filas jsonb;
  v_ultimo uuid;
  v_hay_mas boolean;
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('quienes') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que administra en Talento, ve lo anotado' using errcode = 'CV052';
  end if;
  -- El cursor se revisa después del rol: a quien no ve, no se le dice nada más.
  if p_cursor is not null then
    if p_cursor !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_despues := p_cursor::uuid;
  end if;
  -- La página se corta con la clave antes de buscar los nombres.
  with pagina as (
    select l.id, l.cuenta_id, l.puerta, l.revision_id, l.mensaje_id, l.cambio_de_ficha_id, l.creado_en
      from control.lectura_del_equipo l
     where v_despues is null or l.id < v_despues
     order by l.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', e.id, 'cuentaId', e.cuenta_id, 'nombre', n.nombre, 'puerta', e.puerta,
           'revisionId', e.revision_id, 'mensajeId', e.mensaje_id, 'cambioDeFichaId', e.cambio_de_ficha_id, 'cuando', e.creado_en) order by e.id desc), '[]'::jsonb),
         (select x.id from estas x order by x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas e
    left join identidad.nombres_del_equipo((select pg_catalog.array_agg(distinct x.cuenta_id) from estas x)) n
      on n.cuenta_id = e.cuenta_id;
  return pg_catalog.jsonb_build_object('filas', v_filas,
    'cursor', case when v_hay_mas then v_ultimo end);
end
$function$;
comment on function empleo.lo_anotado(text, integer) is 'Lo que leyó y decidió el equipo de Talento, de lo más nuevo a lo más viejo (RF-TAL-25): cada lectura o decisión con su puerta (cola, caso, negocios, decision, mensaje, mensaje_respondido, ficha o ficha_resuelta), su caso, su mensaje o su cambio de ficha si lo tiene, cuándo, y quién con su nombre mientras la fila guarde su cuenta (talento.anios_con_nombre_en_lo_anotado). Hasta 100 por página (50 si no se dice), con el id de la última como cursor de la siguiente, o vacío al final; un cursor ajeno, 22023. Una anotación que confirma mientras se recorre sale al volver a la primera página. Solo una persona del equipo abierta en Talento cuyo rol ve la parte «quienes» (CV052). No anota nada.';

-- ---------------------------------------------------------------------------
-- La cola, leer y resolver
-- ---------------------------------------------------------------------------
create function empleo.cambios_de_ficha_del_equipo(p_limite integer)
  returns table (cambio_id uuid, cambia_nombre boolean, cambia_frase boolean, entro_en timestamptz)
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  perform empleo.revisar_equipo();
  return query
    select c.id, c.nombre is not null, c.frase is not null, c.creado_en from control.cambio_de_ficha c
     where c.situacion = 'pendiente'
     order by c.creado_en, c.id
     limit least(greatest(coalesce(p_limite, 50), 1), 100);
end
$$;
comment on function empleo.cambios_de_ficha_del_equipo(integer) is 'Los cambios de nombre o de frase que esperan al equipo, el más antiguo primero, hasta 100 (50 si no se dice): si cambia el nombre, la frase o los dos, y desde cuándo. No dice de qué negocio ni qué escribió, así que no anota; para eso está empleo.leer_cambio_de_ficha. Solo el equipo que revisa la cola (CV052).';
select nucleo.preparar_puerta('empleo.cambios_de_ficha_del_equipo(integer)');
grant execute on function empleo.cambios_de_ficha_del_equipo(integer) to coddvisor_app;

create function empleo.leer_cambio_de_ficha(p_cambio uuid) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_cambio control.cambio_de_ficha;
  v_nombre text;
  v_frase text;
  v_empresa jsonb;
begin
  -- Trabado: si a la vez se reemplaza o se cancela, se lee entero lo de antes o lo de después.
  select * into v_cambio from control.cambio_de_ficha c
    where c.id = p_cambio and c.situacion = 'pendiente' for share;
  if not found then
    raise exception 'El cambio no existe o ya no espera' using errcode = 'CV043';
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, cambio_de_ficha_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_cambio, 'ficha');
  perform nucleo.firmar_contexto(v_cambio.negocio_id, v_cuenta);
  select t.nombre into strict v_nombre from nucleo.tenant t where t.id = v_cambio.negocio_id;
  select f.frase into v_frase from empleo.ficha_del_negocio f where f.tenant_id = v_cambio.negocio_id;
  -- Su RUC y su razón social, para comparar el nombre. El de una persona natural, nunca: lleva su documento.
  if empleo.es_negocio_de_empresa(v_cambio.negocio_id) then
    select pg_catalog.jsonb_build_object('identificadorTributario', e.identificador_tributario,
        'razonSocial', e.razon_social, 'miradaEn', e.razon_social_mirada_en)
      into v_empresa from nucleo.empresa e
      where e.tenant_id = v_cambio.negocio_id and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return pg_catalog.jsonb_build_object(
    'id', v_cambio.id, 'version', v_cambio.version, 'entroEn', v_cambio.creado_en,
    'nombre', v_nombre, 'nombreNuevo', v_cambio.nombre,
    'frase', v_frase, 'fraseNueva', v_cambio.frase, 'empresa', v_empresa);
end
$$;
comment on function empleo.leer_cambio_de_ficha(uuid) is 'Un cambio de nombre o de frase que espera al equipo (RF-TAL-54): lo que se ve hoy, lo nuevo (vacío si no cambia), la versión que se lee, y el RUC y la razón social si es de una empresa. Anota la lectura en control.lectura_del_equipo con la puerta «ficha». Uno que no existe, se canceló o ya se resolvió, CV043. Solo el equipo que revisa la cola (CV052).';
select nucleo.preparar_puerta('empleo.leer_cambio_de_ficha(uuid)');
grant execute on function empleo.leer_cambio_de_ficha(uuid) to coddvisor_app;

create function empleo.resolver_cambio_de_ficha(p_cambio uuid, p_version integer, p_aprobar boolean, p_motivo text) returns text
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_decision text := case when p_aprobar then 'aprobado' else 'no_aprobado' end;
  v_negocio uuid;
  v_cambio control.cambio_de_ficha;
begin
  if p_aprobar is null then
    raise exception 'Resolver dice si se aprueba' using errcode = '22004';
  end if;
  select c.negocio_id into v_negocio from control.cambio_de_ficha c where c.id = p_cambio;
  if not found then
    raise exception 'El cambio no existe' using errcode = 'CV043';
  end if;
  -- Primero el candado del negocio, el de guardar su ficha y publicar; después el cambio.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- Con el candado tomado, el rol se mira otra vez: si mientras esperaba le quitaron la cola, no decide.
  v_cuenta := empleo.revisar_equipo();
  select * into strict v_cambio from control.cambio_de_ficha c where c.id = p_cambio for update;
  if v_cambio.situacion <> 'pendiente' then
    -- Repetirlo la misma persona da lo mismo; otra ve que ya se resolvió.
    if v_cambio.situacion = v_decision
       and v_cambio.motivo_codigo is not distinct from (case when p_aprobar then null else p_motivo end)
       and exists (select 1 from control.lectura_del_equipo l
                    where l.cambio_de_ficha_id = p_cambio and l.puerta = 'ficha_resuelta' and l.cuenta_id = v_cuenta) then
      return v_decision;
    end if;
    raise exception 'El cambio ya no espera' using errcode = 'CV054';
  end if;
  -- Se resuelve lo que se leyó, también al no aprobar: el motivo habla de ese texto.
  if v_cambio.version is distinct from p_version then
    raise exception 'El negocio cambió lo que se leyó' using errcode = 'CV401';
  end if;
  if p_aprobar and p_motivo is not null then
    raise exception 'Aprobar no lleva motivo' using errcode = '22023';
  end if;
  if not p_aprobar and not exists (select 1 from empleo.motivo_de_la_ficha m
                                   where m.codigo = p_motivo and m.estado = 'activo') then
    raise exception 'No aprobar pide un motivo de la lista' using errcode = '22023';
  end if;
  -- Lo que se escribe en lo del negocio se firma sin cuenta, como el sistema: quién
  -- decidió queda solo en lo anotado (R13, RF-TAL-25).
  perform nucleo.firmar_contexto(v_negocio, null);
  update control.cambio_de_ficha
     set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
         -- La hora de ahora, no la de cuando empezó: pudo esperar a un guardado.
         resuelto_en = pg_catalog.clock_timestamp()
   where id = p_cambio;
  if p_aprobar and v_cambio.nombre is not null then
    perform identidad.cambiar_nombre_del_negocio(v_cambio.nombre);
  end if;
  -- También sin aprobar: la versión es una para toda la ficha.
  update empleo.ficha_del_negocio f
     set frase = case when empleo.es_negocio_de_persona(v_negocio) then null
                      when p_aprobar then coalesce(v_cambio.frase, f.frase) else f.frase end
   where f.tenant_id = v_negocio;
  if p_aprobar then
    perform empleo.poner_ficha_en_avisos();
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  insert into control.lectura_del_equipo (id, cuenta_id, cambio_de_ficha_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_cambio, 'ficha_resuelta');
  return v_decision;
end
$$;
comment on function empleo.resolver_cambio_de_ficha(uuid, integer, boolean, text) is 'Aprueba, o no aprueba con un motivo de empleo.motivo_de_la_ficha, el nombre o la frase nuevos de un negocio (RF-TAL-54), en la versión que se leyó: si el negocio lo cambió mientras tanto, CV401. Aprobado, pasa a lo vigente y a todos sus avisos a la vista o pausados; si no, sigue lo anterior. Anota quién con la puerta «ficha_resuelta». Repetirlo la misma persona da lo mismo; uno cancelado o ya resuelto, CV054; uno que no existe, CV043. Solo el equipo que revisa la cola (CV052).';
select nucleo.preparar_puerta('empleo.resolver_cambio_de_ficha(uuid, integer, boolean, text)');
grant execute on function empleo.resolver_cambio_de_ficha(uuid, integer, boolean, text) to coddvisor_app;
