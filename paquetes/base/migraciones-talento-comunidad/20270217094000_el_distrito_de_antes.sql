-- R60 de Talento, T4 (RF-TAL-32, RF-TAL-07). Quien ya postuló lee cuál era el
-- distrito del aviso y cuál es (plan de R60, decisión 5).
--
-- El de antes se guarda en el aviso, no en cada postulación: así no cambia la
-- versión de ninguna, y el negocio no lee «cambió» sin que nadie respondiera. Lo
-- anota un disparador, venga el cambio de corregir el local o de publicar otra
-- vez en otro. Guarda solo distritos, nunca una dirección, y nada de un local olvidado.
--
-- Errores propios: ninguno. Usa CV043.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table empleo.distrito_anterior_del_aviso (
  id uuid not null,
  aviso_publicado_id uuid not null,
  distrito text,
  cambiado_en timestamptz not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint distrito_anterior_del_aviso_pkey primary key (id),
  constraint distrito_anterior_del_aviso_aviso_fkey foreign key (aviso_publicado_id)
    references empleo.aviso_publicado (id) on delete restrict,
  constraint distrito_anterior_del_aviso_creado_por_fkey foreign key (creado_por)
    references control.cuenta (id) on delete restrict,
  constraint distrito_anterior_del_aviso_actualizado_por_fkey foreign key (actualizado_por)
    references control.cuenta (id) on delete restrict,
  constraint distrito_anterior_del_aviso_presente check (distrito is null or pg_catalog.btrim(distrito) <> '')
);
comment on table empleo.distrito_anterior_del_aviso is 'Cada distrito que un aviso mostró y dejó de mostrar, para que quien ya postuló lea cuál era (RF-TAL-32). Nunca una dirección.';
comment on column empleo.distrito_anterior_del_aviso.id is 'UUIDv7.';
comment on column empleo.distrito_anterior_del_aviso.aviso_publicado_id is 'El aviso.';
comment on column empleo.distrito_anterior_del_aviso.distrito is '[personal] El distrito que se mostraba hasta ese momento. Se vacía cuando se borra la dirección del local (RF-TAL-16).';
comment on column empleo.distrito_anterior_del_aviso.cambiado_en is 'Cuándo dejó de mostrarse.';
comment on column empleo.distrito_anterior_del_aviso.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.distrito_anterior_del_aviso.creado_por is 'Siempre vacío: la fila la lee cualquiera y la sella el sistema. Lo pone la base.';
comment on column empleo.distrito_anterior_del_aviso.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.distrito_anterior_del_aviso.actualizado_por is 'Siempre vacío, por lo mismo. Lo pone la base.';
comment on column empleo.distrito_anterior_del_aviso.version is 'Sube en cada cambio. La pone la base.';
select nucleo.preparar_tabla('empleo.distrito_anterior_del_aviso', 'comun');
alter table empleo.distrito_anterior_del_aviso alter column distrito set statistics 0;
alter table empleo.distrito_anterior_del_aviso
  add constraint distrito_anterior_del_aviso_olvido check (distrito is not null or estado = 'eliminado');
create index distrito_anterior_del_aviso_aviso on empleo.distrito_anterior_del_aviso (aviso_publicado_id, cambiado_en);
grant select, insert on empleo.distrito_anterior_del_aviso to coddvisor_puertas_empleo;
grant update (distrito, estado) on empleo.distrito_anterior_del_aviso to coddvisor_puertas_empleo;

create function empleo.distrito_olvidado_no_cambia() returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  raise exception 'Un distrito de antes que se olvidó no vuelve a tener datos' using errcode = 'CV004';
end
$$;
revoke execute on function empleo.distrito_olvidado_no_cambia() from public;
comment on function empleo.distrito_olvidado_no_cambia() is 'Frena (CV004) todo cambio en un distrito de antes que ya se vació (BD-18, RF-TAL-16).';
create trigger olvidado_no_cambia before update on empleo.distrito_anterior_del_aviso
  for each row when (old.estado = 'eliminado')
  execute function empleo.distrito_olvidado_no_cambia();
alter table empleo.distrito_anterior_del_aviso enable always trigger olvidado_no_cambia;

create function empleo.es_el_mismo_distrito(p_uno text, p_otro text) returns boolean
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
  select pg_catalog.lower(pg_catalog.btrim(p_uno)) = pg_catalog.lower(pg_catalog.btrim(p_otro))
    or ((pg_catalog.strpos(p_uno, ',') = 0) <> (pg_catalog.strpos(p_otro, ',') = 0)
        and pg_catalog.lower(pg_catalog.btrim(pg_catalog.split_part(p_uno, ',', 1)))
          = pg_catalog.lower(pg_catalog.btrim(pg_catalog.split_part(p_otro, ',', 1))))
$$;
comment on function empleo.es_el_mismo_distrito(text, text) is 'Si dos distritos a la vista son el mismo lugar para quien lee: iguales sin mirar mayúsculas, o uno escrito de antes («Comas») y el de la lista («Comas, Lima»). Dos con provincias distintas no lo son.';
revoke execute on function empleo.es_el_mismo_distrito(text, text) from public;
grant execute on function empleo.es_el_mismo_distrito(text, text) to coddvisor_puertas_empleo;

create function empleo.anotar_distrito_anterior() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
begin
  -- El de un local que se olvidó no se guarda: el aviso cerrado lo conserva solo para
  -- quien postuló, y publicarlo en otro local no lo trae de vuelta (RF-TAL-16).
  if exists (select 1 from control.aviso_publicado_de d
              join nucleo.establecimiento l on l.tenant_id = d.negocio_id
              where d.aviso_publicado_id = new.id and l.olvidado_en > old.publicado_en) then
    return null;
  end if;
  -- Sella como el sistema: la fila la lee la aplicación, y no dice quién fue.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  insert into empleo.distrito_anterior_del_aviso (id, aviso_publicado_id, distrito, cambiado_en)
    values (nucleo.uuid_nuevo(), new.id, old.distrito, pg_catalog.clock_timestamp());
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return null;
end
$$;
comment on function empleo.anotar_distrito_anterior() is 'El disparador que guarda el distrito que un aviso deja de mostrar, con su momento (RF-TAL-32).';
select nucleo.preparar_puerta('empleo.anotar_distrito_anterior()');
create trigger distrito_anterior after update of distrito on empleo.aviso_publicado
  for each row when (old.distrito is distinct from new.distrito)
  execute function empleo.anotar_distrito_anterior();

create function empleo.distrito_al_postular(p_postulacion uuid) returns text
language plpgsql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_hoy text;
  v_antes text;
begin
  select a.distrito,
         (select h.distrito from empleo.distrito_anterior_del_aviso h
           where h.aviso_publicado_id = p.aviso_publicado_id and h.cambiado_en > p.enviada_en and h.estado = 'activo'
           order by h.cambiado_en, h.id limit 1)
    into v_hoy, v_antes
    from empleo.postulacion p join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
   where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null
     and p.situacion in ('enviada', 'me_interesa');
  if v_antes is null or empleo.es_el_mismo_distrito(v_antes, v_hoy) then
    return null;
  end if;
  return v_antes;
end
$$;
comment on function empleo.distrito_al_postular(uuid) is 'El distrito que decía el aviso cuando la persona abierta postuló, si hoy dice otro y su postulación sigue en curso; si no, vacío (RF-TAL-32). Uno que cambió y volvió no se anuncia, ni el mismo lugar escrito de otra forma. De una postulación ajena, vacío: no dice que existe.';
select nucleo.preparar_puerta('empleo.distrito_al_postular(uuid)');
grant execute on function empleo.distrito_al_postular(uuid) to coddvisor_app;
