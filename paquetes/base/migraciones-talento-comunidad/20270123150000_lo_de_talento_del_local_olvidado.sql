-- contraer: huella_de_la_direccion de control.direccion_verificada deja de ser obligatoria (drop not null): queda vacía solo en la marca de un local olvidado, y una regla lo exige. No quita ningún dato.
--
-- R21 de Talento, solicitud 3, T38, T39 y T42 (RF-TAL-16, RF-TAL-31). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 30 y decisiones 17 a 21.
--
-- Lo que Talento hace cuando un local se olvida, en la misma transacción y por
-- un disparador: identidad, que vacía el local, no lee empleo. Cierra los avisos
-- del negocio, cancela las citas en el local, vacía la huella de su dirección
-- verificada y las palabras del enlace de sus avisos, y anota el local en la
-- lista para volver a olvidar.
--
-- reemplaza: empleo.direccion_solo_vacia_quien(), de 20261228110000 (R10).
-- Suma un cambio permitido: vaciar la huella, una vez, si el local se olvidó.
--
-- Error propio: CV196, quien pide borrar la dirección no pidió antes que la
-- olviden.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- La marca de la dirección verificada (decisión 20)
-- ---------------------------------------------------------------------------
alter table control.direccion_verificada
  add column olvidado_en timestamptz,
  alter column huella_de_la_direccion drop not null,
  add constraint direccion_verificada_olvido
    check ((olvidado_en is null) = (huella_de_la_direccion is not null)
           and (olvidado_en is null or estado = 'eliminado'));

comment on table control.direccion_verificada is 'Cada marca del equipo de Coddvisor sobre la dirección de un local (RF-TAL-14, decisión del 12-dic-2026): sin una vigente, la primera entrevista no es en el local. Solo se anexa y manda la última. Nunca de una persona natural. Cambian solo dos cosas: quién la marcó, que se vacía pasados los años de talento.anios_con_nombre_en_lo_anotado (R13, RF-TAL-25), y la huella de la dirección, que se vacía una vez, cuando el local se olvida (R21, RF-TAL-16).';
comment on column control.direccion_verificada.huella_de_la_direccion is '[personal] La huella de la dirección, el distrito y la división territorial del local al marcar, sin mayúsculas ni espacios de más, firmada con el secreto de la base (empleo.huella_de_la_direccion): sin el secreto, una lista de direcciones no la confirma. Sale de un dato personal (la dirección puede ser la de una casa), por eso es [personal] y sin resúmenes (BD-17). Si la dirección cambia, la huella ya no coincide y la marca deja de valer. Vacía solo si el local se olvidó.';
comment on column control.direccion_verificada.olvidado_en is 'Cuándo se vació la huella, porque el local se olvidó (RF-TAL-16). Con esta fecha la marca está eliminada; sin ella, la huella no falta. No se quita.';
comment on column control.direccion_verificada.actualizado_en is 'Cuándo cambió por última vez (cuando se vació quién la marcó o la huella). Lo pone la base.';
comment on column control.direccion_verificada.actualizado_por is 'Siempre vacío: lo que cambia (quién la marcó, y la huella de un local olvidado) lo vacía el sistema. Lo pone la base.';

create or replace function empleo.direccion_solo_vacia_quien() returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $function$
begin
  if tg_op = 'INSERT' then
    if new.verificada_por is null then
      raise exception 'La marca de la dirección dice quién la puso' using errcode = '23502';
    end if;
    return new;
  end if;
  if new.verificada_por is null and old.verificada_por is not null
     and (new.id, new.negocio_id, new.establecimiento_id, new.huella_de_la_direccion, new.esta_verificada, new.fuente,
          new.verificada_en, new.estado, new.olvidado_en)
         is not distinct from (old.id, old.negocio_id, old.establecimiento_id, old.huella_de_la_direccion, old.esta_verificada,
          old.fuente, old.verificada_en, old.estado, old.olvidado_en)
     and old.verificada_en < pg_catalog.now() - pg_catalog.make_interval(
           years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado')) then
    return new;
  end if;
  -- El local se olvidó: la huella se vacía una vez, y nada más cambia (R21).
  if old.olvidado_en is null and new.olvidado_en is not null and new.huella_de_la_direccion is null
     and new.estado = 'eliminado'
     and (new.id, new.negocio_id, new.establecimiento_id, new.esta_verificada, new.fuente, new.verificada_por,
          new.verificada_en)
         is not distinct from (old.id, old.negocio_id, old.establecimiento_id, old.esta_verificada, old.fuente,
          old.verificada_por, old.verificada_en)
     and exists (select 1 from nucleo.establecimiento l
                 where l.tenant_id = old.negocio_id and l.id = old.establecimiento_id and l.olvidado_en is not null) then
    return new;
  end if;
  raise exception 'La marca de la dirección solo se anexa: cambian solo quién la puso, pasados los años de la política, y la huella de un local olvidado' using errcode = 'CV002';
end
$function$;
comment on function empleo.direccion_solo_vacia_quien() is 'La marca de la dirección nace con quién, y frena todo cambio de control.direccion_verificada que no sea vaciar quién la puso pasados los años de talento.anios_con_nombre_en_lo_anotado (R13, RF-TAL-25) o vaciar una vez la huella de un local olvidado, con su fecha (R21, RF-TAL-16).';

grant update (huella_de_la_direccion, olvidado_en, estado) on control.direccion_verificada to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- La dirección de un aviso (decisión 17; RF-TAL-31)
-- ---------------------------------------------------------------------------
create function empleo.direccion_solo_pierde_palabras() returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $function$
begin
  if (new.codigo, new.estado) is distinct from (old.codigo, old.estado)
     or (new.palabras is distinct from old.palabras and new.palabras <> '') then
    raise exception 'La dirección de un aviso no cambia: solo pierde sus palabras, cuando se borra la dirección del local' using errcode = 'CV002';
  end if;
  return new;
end
$function$;
revoke execute on function empleo.direccion_solo_pierde_palabras() from public;
comment on function empleo.direccion_solo_pierde_palabras() is 'Frena (CV002) todo cambio en la dirección de un aviso que no sea vaciar sus palabras: el código y el aviso no cambian nunca (RF-TAL-31).';
create trigger solo_pierde_palabras before update on empleo.direccion_de_aviso
  for each row execute function empleo.direccion_solo_pierde_palabras();
alter table empleo.direccion_de_aviso enable always trigger solo_pierde_palabras;

comment on table empleo.direccion_de_aviso is 'La dirección que se lee de cada aviso publicado, /aviso/<palabras>-<código> (RF-TAL-31). Se busca solo por el código; las palabras son para leerla. Nace con el aviso. El código no cambia nunca; las palabras se vacían una vez, cuando se borra la dirección del local (R21, RF-TAL-16), y el enlace sigue abriendo.';
comment on column empleo.direccion_de_aviso.palabras is '[personal] El puesto y el distrito del primer día en que se publicó, solo lo que puede viajar; si el puesto no puede, el oficio. Se vacían cuando se borra la dirección del local.';

grant update (palabras) on empleo.direccion_de_aviso to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- El local olvidado
-- ---------------------------------------------------------------------------
create function empleo.al_olvidar_un_local() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_avisos uuid[];
  v_id uuid;
  v_aviso empleo.aviso;
  v_publico empleo.aviso_publicado;
  v_entrevista empleo.entrevista;
  v_postulacion empleo.postulacion;
  v_pais text;
begin
  -- Los vetos van aquí. Hoy hay uno: borrar la dirección pide haber pedido antes
  -- que la olviden (decisión 18), porque no se deshace y la ruta se puede llamar
  -- sola. El sistema, que vuelve a olvidar sin cuenta, pasa. Aquí suman el suyo
  -- la segunda entrega de R21 (no, si el equipo pausó el negocio) y el paso 12
  -- de las bases (no, si el negocio usa el sistema de gestión) (decisión 21).
  if v_cuenta is not null and not exists (
       select 1 from control.olvido o
        where o.tipo = 'cuenta'
          and o.resumen = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_cuenta::text, 'UTF8')), 'hex')) then
    raise exception 'Borrar la dirección pide haber pedido antes que la olviden' using errcode = 'CV196';
  end if;

  -- El candado del negocio (publicar, cerrar, proponer una cita, anotar el RUC,
  -- la cola del equipo) y el de verificar la dirección de este local: lo que se
  -- hace a la vez termina antes y se ve aquí, o espera y encuentra el local
  -- olvidado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || new.tenant_id::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.direccion|' || new.tenant_id::text || '|' || new.id::text, 0));

  -- Todo lo que va a cambiar se traba antes, en el orden de toda puerta: los
  -- avisos, su cara pública y las postulaciones, cada uno por su id.
  -- Todo aviso que no esté cerrado, y el cerrado para corregir mientras corre su
  -- plazo: ya nadie lo va a volver a publicar, y quien esperaba lo lee ahora
  -- (RF-TAL-23). Uno que el equipo retiró sigue retirado, con su motivo: cerrar
  -- no deshace un retiro (RF-TAL-17).
  v_avisos := array(select a.id from empleo.aviso a
                     where a.tenant_id = new.tenant_id and a.estado = 'activo'
                       and (a.situacion <> 'cerrado'
                            or exists (select 1 from empleo.aviso_publicado p
                                        where p.id = a.id and p.corregir_hasta > pg_catalog.clock_timestamp()))
                       and not (a.situacion = 'rechazado'
                                and empleo.retirada_por_el_equipo(new.tenant_id, a.id,
                                      (select p.numero_de_version from empleo.aviso_publicado p where p.id = a.id)))
                     order by a.id for update);
  perform 1 from empleo.aviso_publicado p where p.id = any (v_avisos) order by p.id for no key update;
  perform nucleo.abrir_puerta('empleo.al_olvidar_un_local');
  perform 1 from empleo.postulacion p
    where p.id in (select x.id from empleo.postulacion x where x.aviso_publicado_id = any (v_avisos) and x.situacion = 'enviada'
                   union
                   select e.postulacion_id from empleo.entrevista e
                    where e.negocio_id = new.tenant_id and e.modalidad = 'en_local' and e.estado = 'activo'
                      and e.situacion in ('propuesta', 'aceptada'))
    order by p.id for update;
  perform nucleo.cerrar_puerta();

  -- Todo aviso del negocio que no esté cerrado, aunque sea de otro local: el
  -- negocio se queda sin ninguno.
  foreach v_id in array v_avisos loop
    select a.* into strict v_aviso from empleo.aviso a where a.tenant_id = new.tenant_id and a.id = v_id;
    select p.* into v_publico from empleo.aviso_publicado p
      where p.id = v_id
        and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = new.tenant_id);
    perform empleo.cerrar_aviso_trabado(v_aviso, v_publico, 'termino');
  end loop;

  -- Las citas en este local que no pasaron se cancelan por el negocio y cuentan
  -- como cualquier cancelación (RF-TAL-14). Las de llamada siguen. Una propuesta
  -- cuya hora ya pasó también se cancela: nadie la aceptó y no queda pendiente
  -- en un local vacío. Una aceptada cuya hora pasó ya se hizo.
  perform nucleo.abrir_puerta('empleo.al_olvidar_un_local');
  for v_entrevista in
    select e.* from empleo.entrevista e
     where e.negocio_id = new.tenant_id and e.establecimiento_id = new.id and e.modalidad = 'en_local' and e.estado = 'activo'
       and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.clock_timestamp()))
     order by e.postulacion_id
     for update
  loop
    select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
    select a.pais_codigo into strict v_pais from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
    perform empleo.cancelar_entrevista_trabada(new.tenant_id, v_postulacion, v_entrevista, v_pais);
  end loop;
  perform nucleo.cerrar_puerta();

  -- La huella de su dirección verificada, en todas sus marcas.
  update control.direccion_verificada
     set huella_de_la_direccion = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
   where negocio_id = new.tenant_id and establecimiento_id = new.id and olvidado_en is null;
  -- Las palabras del enlace de todo aviso del negocio, también de los cerrados:
  -- llevan el distrito. El enlace sigue abriendo por su código (RF-TAL-31).
  update empleo.direccion_de_aviso d
     set palabras = ''
   where d.palabras <> ''
     and d.id in (select x.aviso_publicado_id from control.aviso_publicado_de x where x.negocio_id = new.tenant_id);

  insert into control.olvido (id, tipo, resumen)
    values (nucleo.uuid_nuevo(), 'local', pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(new.id::text, 'UTF8')), 'hex'))
    on conflict (resumen) do nothing;
  return null;
end
$function$;
comment on function empleo.al_olvidar_un_local() is 'Lo que Talento hace cuando un local se olvida (RF-TAL-16), en la misma transacción. Si lo pide una cuenta que no pidió antes que la olviden, CV196 y todo sigue igual; el sistema, sin cuenta, pasa. Cierra todo aviso del negocio que no esté cerrado, y el que se cerró para corregir y sigue en su plazo, con quien esperaba respuesta y su caso en la cola; uno que el equipo retiró sigue retirado, con su motivo; cancela por el negocio las citas en ese local que no pasaron, y las cuenta (las de llamada siguen); vacía la huella de su dirección verificada y las palabras del enlace de todo aviso del negocio; y anota el local en control.olvido con tipo «local». Corre como el dueño de las puertas de empleo: identidad, que vacía el local, no lee empleo.';
select nucleo.preparar_puerta('empleo.al_olvidar_un_local()');
create trigger olvidado_en_talento after update of olvidado_en on nucleo.establecimiento
  for each row when (old.olvidado_en is null and new.olvidado_en is not null)
  execute function empleo.al_olvidar_un_local();
alter table nucleo.establecimiento enable always trigger olvidado_en_talento;
