-- Lo que quien busca trabajo lee del negocio en cada aviso (RF-TAL-54; R46 de
-- Talento, T5).
--
-- Cada aviso guarda su copia de la ficha, como ya guarda el nombre y la razón
-- social (plan de R46, decisión 3). Un disparador la pone al publicar y al volver
-- de la pausa, y empleo.poner_ficha_en_avisos la pone al cambiar la ficha.
-- Un aviso cerrado no guarda la frase, y nadie lo toca: su última fecha de cambio
-- dice cuándo se vacían sus postulaciones (RF-TAL-20).
--
-- Las columnas nacen vacías y sin valor por defecto: no reescriben la tabla. Sus reglas
-- se comprueban en otra migración, 20270130200000, para no recorrerla trabada.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.aviso_publicado
  add column giro_codigo text,
  add column desde_anio smallint,
  add column tamano_codigo text,
  add column frase text;
comment on column empleo.aviso_publicado.giro_codigo is 'A qué se dedica el negocio, copia de su ficha, solo para la página del aviso. Vacío si no lo dijo o si eligió una opción que no se muestra («Otro»).';
comment on column empleo.aviso_publicado.desde_anio is 'Desde qué año trabaja el negocio, copia de su ficha, solo para la página del aviso. Vacío si no lo dijo.';
comment on column empleo.aviso_publicado.tamano_codigo is 'Cuántas personas trabajan en el negocio, en rangos, copia de su ficha, solo para la página del aviso. Vacío si no lo dijo.';
comment on column empleo.aviso_publicado.frase is '[personal] La frase que cuenta cómo es el negocio, copia de la vigente en su ficha, solo para la página del aviso. Vacía si no la escribió, si el RUC es de una persona natural (RF-TAL-04) y en todo aviso cerrado. La que espera al equipo nunca llega aquí.';
alter table empleo.aviso_publicado alter column frase set statistics 0;
alter table empleo.aviso_publicado
  add constraint aviso_publicado_giro_fkey foreign key (giro_codigo) references empleo.giro_del_negocio (codigo) on delete restrict not valid,
  add constraint aviso_publicado_tamano_fkey foreign key (tamano_codigo) references empleo.tamano_del_negocio (codigo) on delete restrict not valid,
  -- Quien no muestra su nombre tampoco muestra una frase, y un aviso cerrado no la guarda.
  add constraint aviso_publicado_frase_con_su_nombre check (frase is null or (nombre_publico is not null and situacion <> 'cerrado')) not valid;

create function empleo.ficha_al_publicar() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if new.situacion = 'cerrado' then
    new.frase := null;
    return new;
  end if;
  -- Al publicar o renovar (cambia su fecha) y al volver a la vista. Una pausa no
  -- copia nada, y sin el negocio abierto no hay ficha que leer.
  if v_tenant is null or not (tg_op = 'INSERT' or new.publicado_en is distinct from old.publicado_en
                              or (new.situacion = 'visible' and old.situacion <> 'visible')) then
    return new;
  end if;
  new.giro_codigo := null;
  new.desde_anio := null;
  new.tamano_codigo := null;
  new.frase := null;
  select case when g.es_publico then f.giro_codigo end, f.desde_anio, f.tamano_codigo,
         case when new.nombre_publico is not null then f.frase end
    into new.giro_codigo, new.desde_anio, new.tamano_codigo, new.frase
    from empleo.ficha_del_negocio f
    left join empleo.giro_del_negocio g on g.codigo = f.giro_codigo
    where f.tenant_id = v_tenant and f.estado = 'activo';
  return new;
end
$$;
comment on function empleo.ficha_al_publicar() is 'El disparador que pone en la cara pública de un aviso la ficha vigente de su negocio al publicarlo, renovarlo o volver de la pausa, y que le quita la frase al cerrarlo (RF-TAL-54). La frase va solo si el aviso muestra el nombre: nunca la de una persona natural.';
revoke execute on function empleo.ficha_al_publicar() from public;
grant execute on function empleo.ficha_al_publicar() to coddvisor_puertas_empleo;
create trigger ficha before insert or update of situacion, publicado_en on empleo.aviso_publicado
  for each row execute function empleo.ficha_al_publicar();

create function empleo.poner_ficha_en_avisos() returns integer
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_nombre text;
  v_giro text;
  v_desde smallint;
  v_tamano text;
  v_frase text;
  v_ids uuid[];
  v_contexto record;
  v_persona boolean;
begin
  select t.nombre into strict v_nombre from nucleo.tenant t where t.id = v_tenant;
  select case when g.es_publico then f.giro_codigo end, f.desde_anio, f.tamano_codigo, f.frase
    into v_giro, v_desde, v_tamano, v_frase
    from empleo.ficha_del_negocio f
    left join empleo.giro_del_negocio g on g.codigo = f.giro_codigo
    where f.tenant_id = v_tenant and f.estado = 'activo';
  -- De una persona natural el aviso no dice el nombre, ni aunque antes lo dijera: la
  -- última consulta de su RUC manda (RF-TAL-04).
  v_persona := empleo.es_negocio_de_persona(v_tenant);
  -- Solo lo que cambia, en orden de id, como la carga del padrón y la pausa por el
  -- RUC: así no se traban. Nunca uno cerrado, ni uno vencido, que nadie ve: al
  -- renovarlo copia la ficha de ese día. Quitar la frase sí llega a los vencidos.
  v_ids := array(select p.id from empleo.aviso_publicado p
                  where p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
                    and p.situacion in ('visible', 'pausado')
                    and (p.vence_en > pg_catalog.now() or (p.frase is not null and v_frase is null))
                    and ((v_persona and p.nombre_publico is not null)
                         or (p.giro_codigo, p.desde_anio, p.tamano_codigo) is distinct from (v_giro, v_desde, v_tamano)
                         or (p.nombre_publico is not null and (p.nombre_publico, p.frase) is distinct from (v_nombre, v_frase)))
                  order by p.id for no key update);
  -- La cara pública la lee cualquiera, con sus sellos: esta copia sella como el
  -- sistema, para que la cuenta de quien guardó o aprobó no quede a la vista. Quién
  -- fue lo dice la ficha y, si lo leyó el equipo, control.lectura_del_equipo.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  update empleo.aviso_publicado p
     set giro_codigo = v_giro, desde_anio = v_desde, tamano_codigo = v_tamano,
         nombre_publico = case when p.nombre_publico is null or v_persona then null else v_nombre end,
         razon_social = case when v_persona then null else p.razon_social end,
         frase = case when p.nombre_publico is null or v_persona then null else v_frase end
   where p.id = any (v_ids) and p.situacion in ('visible', 'pausado');
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return pg_catalog.cardinality(v_ids);
end
$$;
comment on function empleo.poner_ficha_en_avisos() is 'Pone la ficha y el nombre vigentes del negocio abierto en sus avisos a la vista o pausados, y dice cuántos cambió (RF-TAL-54). No gasta una publicación ni mueve su vencimiento ni su versión publicada. Un aviso que no muestra el nombre (RUC de persona natural) tampoco recibe la frase. Se llama con el candado de las publicaciones del negocio tomado. La aplicación no la ejecuta.';
revoke execute on function empleo.poner_ficha_en_avisos() from public;
grant execute on function empleo.poner_ficha_en_avisos() to coddvisor_puertas_empleo;
